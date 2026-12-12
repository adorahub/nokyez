import { db } from "../../db";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const d = await db();
    const ready = await d.prepare("SELECT id FROM @config WHERE id=1").get();
    if (ready)
      return Response.json(
        { database: d.pg ? "postgresql" : "sqlite", ready: true },
        { headers: { "Cache-Control": "no-store" } },
      );
  } catch {}
  return Response.json({ ready: false }, { status: 503 });
}
