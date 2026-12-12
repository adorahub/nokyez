import { db } from "../../db";
export async function GET(req, { params }) {
  const row = await (
    await db()
  )
    .prepare("SELECT bytes FROM @media WHERE id=?")
    .get((await params).id);
  return row
    ? new Response(row.bytes, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public,max-age=31536000,immutable",
        },
      })
    : new Response(null, { status: 404 });
}
