import {cookies} from "next/headers";
import {tabData} from "../admin-data";
import {db,session,adminRead} from "../db";
import {Suspense} from "react";
import { notFound } from "next/navigation";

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
  if(section==="admin"){
    const query=await searchParams;
    if(!(await cookies()).get("inner_session")?.value)
      return <Account orders={[]} restricted/>;
    return <Suspense key={JSON.stringify([query.view,query.team,query.order])} fallback={<main className="shell" role="status">Opening admin…</main>}>
      <PrivateAdmin query={query}/>
    </Suspense>;
  }
  const {email,role}=await session();
  if(section==="checkout")return <Checkout email={role?"":email}/>;
  if(section!=="account")notFound();
  const orders=!email||role?[]:(await (await db()).prepare("SELECT id,data FROM @orders WHERE email=? ORDER BY id DESC").all(email)).map(r=>{
    const data=JSON.parse(r.data);
    delete data.shipment;
    return {id:r.id,...data};
  }).filter(o=>o.demo===false);
  return <Account email={email} orders={orders} admin={!!role} restricted={false}/>;
}

async function PrivateAdmin({query}){
  try{
    const data=await adminRead(async d=>{
      const actor=await session(d);
      if(!actor.role)return {email:actor.email};
      return tabData(d,actor,query);
    });
    if(!data.role)return <Account email={data.email} orders={[]} restricted/>;
    return <Admin key={data.initial+":"+data.info.orderId} {...data}/>;
  }catch{
    return <main className="shell" role="alert">
      <h1>Admin temporarily unavailable</h1>
      <p>We couldn’t load this section. Your sign-in details have not changed.</p>
      <a className="cta" href={"/admin?view="+encodeURIComponent(query.view||"")}>Try again</a>
    </main>;
  }
}
