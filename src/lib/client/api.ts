export async function readApiResponse<T>(response: Response, fallback: string): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  let payload: Record<string, unknown> | null = null;
  if (contentType.includes("application/json")) {
    try { payload = await response.json(); } catch { /* handled below */ }
  }
  if (!response.ok) {
    const message = payload?.message;
    const error = payload?.error;
    if (error === "service_unavailable") throw new Error("Live service is unavailable right now. Try the sample house.");
    throw new Error(typeof message === "string" ? message : fallback);
  }
  if (!payload) throw new Error(fallback);
  return payload as T;
}
