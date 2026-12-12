import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
let contents = "";
try {
  contents = readFileSync(".env.local", "utf8");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
if (
  /^\s*(?:export\s+)?ADMIN_PASSWORD\s*=/m.test(contents) ||
  process.env.ADMIN_PASSWORD
) {
  console.log("Admin password already configured. No changes made.");
} else {
  writeFileSync(
    ".env.local",
    "\nADMIN_PASSWORD=" + randomBytes(24).toString("base64url") + "\n",
    { flag: "a", mode: 0o600 },
  );
  console.log(
    "Generated ADMIN_PASSWORD in .env.local. Keep it private. Restart Next.js and sign in at /admin with username admin.",
  );
}
