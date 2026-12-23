"use client";
import {useEffect,useState,useRef} from "react";
import {createPortal} from "react-dom";
async function request(action,fields={}){
 const body=new FormData();
 for(const [key,value] of Object.entries({action,...fields}))body.set(key,value);
 const res=await fetch("/api/shop",{method:"POST",body,signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error();
 return res.json();
}
function link(id){return "/admin?view=Orders&order="+id}
export default function OrderBell({owner}){
 const [open,toggle]=useState(false),[data,set]=useState(null),[error,fail]=useState(false),[busy,lock]=useState(false);
 const ref=useRef(null),running=useRef(false);
 async function refresh(){
  if(running.current||document.hidden)return;
  running.current=true;
  try{set(await request("inbox"));fail(false)}catch{fail(true)}
  finally{running.current=false}
 }
 useEffect(()=>{
  refresh();
  const id=setInterval(refresh,30000);
  document.addEventListener("visibilitychange",refresh);
  return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",refresh)};
 },[]);
 useEffect(()=>{
   if(!open)return;
   const dlg=ref.current;
   dlg.showModal();
   refresh();
   return ()=>dlg.close();
 },[open]);
 async function act(action,fields,destination){
   lock(true);
   try{await request(action,fields);if(!destination)await refresh()}catch{fail(true)}
   finally{lock(false);if(destination)location.assign(destination)}
 }
 return <>
 <button className="orderbell" title="Order notifications" aria-label={"Order notifications, "+(data?.unread||0)+" unread"} onClick={()=>toggle(true)}>
 <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zM9 20q3 4 6 0M12 1v3"/></svg>
 <span>Alerts</span>{!!data?.unread&&<b>{data.unread}</b>}{error&&<b>!</b>}
 </button>
 {open&&createPortal(<dialog className="inboxNk" ref={ref} aria-label="Order notifications" onCancel={()=>toggle(false)}>
 <div><strong>Order notifications</strong><button aria-label="Close notifications" onClick={()=>toggle(false)}>×</button></div>
 {error&&<p role="alert">Couldn’t refresh alerts. <button onClick={refresh}>Retry</button></p>}
 {!data&&!error&&<p>Loading…</p>}
 {data&&<>
 <div><span>{data.unread} unread</span>{data.unread>0&&<button disabled={busy} onClick={()=>act("read-order",{through:data.items[0].id})}>Mark all read</button>}</div>
 {owner&&(!data.configured?<p>Email delivery is off. Alerts are queued until a sender is connected.</p>:<button disabled={busy} onClick={()=>act("send-alerts")}>{busy?"Working…":"Send queued alerts (up to 5)"}</button>)}
 {!data.items.length&&<p>New order requests will appear here.</p>}
 {data.items.map(item=><button className="nkNotice" data-read={item.read} disabled={busy} key={item.id} onClick={()=>act("read-order",{single:item.id},link(item.id))}>
 <strong>{!item.read&&"● "}#NK{String(item.id).padStart(5,"0")}</strong> · {item.status}
 <small>{new Date(item.date).toLocaleString("en-NG",{timeZone:"Africa/Lagos"})} WAT{owner&&" · Email "+item.mail}</small>
 </button>)}
 </>}
 </dialog>,document.body)}
 </>
}
