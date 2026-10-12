export async function readApiResponse<T>(response: Response, fallback: string): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  let payload: Record<string, unknown> | null = null;
  if (contentType.includes("application/json")) {
    try { payload = await response.json(); } catch { /* handled below */ }
  }
  if (!response.ok) {
    const nested = payload?.error && typeof payload.error === "object" ? payload.error as Record<string, unknown> : null;
    const message = nested?.message ?? payload?.message;
    const code = nested?.code ?? payload?.error;
    if (code === "service_unavailable" || code === "live_creation_unavailable") throw new Error(typeof message === "string" ? message : "Live service is unavailable right now. Try the sample house.");
    throw new Error(typeof message === "string" ? message : fallback);
  }
  if (!payload) throw new Error(fallback);
  return payload as T;
}
