import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { products } from "./catalog";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
export const hash = (s) => createHash("sha256").update(s).digest("hex");
let connection;
export function db() {
  if (connection) return connection;
  const dir = process.env.VERCEL === "1" ? "/tmp/innernokyes-demo" : (process.env.STORE_DIR || ".data");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const d = new DatabaseSync(dir + "/store.sqlite");
  d.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT);
 CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,data TEXT);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,bytes BLOB);
 CREATE TABLE IF NOT EXISTS accounts(email TEXT PRIMARY KEY,name TEXT,salt TEXT,digest TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS payments(request TEXT PRIMARY KEY, orderId INTEGER);
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,email TEXT,data TEXT);
 CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY,n INTEGER,expires INTEGER);
 BEGIN IMMEDIATE;`);
  if (!d.prepare("SELECT id FROM config").get()) {
    d.prepare("INSERT INTO config VALUES(1,?)").run(
      JSON.stringify({
        announcement: "COMFORT FOR EVERY BODY.",
        standard: 0,
        express: 3500,
        story:
          "Our first collection pairs black underwear with crisp white bands. The same monogram runs down our white crew socks.",
        headline: "What you wear first should feel like a second skin.",
      }),
    );
    for (const p of products)
      d.prepare("INSERT INTO items VALUES(?,?)").run(
        p.id,
        JSON.stringify({
          ...p,
          price: [15000, 32000, 8500][p.id],
          stock: 30,
          color: p.id === 2 ? "White" : "Black",
          sizes: p.id === 2 ? ["One size"] : ["S", "M", "L", "XL", "XXL"],
          care: "Follow the care instructions on the garment label.",
          banner: ["Boxer briefs", "The matching set", "Crew socks"][p.id],
          featured: true,
          position: p.id,
        }),
      );
  }
  d.exec("COMMIT");
  connection = d;
  return d;
}
export function catalog() {
  const products = db()
    .prepare("SELECT * FROM items ORDER BY id")
    .all()
    .map((r) => ({ ...JSON.parse(r.data), id: r.id }));
  const settings = JSON.parse(
    db().prepare("SELECT data FROM config").get().data,
  );
  return { products, settings };
}
export async function session() {
  const raw = (await cookies()).get("inner_session")?.value || "";
  const token = hash(
    raw.startsWith("a.") ? raw + ":" + process.env.ADMIN_PASSWORD : raw,
  );
  const row = db()
    .prepare("SELECT email FROM sessions WHERE token=? AND expires>?")
    .get(token, Date.now());
  return { token, email: row?.email };
}
