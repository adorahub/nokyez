"use client";
import {useState,useEffect} from "react";
import {useSearchParams} from "next/navigation";
import {supa,edge,form} from "./client";
import {Account,Admin,Search,Checkout} from "./screens";
import Detail from "./products/[slug]/detail";
import {Front} from "./front";
import Store from "./store";
import {toast} from "./feedback";
const empty={products:[],settings:{}};
async function load(body,signal){
 const r=await edge(body,signal);
 if(!r.ok)throw Error("Request failed");
 return r.json();
}
function Alerts({uid}){
 useEffect(()=>{
  const channel=supa.channel("orders-"+uid)
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"nk_order_updates",filter:"recipient=eq."+uid},
       ({new:row})=>toast("New order #"+row.order_id))
    .subscribe();
  return ()=>{supa.removeChannel(channel)};
 },[uid]);
 return null;
}
export default function Shell({section}){
 const params=useSearchParams(),view=params.get("view"),team=params.get("team");
 const [state,set]=useState(null);
 const key=JSON.stringify([section,view,team]);
 useEffect(()=>{
  if(!supa)return;
  const controller=new AbortController();
  const {signal}=controller;
  const timer=setTimeout(()=>controller.abort(),20000);
  let active=true;
  async function run(){
    const {data:{session}}=await supa.auth.getSession();
    if(section==="admin"){
      if(!session)return {catalog:empty};
      const response=await edge(form("admin",{view,team}),signal);
      if([401,403].includes(response.status))return {catalog:empty,denied:true};
      if(!response.ok)throw Error();
      return {catalog:empty,admin:await response.json(),uid:session.user.id};
    }
    const [catalog,account]=await Promise.all([load(undefined,signal),session&&["account","checkout"].includes(section)?load(form("account"),signal):{orders:[]}]);
    return {catalog,account};
  }
  run().then(value=>{if(active)set({...value,key})}).catch(()=>{if(active)set({key,error:true})}).finally(()=>clearTimeout(timer));
  const {data:{subscription}}=supa.auth.onAuthStateChange(event=>{
   if(event==="SIGNED_OUT"&&active&&section==="admin")set({key,catalog:empty});
  });
  return ()=>{active=false;clearTimeout(timer);controller.abort();subscription.unsubscribe()};
 },[key,section,view,team]);
 if(!supa)return <main className="shell">Preview awaiting an isolated Supabase connection.</main>;
 if(state?.key!==key)return <main className="shell" role="status">Loading…</main>;
 if(state.error)return <main className="shell" role="alert">Unable to load. <button onClick={()=>location.reload()}>Retry</button></main>;
 const {catalog,admin,account}=state;
 const product=section==="item"?catalog.products.find(p=>p.slug===decodeURIComponent(location.pathname.split("/")[2]||"")):null;
 return <Store {...catalog}>
 {section==="admin"?(admin?<><Alerts uid={state.uid}/><Admin key={key} {...admin}/></>:<Account restricted orders={[]}/>):
 section==="account"?<Account {...account}/>:section==="checkout"?<Checkout email={account.admin?"":account.email||""}/>:
 section==="search"?<Search initial={params.get("q")||""}/>:section==="item"?product?<main className="pdp"><Detail p={product}/></main>:<main className="shell">Product unavailable. <a href="/search">Shop all</a></main>:<main><Front/></main>}
 </Store>
}
