import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { products } from "./catalog";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
export const hash = (s) => createHash("sha256").update(s).digest("hex");
import postgres from "postgres";
import { rootCertificates } from "node:tls";
import supabaseCA from "./supabase-ca";
import { cache } from "react";
const schema = `CREATE TABLE IF NOT EXISTS @unit_costs(id INTEGER PRIMARY KEY,cost INTEGER);
CREATE TABLE IF NOT EXISTS @order_costs(id INTEGER PRIMARY KEY,cost BIGINT);
CREATE TABLE IF NOT EXISTS @portraits(email TEXT PRIMARY KEY,src TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS @traffic(day TEXT NOT NULL,visitor TEXT NOT NULL,country TEXT NOT NULL,city TEXT NOT NULL,views INTEGER NOT NULL,PRIMARY KEY(day,visitor));
 CREATE TABLE IF NOT EXISTS @items(id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT);
 CREATE TABLE IF NOT EXISTS @config(id INTEGER PRIMARY KEY,data TEXT);
 CREATE TABLE IF NOT EXISTS @media(id TEXT PRIMARY KEY,bytes BLOB);
 CREATE TABLE IF NOT EXISTS @accounts(email TEXT PRIMARY KEY,name TEXT,salt TEXT,digest TEXT);
 CREATE TABLE IF NOT EXISTS @sessions(token TEXT PRIMARY KEY,email TEXT,expires BIGINT);
CREATE TABLE IF NOT EXISTS @payments(request TEXT PRIMARY KEY, orderid INTEGER);
 CREATE TABLE IF NOT EXISTS @orders(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT,data TEXT);
 CREATE TABLE IF NOT EXISTS @attempts(key TEXT PRIMARY KEY,n INTEGER,expires BIGINT);
CREATE TABLE IF NOT EXISTS @newsletter(email TEXT PRIMARY KEY, joined BIGINT);
CREATE TABLE IF NOT EXISTS @staff(email TEXT PRIMARY KEY,identity_key TEXT UNIQUE NOT NULL,role TEXT NOT NULL,salt TEXT NOT NULL,digest TEXT NOT NULL,disabled INTEGER NOT NULL,must_change INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS one_store_owner ON @staff(role) WHERE role='owner';
CREATE TABLE IF NOT EXISTS @staff_events(actor TEXT,action TEXT,target TEXT,created TEXT);`;
// SQL is static. @ marks a store table, ? marks a bound value.
function adapter(client, pg) {
  const qualify = (text) => text.replaceAll("@", pg ? "innernokyes." : "");
  return {
    pg,
    prepare(text) {
      const query = qualify(text);
      if (!pg) return client.prepare(query);
      let i = 0;
      const sql = query.replaceAll("?", () => "$" + ++i);
      const all = (...values) => client.unsafe(sql, values);
      return {
        all,
        get: async (...values) => (await all(...values))[0],
        run: async (...values) => ({ changes: (await all(...values)).count }),
      };
    },
    async transaction(work) {
      if (pg) return client.begin((tx) => work(adapter(tx, true)));
      client.exec("BEGIN IMMEDIATE");
      try {
        const result = await work(this);
        client.exec("COMMIT");
        return result;
      } catch (error) {
        client.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
const starterSettings = {
  announcement: "COMFORT FOR EVERY BODY.",
  standard: 0,
  express: 3500,
  story:
    "Our first collection pairs black underwear with crisp white bands. The same monogram runs down our white crew socks.",
  headline: "What you wear first should feel like a second skin.",
};
const starterItems = products.map((p) => ({
  ...p,
  price: [15000, 32000, 8500][p.id],
  stock: 30,
  color: p.id === 2 ? "White" : "Black",
  sizes: p.id === 2 ? ["One size"] : ["S", "M", "L", "XL", "XXL"],
  care: "Follow the care instructions on the garment label.",
  banner: ["Boxer briefs", "The matching set", "Crew socks"][p.id],
  featured: true,
  position: p.id,
}));
async function seed(d) {
  if (await d.prepare("SELECT id FROM @config").get()) return;
  await d
    .prepare("INSERT INTO @config VALUES(1,?)")
    .run(JSON.stringify(starterSettings));
  for (const p of starterItems)
    await d
      .prepare("INSERT INTO @items VALUES(?,?)")
      .run(p.id, JSON.stringify(p));
}
async function connect() {
  const url = process.env.DATABASE_URL?.trim().replace(/^["']|["']$/g, "");
  if (!url) {
    const dir =
      process.env.VERCEL === "1"
        ? "/tmp/innernokyes-demo"
        : process.env.STORE_DIR || ".data";
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const sqlite = new DatabaseSync(dir + "/store.sqlite");
    sqlite.exec("PRAGMA busy_timeout=5000;" + schema.replaceAll("@", ""));
    const local = adapter(sqlite, false);
    await local.transaction(seed);
    return local;
  }
  if (/\[YOUR[^\]]*PASSWORD\]|\[PROJECT-REF\]/i.test(url))
    throw Object.assign(Error(), { code: "PLACEHOLDER" });
  const target = new URL(url);
  if (!["postgres:", "postgresql:"].includes(target.protocol))
    throw Error("Invalid DATABASE_URL protocol");
  const sql = postgres(url, {
    prepare: false,
    ssl: ["localhost", "127.0.0.1"].includes(target.hostname)
      ? false
      : {
          rejectUnauthorized: true,
          servername: target.hostname,
          ...(/\.supabase\.(com|co)$/.test(target.hostname)
            ? { ca: [...rootCertificates, supabaseCA] }
            : {}),
        },
    max: 2,
    connect_timeout: 8,
    idle_timeout: 15,
    fetch_types: false,
    onnotice: () => {},
  });
  const d = adapter(sql, true);
  try {
    const [state] =
      await sql`SELECT to_regclass('innernokyes.traffic') as installed`;
    if (!state.installed)
      await sql.begin(async (tx) => {
        await tx`SELECT pg_advisory_xact_lock(738204127)`;
        const [current] =
          await tx`SELECT to_regclass('innernokyes.traffic') as installed`;
        if (current.installed) return;
        await tx`CREATE SCHEMA IF NOT EXISTS innernokyes`;
        await tx`REVOKE ALL ON SCHEMA innernokyes FROM PUBLIC`;
        const ddl = schema
          .replaceAll("@", "innernokyes.")
          .replaceAll(
            "INTEGER PRIMARY KEY AUTOINCREMENT",
            "INTEGER GENERATED BY DEFAULT AS IDENTITY (START WITH 100) PRIMARY KEY",
          )
          .replace("bytes BLOB", "bytes BYTEA");
        for (const stmt of ddl.split(";"))
          if (stmt.trim()) await tx.unsafe(stmt);
        await seed(adapter(tx, true));
      });
    return d;
  } catch (error) {
    await sql.end({ timeout: 1 });
    throw error;
  }
}
export function db() {
  return (globalThis.innerStoreConnection ??= connect().catch((error) => {
    globalThis.innerStoreConnection = undefined;
    const code = String(error.code || "CONFIG");
    const reason = /tenant or user not found/i.test(error.message)
      ? "POOLER_USER"
      : /password authentication failed/i.test(error.message)
        ? "PASSWORD"
        : /^[A-Z0-9_]{2,55}$/.test(code)
          ? code
          : "UNKNOWN";
    console.error("Database unavailable", reason);
    throw Object.assign(Error("Store database unavailable"), { reason });
  }));
}
export const catalog = cache(async function catalog() {
  const d = await db().catch(() => null);
  if (!d)
    return {
      products: starterItems.map((p) => ({ ...p, stock: 0 })),
      settings: {
        ...starterSettings,
        announcement: "Preview only · Checkout temporarily unavailable",
      },
    };
  // One round trip for the shared layout, including the empty catalog.
  const rows = await d.prepare(
    "SELECT id, data FROM @items UNION ALL SELECT NULL AS id, data FROM @config WHERE id=1 ORDER BY id"
  ).all();
  const config = rows.find((row) => row.id === null);
  return {
    products: rows.filter((row) => row.id !== null).map((r) => ({ ...JSON.parse(r.data), id: r.id })),
    settings: JSON.parse(config.data),
  };
});
export async function session() {
  const raw = (await cookies()).get("inner_session")?.value || "";
  const token = hash(
    raw.startsWith("a.") ? raw + ":" + process.env.ADMIN_PASSWORD : raw,
  );
  if (!raw) return { token };
  const d = await db().catch(() => null);
  if (!d) return { token };
  const row = await d
    .prepare("SELECT email FROM @sessions WHERE token=? AND expires>?")
    .get(token, Date.now());
  if (row?.email === "admin") {
    if (await d.prepare("SELECT email FROM @staff WHERE role='owner'").get())
      return { token };
    return { token, email: "admin", role: "bootstrap" };
  }
  if (row?.email?.startsWith("staff:") && !row.email.includes("@")) {
    const member = await d
      .prepare(
        "SELECT email,role,must_change FROM @staff WHERE identity_key=? AND disabled=0",
      )
      .get(row.email);
    if (!member) return { token };
    return {
      token,
      email: member.email,
      identity: row.email,
      role: member.must_change ? "pending" : member.role,
    };
  }
  return { token, email: row?.email };
}
