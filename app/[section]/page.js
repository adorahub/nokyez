import { tabsFor } from "../permissions";
import { notFound } from "next/navigation";
import { db, session, catalog } from "../db";
import { Search, Checkout, Account, Admin } from "../screens";
export async function generateMetadata({ params }) {
  const section = (await params).section;
  return {
    title: section[0].toUpperCase() + section.slice(1) + " | INNERNOKYES",
    robots: { index: false, follow: true },
  };
}
export default async function Page({ params, searchParams }) {
  const { section } = await params;
  if (section === "search")
    return <Search initial={String((await searchParams).q || "")} />;
  const { email, role } = await session();
  if (section === "checkout") return <Checkout email={!!role ? "" : email} />;
  const admin = !!role;
  if (!["admin", "account"].includes(section)) notFound();
  const orders =
    !email ||
    (admin && (section !== "admin" || !tabsFor(role).includes("Orders")))
      ? []
      : (
          await (
            await db()
          )
            .prepare(
              "SELECT * FROM @orders " +
                (admin ? "" : "WHERE email=? ") +
                "ORDER BY id DESC",
            )
            .all(...(admin ? [] : [email]))
        ).map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
  if (section === "admin" && admin) {
    const d = await db();
    const members =
      role === "owner"
        ? await d
            .prepare(
              "SELECT email,role,disabled,must_change FROM @staff WHERE role!='owner' ORDER BY email",
            )
            .all()
        : [];
    const events =
      role === "owner"
        ? await d
            .prepare(
              "SELECT actor,action,target,created FROM @staff_events ORDER BY created DESC LIMIT 50",
            )
            .all()
        : [];
    return (
      <Admin
        team={(await searchParams).team === "1"}
        {...await catalog()}
        {...{ orders, email, role }}
        members={members.map((row) => ({ ...row }))}
        events={events.map((row) => ({ ...row }))}
      />
    );
  }
  return (
    <Account
      email={email}
      orders={orders}
      admin={admin}
      restricted={section === "admin"}
    />
  );
}
