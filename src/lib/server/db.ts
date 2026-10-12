import postgres from "postgres";
let client: ReturnType<typeof postgres> | undefined;
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL unavailable");
  if (!client) client = postgres(process.env.DATABASE_URL, { max: 2, prepare: false });
  return client;
}
export function liveConfigured() {
  return !!process.env.DATABASE_URL && !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}
