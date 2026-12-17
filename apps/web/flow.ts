import source from "../../tests/fixtures/ocr.json";
export type Case = {
  id: string;
  state: string;
  version: number;
  corrected: number | null;
  source: typeof source & { due: number };
  receipt: string | null;
  postings: number;
  history: { Before: string; After: string; Reason: string }[];
};
export const hosted =
  location.hostname.endsWith("github.io") ||
  location.port === "5173" ||
  location.port === "4173";
const url = "/api/v1/invoices",
  key = "invoiceflow-v1";
async function request(path: string, method = "GET", body?: FormData | string) {
  const res = await fetch(url + path, {
    method,
    body,
    headers:
      typeof body === "string" ? { "Content-Type": "application/json" } : {},
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 204) return;
  const value = await res.json();
  if (!res.ok) throw Error(value.detail || "Request failed. Reload the case.");
  return value;
}
export async function upload(file?: File): Promise<Case> {
  const pdf = await fetch("./INV-042.pdf").then((r) => r.blob());
  if (hosted) {
    if (
      file &&
      (file.size !== pdf.size ||
        String(new Uint8Array(await file.arrayBuffer())) !==
          String(new Uint8Array(await pdf.arrayBuffer())))
    )
      throw Error("Use the fictional INV-042 PDF linked below.");
    const stored = JSON.parse(sessionStorage.getItem(key) || "null");
    if (stored?.expires > Date.now()) return stored;
    const item = {
      id: crypto.randomUUID(),
      state: "Review",
      version: 1,
      source: { ...source, due: 119 },
      corrected: null,
      receipt: null,
      postings: 0,
      history: [],
      expires: Date.now() + 1800000,
    };
    sessionStorage.setItem(key, JSON.stringify(item));
    return item;
  }
  const body = new FormData();
  body.append("file", file || pdf, "INV-042.pdf");
  return request("", "POST", body);
}
export async function change(
  a: Case,
  action: string,
  total: number,
  reason: string,
): Promise<Case> {
  const edit = action === "edit";
  if (!hosted)
    return request(
      "/" + a.id + (edit ? "/fields" : "/decisions"),
      edit ? "PATCH" : "POST",
      JSON.stringify({ version: a.version, total, reason, decision: action }),
    );
  const current = await upload();
  if (current.id !== a.id || current.version !== a.version)
    throw Error("This review changed. Reload the case.");
  if (edit && total !== a.source.due)
    throw Error("Check the highlighted total. Net plus VAT is €119.");
  if (!edit && !reason.trim()) throw Error("Enter a decision reason.");
  const state = edit
    ? "Corrected"
    : action === "approve"
      ? "Posted"
      : "Rejected";
  const next = {
    ...a,
    state,
    version: a.version + 1,
    corrected: edit ? total : a.corrected,
    receipt: state === "Posted" ? crypto.randomUUID() : null,
    postings: state === "Posted" ? 1 : 0,
    history: [
      ...a.history,
      {
        Before: a.state,
        After: state,
        Reason: edit ? "Verified total" : reason,
      },
    ],
  };
  sessionStorage.setItem(key, JSON.stringify(next));
  return next;
}
export async function reset() {
  if (!hosted) await request("", "DELETE");
  sessionStorage.removeItem(key);
  return upload();
}
export const read = (id: string) => request("/" + id);
