import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { roles } from "./permissions";
import { hash } from "./db";

const random = () => randomBytes(32).toString("hex");
const derive = async (password, salt) =>
  (await promisify(scrypt)(password, salt, 64)).toString("hex");
function requireInput(value, message = "Check your details and try again.") {
  if (!value) throw new Error(message, { cause: "input" });
}
export const staffActions = [
  "setup-owner",
  "change-password",
  "create-staff",
  "set-role",
  "suspend",
  "restore",
  "remove-staff",
  "reset-password",
];
function legacy(password) {
  const secret = process.env.ADMIN_PASSWORD;
  return (
    secret?.length >= 12 &&
    timingSafeEqual(Buffer.from(hash(password)), Buffer.from(hash(secret)))
  );
}
async function matches(row, password) {
  const digest = await derive(password, row?.salt || random());
  return (
    row &&
    !row.disabled &&
    timingSafeEqual(Buffer.from(row.digest), Buffer.from(digest))
  );
}
export async function staffLogin(d, key, password) {
  const error = "Incorrect credentials or account unavailable.";
  if (key === "admin") {
    requireInput(
      legacy(password) &&
        !(await d.prepare("SELECT email FROM @staff WHERE role='owner'").get()),
      error,
    );
    return "admin";
  }
  const row = await d.prepare("SELECT * FROM @staff WHERE email=?").get(key);
  requireInput(await matches(row, password), error);
  return row.identity_key;
}
export async function audit(d, actor, action, target) {
  await d
    .prepare(
      "INSERT INTO @staff_events(actor,action,target,created) VALUES(?,?,?,?)",
    )
    .run(actor, action, target, new Date().toISOString());
}
export async function manageStaff(d, actor, f) {
  const { action } = f;
  const setup = action === "setup-owner",
    own = action === "change-password";
  requireInput(
    actor.role &&
      (setup
        ? actor.role === "bootstrap"
        : own
          ? actor.role !== "bootstrap"
          : actor.role === "owner"),
    "Access denied.",
  );
  const target = own
    ? actor.email
    : String(f.email || "")
        .trim()
        .toLowerCase();
  requireInput(
    target.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target),
    "Enter a valid admin email.",
  );
  if (!own)
    requireInput(
      target !== actor.email,
      "You cannot change your own role or access.",
    );
  if (own || setup) {
    requireInput(typeof f.current === "string" && f.current.length <= 256);
    const row =
      own &&
      (await d
        .prepare("SELECT * FROM @staff WHERE identity_key=?")
        .get(actor.identity));
    requireInput(
      setup ? legacy(f.current) : await matches(row, f.current),
      "Current password is incorrect.",
    );
    requireInput(f.password !== f.current, "Choose a different password.");
  }
  const create = setup || action === "create-staff";
  if ((create && !setup) || action === "set-role")
    requireInput(Object.hasOwn(roles, f.role), "Choose a staff role.");
  const salt = random(),
    identity = "staff:" + random();
  let digest;
  if (create || own || action === "reset-password") {
    requireInput(
      typeof f.password === "string" &&
        f.password.trim().length >= 12 &&
        f.password.length <= 256,
      "Use 12–256 characters.",
    );
    requireInput(f.password === f.confirmation, "Passwords do not match.");
    digest = await derive(f.password, salt);
  }
  await d.transaction(async (tx) => {
    if (create) {
      const result = await tx
        .prepare(
          "INSERT INTO @staff(email,identity_key,role,salt,digest,disabled,must_change) VALUES(?,?,?,?,?,0,?) ON CONFLICT DO NOTHING",
        )
        .run(
          target,
          identity,
          setup ? "owner" : f.role,
          salt,
          digest,
          setup ? 0 : 1,
        );
      requireInput(result.changes, "This admin or owner already exists.");
      if (setup)
        await tx.prepare("DELETE FROM @sessions WHERE email='admin'").run();
    } else {
      const member = await tx
        .prepare(
          "SELECT identity_key,role FROM @staff WHERE email=?" +
            (tx.pg ? " FOR UPDATE" : ""),
        )
        .get(target);
      requireInput(
        member &&
          (own
            ? member.identity_key === actor.identity
            : member.role !== "owner"),
        "Account unavailable. Sign in again.",
      );
      if (action === "remove-staff") {
        await tx.prepare("DELETE FROM @portraits WHERE email=?").run(target);
        await tx.prepare("DELETE FROM @staff WHERE email=?").run(target);
      }
      else if (digest)
        await tx
          .prepare(
            "UPDATE @staff SET salt=?,digest=?,must_change=?,identity_key=? WHERE email=?",
          )
          .run(salt, digest, own ? 0 : 1, identity, target);
      else if (action === "set-role")
        await tx
          .prepare("UPDATE @staff SET role=?,identity_key=? WHERE email=?")
          .run(f.role, identity, target);
      else
        await tx
          .prepare("UPDATE @staff SET disabled=?,identity_key=? WHERE email=?")
          .run(action === "suspend" ? 1 : 0, identity, target);
      await tx
        .prepare("DELETE FROM @sessions WHERE email=?")
        .run(member.identity_key);
    }
    await audit(tx, actor.email, action, target);
  });
  return setup || own;
}
