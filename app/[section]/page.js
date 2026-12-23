import {managers} from "../operations";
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
        ).map((r) => {
          const data=JSON.parse(r.data);
          if(!admin)delete data.shipment;
          return {id:r.id,...data};
        });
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
    const manager=managers(role);
    const [costs,expenses,customers,traffic,photos]=await Promise.all([
      ...["SELECT * FROM @unit_costs","SELECT * FROM @order_costs","SELECT name,email FROM @accounts ORDER BY name","SELECT day,city,country,count(*) AS people,sum(views) AS views FROM @traffic WHERE day>=? GROUP BY day,city,country ORDER BY day DESC"].map(q=>manager?d.prepare(q).all(...(q.includes("?")?[new Date(Date.now()-29*86400000).toISOString().slice(0,10)]:[])):[]),
      d.prepare("SELECT * FROM @portraits"+(role==="owner"?"":" WHERE email=?")).all(...(role==="owner"?[]:[email]))
    ]);
    const index=rows=>Object.fromEntries(rows.map(r=>[r.id,r.cost]));
    const info={costs:index(costs),expenses:index(expenses),customers:customers.map(r=>({...r})),traffic:traffic.map(r=>({...r,people:Number(r.people),views:Number(r.views)})),photos:Object.fromEntries(photos.map(r=>[r.email,r.src]))};
    return (
      <Admin info={info} initial={(await searchParams).view}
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
