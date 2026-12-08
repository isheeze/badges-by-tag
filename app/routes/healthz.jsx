// Health check for the keep-alive workflow and uptime monitors.
// Also runs a tiny query so the Supabase project never counts as idle.
import db from "../db.server";

const DB_TIMEOUT_MS = 5000;

export const loader = async () => {
  const started = Date.now();
  try {
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("database timeout")), DB_TIMEOUT_MS),
      ),
    ]);
    return Response.json(
      { ok: true, db: "up", ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        route: "/healthz",
        message: error?.message,
      }),
    );
    return Response.json(
      { ok: false, db: "down" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
};
