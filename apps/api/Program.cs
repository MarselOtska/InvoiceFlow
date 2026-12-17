using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.FileProviders;
var builder = WebApplication.CreateBuilder(args);
var sql = builder.Configuration.GetConnectionString("Sql");
builder.Services.AddDbContext<Ledger>(o => { if (sql == null) o.UseSqlite("Data Source=demo.db"); else o.UseSqlServer(sql); });
builder.Services.AddHostedService<Dispatcher>();
var app = builder.Build();
using (var scope = app.Services.CreateScope()) scope.ServiceProvider.GetRequiredService<Ledger>().Database.EnsureCreated();
var folder = Path.Combine(AppContext.BaseDirectory, "fixtures");
var pdf = File.ReadAllBytes(Path.Combine(folder, "INV-042.pdf"));
var hash = Convert.ToHexString(SHA256.HashData(pdf));
var source = JsonSerializer.Deserialize<Extraction>(File.ReadAllText(Path.Combine(folder, "ocr.json")), JsonSerializerOptions.Web)!;
var web = Path.GetFullPath("../web/dist", builder.Environment.ContentRootPath);
if (Directory.Exists(web))
{
    var files = new PhysicalFileProvider(web);
    app.UseStaticFiles(new StaticFileOptions { FileProvider = files });
    app.MapGet("/", () => Results.File(Path.Combine(web, "index.html"), "text/html"));
    app.MapGet("/app", () => Results.File(Path.Combine(web, "index.html"), "text/html"));
}
app.Use(async (c, next) =>
{
    if (c.Request.Path.StartsWithSegments("/api"))
    {
        c.Response.Headers.CacheControl = "no-store";
        if (c.Request.Headers["Sec-Fetch-Site"] == "cross-site") { c.Response.StatusCode = 403; return; }
        if (!Guid.TryParse(c.Request.Cookies["visitor"], out var w))
        {
            w = Guid.NewGuid(); c.Response.Cookies.Append("visitor", w.ToString(), new() { HttpOnly = true, SameSite = SameSiteMode.Strict, Secure = c.Request.IsHttps, MaxAge = TimeSpan.FromMinutes(30) });
        }
        c.Items["workspace"] = w;
    }
    await next();
});
var g = app.MapGroup("/api/v1/invoices");
Guid Owner(HttpContext c) => (Guid)c.Items["workspace"]!;
IResult Error(HttpContext c, int status, string detail) => Results.Problem(detail, statusCode: status, extensions: new Dictionary<string, object?> { { "requestId", c.TraceIdentifier } });
async Task<IResult> View(Ledger db, Invoice a, int status = 200)
{
    var receipt = await db.Deliveries.Where(x => x.Id == a.Id).Select(x => x.Receipt).SingleOrDefaultAsync();
    return Results.Json(new { a.Id, a.State, a.Version, a.Corrected, source, receipt, postings = receipt.HasValue ? 1 : 0, history = JsonSerializer.Deserialize<Evidence[]>(a.History), statusUrl = $"/api/v1/invoices/{a.Id}" }, statusCode: status);
}
g.MapPost("", async (HttpContext c, Ledger db) =>
{
    if (!c.Request.HasFormContentType || c.Request.ContentLength is null or > 65536) return Error(c, 400, "Send one sample PDF up to 64 KiB");
    var form = await c.Request.ReadFormAsync(c.RequestAborted);
    if (form.Files.Count != 1) return Error(c, 400, "One file required");
    using var stream = form.Files[0].OpenReadStream();
    if (Convert.ToHexString(await SHA256.HashDataAsync(stream, c.RequestAborted)) != hash) return Error(c, 400, "Only the supplied fictional PDF is accepted");
    var owner = Owner(c);
    var a = await db.Invoices.SingleOrDefaultAsync(x => x.Workspace == owner && x.Hash == hash);
    if (a == null)
    {
        a = new() { Workspace = owner, Hash = hash, Expires = DateTime.UtcNow.AddMinutes(30) };
        db.Add(a);
        try { await db.SaveChangesAsync(); } catch (DbUpdateException) { db.ChangeTracker.Clear(); a = await db.Invoices.SingleAsync(x => x.Workspace == owner && x.Hash == hash); }
    }
    return await View(db, a, 202);
});
g.MapDelete("", async (HttpContext c, Ledger db) =>
{
    var owner = Owner(c);
    await db.Invoices.Where(x => x.Workspace == owner).ExecuteDeleteAsync();
    return Results.NoContent();
});
foreach (var suffix in new[] { "", "/receipt" })
    g.MapGet("/{id:guid}" + suffix, async (Guid id, HttpContext c, Ledger db) =>
    {
        var a = await db.Invoices.FindAsync(id);
        return a == null || a.Workspace != Owner(c) || a.Expires <= DateTime.UtcNow ? Error(c, 404, "Session expired or invoice missing") : await View(db, a);
    });
foreach (var edit in new[] { true, false })
    g.MapMethods("/{id:guid}/" + (edit ? "fields" : "decisions"), [edit ? "PATCH" : "POST"], async (Guid id, Change input, HttpContext c, Ledger db) =>
    {
        var a = await db.Invoices.FindAsync(id);
        if (a == null || a.Workspace != Owner(c) || a.Expires <= DateTime.UtcNow) return Error(c, 404, "Session expired or invoice missing");
        if (a.Version != input.Version) return Error(c, 409, "Another review changed this invoice. Refresh.");
        var before = a.State;
        if (a.Apply(input, source, edit) is string message) return Error(c, 400, message);
        var log = JsonSerializer.Deserialize<List<Evidence>>(a.History)!;
        log.Add(new("Demo reviewer", new DateTime(2026, 5, 14, 9, a.Version, 0, DateTimeKind.Utc), before, a.State, edit ? "Verified total" : input.Reason!, c.TraceIdentifier));
        a.History = JsonSerializer.Serialize(log);
        // Win the version check before attempting the unique delivery insert.
        // Both writes still commit together, including the review history.
        await using var tx = await db.Database.BeginTransactionAsync(c.RequestAborted);
        try
        {
            await db.SaveChangesAsync(c.RequestAborted);
            if (a.State == "Queued")
            {
                db.Add(new Delivery { Id = id, Key = $"{a.Workspace}:folio:{source.Number}:EUR" });
                await db.SaveChangesAsync(c.RequestAborted);
            }
            await tx.CommitAsync(c.RequestAborted);
        }
        catch (DbUpdateConcurrencyException)
        {
            await tx.RollbackAsync();
            return Error(c, 409, "Refresh to see the latest decision");
        }
        return await View(db, a);
    });
app.Run();
class Ledger(DbContextOptions<Ledger> options) : DbContext(options)
{
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Delivery> Deliveries => Set<Delivery>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Invoice>().HasIndex(x => new { x.Workspace, x.Hash }).IsUnique();
        b.Entity<Invoice>().Property(x => x.Version).IsConcurrencyToken();
        b.Entity<Invoice>().Property(x => x.Corrected).HasPrecision(18, 2);
        b.Entity<Delivery>().HasIndex(x => x.Key).IsUnique();
        b.Entity<Delivery>().HasOne<Invoice>().WithOne().HasForeignKey<Delivery>(x => x.Id).OnDelete(DeleteBehavior.Cascade);
    }
}
class Dispatcher(IServiceScopeFactory factory, ILogger<Dispatcher> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            try
            {
                using var scope = factory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<Ledger>();
                await db.Invoices.Where(i => i.Expires <= DateTime.UtcNow).ExecuteDeleteAsync(token);
                foreach (var delivery in await db.Deliveries.Where(x => x.Receipt == null).Take(20).ToListAsync(token))
                {
                    var invoice = await db.Invoices.FindAsync([delivery.Id], token);
                    if (invoice?.State != "Queued") continue;
                    delivery.Receipt = Guid.NewGuid(); invoice.State = "Posted"; invoice.Version++;
                }
                await db.SaveChangesAsync(token);
            }
            catch (Exception e) when (!token.IsCancellationRequested) { logger.LogWarning("Dispatch deferred {Type}", e.GetType().Name); }
            await Task.Delay(750, token);
        }
    }
}
