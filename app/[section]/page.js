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
  const { email } = await session();
  if (section === "checkout")
    return <Checkout email={email === "admin" ? "" : email} />;
  const admin = email === "admin";
  if (!["admin", "account"].includes(section)) notFound();
  const orders = !email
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
  if (section === "admin" && admin)
    return <Admin {...await catalog()} orders={orders} />;
  return (
    <Account
      email={email}
      orders={orders}
      admin={admin}
      restricted={section === "admin"}
    />
  );
}
