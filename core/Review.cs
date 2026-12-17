public record Extraction(string Number, decimal Net, decimal Vat, decimal Raw, decimal Confidence, int Page, decimal[] Polygon)
{
    public decimal Due => decimal.Round(Net + Vat, 2, MidpointRounding.AwayFromZero);
    public bool NeedsReview(decimal threshold) => Raw != Due || Confidence < threshold;
}
public record Change(decimal? Total, string? Decision, string? Reason, int Version);
public record Evidence(string Actor, DateTime At, string Before, string After, string Reason, string RequestId);
public class Invoice
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid Workspace { get; set; }
    public string Hash { get; set; } = "";
    public string State { get; set; } = "Review";
    public decimal? Corrected { get; set; }
    public int Version { get; set; } = 1;
    public DateTime Expires { get; set; }
    public string History { get; set; } = "[]";
    public string? Apply(Change input, Extraction source, bool edit)
    {
        if (State is not ("Review" or "Corrected")) return "Decision already recorded";
        if (edit)
        {
            if (input.Total != source.Due) return "Check the total against net plus VAT";
            Corrected = input.Total; State = "Corrected";
        }
        else
        {
            if (string.IsNullOrWhiteSpace(input.Reason) || input.Reason.Length > 160) return "Enter a reason (1–160 characters)";
            if (input.Decision == "reject") State = "Rejected";
            else if (input.Decision == "approve" && (Corrected ?? source.Raw) == source.Due) State = "Queued";
            else return "Correct the total before approval";
        }
        Version++;
        return null;
    }
}
public class Delivery
{
    public Guid Id { get; set; }
    public string Key { get; set; } = "";
    public Guid? Receipt { get; set; }
}
