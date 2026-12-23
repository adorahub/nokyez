"use client";
import {useState} from "react";
import {money} from "./store";
import {stages,stage,totals} from "./operations";
import OrderBell from "./order-bell";
import Vehicle from "./vehicle";

const symbols={
 Dashboard:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
 Visitors:"M3 20V4M3 20h18M7 16v-4m5 4V6m5 10V9",
 Customers:"M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
 Orders:"M5 4h14v17H5z M9 2h6v4H9z M9 11h6m-6 4h5",
 Delivery:"M2 5h13v12H8m-4 0H2V5m13 4h4l3 4v4h-2m-4 0h-1M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
 Products:"M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M7 5l10 5",
 "Homepage editor":"M3 10l9-8 9 8v11h-6v-8H9v8H3z",
 "Homepage & fees":"M3 6h18M3 12h18M3 18h18M7 3v6m10 0v6M9 15v6"
};
function Icon({name}){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"><path d={symbols[name]||symbols.Customers}/></svg>}
function Face({src,email}){return src?<img className="face" src={src} alt=""/>:<b className="face">{email.slice(0,2).toUpperCase()}</b>}
export function Profile({email,info,send,reload,role}){
 return <div className="panel"><form onSubmit={e=>send(e,"portrait",reload)}>
 <Face email={email} src={info.photos[email]}/> <b>{email}</b> · {role}
 <label>My profile photo · public image URL<input required type="file" name="photo" accept="image/png,image/jpeg,image/webp"/></label><button className="ink">Save photo</button>
 </form>{Object.entries(info.photos).filter(([k])=>k!==email).map(([k,v])=><p key={k}><Face email={k} src={v}/> {k}</p>)}</div>
}
function Stats({values}){return <div className="metrics">{Object.entries(values).map(([k,v])=><div className="panel" key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>}
const person=a=>[a.first,a.last].filter(Boolean).join(" ")||a.email;
const ident=o=>"#NK"+String(o.id).padStart(5,"0");
const date=v=>v?new Date(v).toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"}):"—";
const closed=o=>["Completed","Cancelled","Declined","Awaiting approval"].includes(stage(o));
function Badge({o}){return <span className="stamp" data-i={stages.indexOf(stage(o))}>{stage(o)}</span>}
function Dashboard({orders,products,info,navigate}){
 const t=info.summary;
 const total=Object.values(info.counts).reduce((a,b)=>a+b,0);
 const low=products.filter(p=>p.stock<=5);
 return <><Stats values={{"Units sold":t.units,"Units remaining":t.left,"Product sales":money(t.sales),"Gross profit":t.profit==null?"Unknown":money(t.profit)}}/>
 <p>Sales count only paid orders that have been delivered or completed. Unpaid requests are excluded. Gross profit deducts recorded unit costs. {t.missing>0&&t.missing+" orders have missing costs."}</p>
 <div className="twoup"><div className="panel"><h2>Order progress</h2>
 {stages.map(s=>[s,info.counts[s]||0]).filter(x=>x[1]).map(([s,n])=><div key={s}>{s} · {n}<progress value={n} max={total}/></div>)}
 {!orders.length&&<p>New orders will appear here.</p>}<button className="ink" onClick={()=>navigate("Orders")}>View orders →</button></div>
 <div className="panel"><h2>Stock alerts · {low.length}</h2>{low.map(p=><p key={p.id}>{p.name} · {p.stock} left</p>)}{!low.length&&<p>No products at or below five units.</p>}<button className="ink" onClick={()=>navigate("Products")}>Manage products →</button></div></div>
 {info.counts["Awaiting approval"]>0&&<p><button className="ink" onClick={()=>navigate("Orders")}>{info.counts["Awaiting approval"]} awaiting approval →</button></p>}
 <h2>Latest orders</h2>{orders.slice(0,5).map(o=><div className="strip" key={o.id}><b>{ident(o)}</b>{date(o.date)}<Badge o={o}/>{money(o.total)}</div>)}</>
}
function Visitors({info}){
 const [days,set]=useState(7);
 const cutoff=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
 const traffic=info.traffic.filter(r=>r.day>=cutoff);
 const daily=new Map();
 let views=0,people=0;
 for(const r of traffic){
  daily.set(r.day,(daily.get(r.day)||0)+r.people);
  views+=r.views;people+=r.people;
 }
 return <><div className="filters">{[1,7,30].map(n=><button key={n} aria-pressed={n===days} onClick={()=>set(n)}>{n===1?"Today":n+" days"}</button>)}</div>
 <Stats values={{"Daily visitors summed":people,"Page views":views}}/>
 <p>One browser per UTC day. Repeat visits on different days count again. Private browsers, tracking preferences and automated traffic affect these figures.</p>
 <div className="panel"><h2>Daily visitors</h2>
 {!daily.size&&"Waiting for storefront visits."}
 {[...daily].map(([day,n])=><div key={day}>{day} · {n}<progress max={people} value={n}/></div>)}
 </div></>
}
function Customers({orders,info}){
 const [query,set]=useState("");
 const list=new Map(info.customers.map(c=>[c.email,{...c,orders:[],registered:true}]));
 for(const o of orders){
  const email=o.address.email.toLowerCase();
  if(!list.has(email))list.set(email,{name:person(o.address),email,orders:[]});
  list.get(email).orders.push(o);
 }
 return <><input type="search" placeholder="Search customers" aria-label="Search customers" onChange={e=>set(e.target.value)}/>
 <p>Order contacts grouped by checkout email. A guest email does not verify identity.</p>
 {[...list.values()].filter(c=>(c.name+" "+c.email).toLowerCase().includes(query.toLowerCase())).map(c=><details key={c.email} className="panel"><summary><Face email={c.name||c.email}/> {c.name} · {c.email} · {c.registered?"Registered":"Guest"} · {c.orders.length} orders</summary>
 {c.orders.map(o=><p key={o.id}>{ident(o)} · {date(o.date)} · {money(o.total)} · {stage(o)}<br/>{o.address.phone} · {o.address.street}</p>)}</details>)}{!list.size&&"No customers yet."}</>
}
const fields={driver:"Assigned driver",phone:"Driver phone",carrier:"Carrier",tracking:"Tracking number",eta:"Estimated arrival",location:"Last reported location",weight:"Weight (kg)",volume:"Volume (m³)",cartons:"Packages",notes:"Package notes"};
function Shipment({o,close,send,reload}){
 const [map,show]=useState(false);
 const a=o.address,s=o.shipment||{},i=stages.indexOf(stage(o));
 const destination=encodeURIComponent([a.street,a.city,a.state,"Nigeria"].filter(Boolean).join(", "));
 return <div className="shipment">
 <div className="cap"><h2>Shipment {ident(o)}</h2><button onClick={close} aria-label="Close shipment">×</button></div>
 <div className="panel">
 <div className="cap"><b>{ident(o)}</b><Badge o={o}/></div>
 <div className="cargo"><div><small>Delivery address</small>{a.street}<small>Assigned to</small>{s.driver||"Unassigned"}</div><div><small>ETA</small>{date(s.eta)}<small>Carrier</small>{s.carrier||"—"}</div><Vehicle bike={s.vehicle==="Bike"}/></div>
 {i>=0&&i<=8&&<><progress max="8" value={Math.max(0,i)}/><div className="cap"><small>Approved</small><b>{stage(o)}</b><small>Completed</small></div></>}
 </div>
 <div className="twoup"><div className="panel"><b>Recipient</b><p>{person(a)}<br/>{a.email}<br/><a href={"tel:"+a.phone}>{a.phone}</a></p><small>Last reported location</small>{s.location||"No update"}<small>Updated</small>{date(o.updated||o.date)}</div>
 <div className="panel"><b>Destination</b><p>View the delivery address on Google Maps.</p><button className="ink" onClick={()=>show(!map)}>{map?"Hide map":"Map view ↗"}</button></div></div>
 {map&&<><iframe title="Delivery address on Google Maps" referrerPolicy="no-referrer" src={"https://maps.google.com/maps?q="+destination+"&output=embed"}/><a target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query="+destination}>Open Google Maps ↗</a></>}
 <div className="panel"><div className="cap"><b>Package details</b><span>{o.lines.reduce((n,l)=>n+Number(l.n),0)} units</span></div>
 {o.lines.map((l,k)=><p key={k}>{l.n} × {l.name} / {l.size} · {money(l.price*l.n)}</p>)}
 <small>{a.delivery} delivery · {money(o.fee)}</small><b>Order total · {money(o.total)}</b></div>
 <div className="panel"><strong>Payment · {o.paymentStatus||"Unpaid"}</strong>
 {o.status==="Awaiting approval"&&<>
 <p>Approval reserves stock. It does not charge the customer. Contact the customer to arrange payment.</p>
 <div className="twoup">{["Approved","Declined"].map(choice=><form key={choice} onSubmit={e=>{
   e.preventDefault();
   if(confirm(choice==="Approved"?"Approve this request and reserve its items?":"Decline this order request?"))send(e,"status",reload);
 }}>
 <input type="hidden" name="id" value={o.id}/><input type="hidden" name="status" value={choice}/>
 <button className={choice==="Approved"?"ink":"rejectNk"}>{choice==="Approved"?"Approve order":"Decline order"}</button>
 </form>)}</div></>}
 </div>
 {!closed(o)&&<form className="panel" onSubmit={e=>send(e,"status",reload)}>
 <input name="version" type="hidden" value={o.updated||""}/><input name="id" type="hidden" value={o.id}/>
 <h3>Update shipment</h3>
 <label>Order status<select name="status" defaultValue={stage(o)}>{stages.slice(0,10).filter((t,index)=>index>=i&&(t!=="Cancelled"||i<=2)).map(t=><option key={t}>{t}</option>)}</select></label>
 <div className="twoup"><label>Vehicle<select name="vehicle" defaultValue={s.vehicle||"Truck"}><option>Truck</option><option>Bike</option></select></label>
 {Object.entries(fields).map(([k,v])=><label key={k}>{v}<input name={k} defaultValue={s[k]} maxLength={200} type={k==="eta"?"date":["weight","volume","cartons"].includes(k)?"number":"text"} min="0" step={k==="cartons"?1:"any"}/></label>)}</div>
 <p>Cancelling before shipment returns reserved items to stock.</p><button className="ink">Save shipment</button></form>}</div>
}
function Orders({orders,tab,send,reload,info}){
 const [query,set]=useState(""),[filter,pick]=useState("All"),[id,choose]=useState(info.orderId||undefined);
 const pool=orders.filter(o=>tab==="Orders"||!closed(o)).filter(o=>[ident(o),stage(o),person(o.address),o.address.email,o.address.street,o.shipment?.tracking].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 const rows=pool.filter(o=>filter==="All"||stage(o)===filter);
 const current=id===null?null:rows.find(o=>o.id===id)||rows[0];
 return <div className={"dispatch "+(current?"split":"")}>
 <div className="manifest"><div className="cap"><h1>{tab}</h1><input type="search" placeholder="Search ID, address or recipient…" aria-label="Search orders" onChange={e=>{set(e.target.value);choose(undefined)}}/></div>
 <div className="filters">{["All",...stages].map(t=><button key={t} aria-pressed={filter===t} onClick={()=>{pick(t);choose(undefined)}}>{t} <em>{t==="All"?pool.length:pool.filter(o=>stage(o)===t).length}</em></button>)}</div>
 <div className="parcels">{rows.map(o=><button className="parcel" key={o.id} aria-pressed={current?.id===o.id} onClick={()=>{choose(o.id);if(innerWidth<980)requestAnimationFrame(()=>document.querySelector(".shipment")?.scrollIntoView())}}>
 <div className="cap"><b>{ident(o)}</b><Badge o={o}/></div>
 <small>Delivery address</small><div className="truncate">{o.address.street}</div><small>ETA</small>{date(o.shipment?.eta)}<small>Assigned to</small><div className="truncate short">{o.shipment?.driver||"Unassigned"}</div><Vehicle bike={o.shipment?.vehicle==="Bike"}/></button>)}</div>
 {!rows.length&&<div className="vacant"><Vehicle/><h2>{orders.length?"No matching shipments":"No orders yet"}</h2>Order cards and package details appear here when orders arrive.</div>}</div>
 {current&&<Shipment key={current.id} o={current} close={()=>choose(null)} send={send} reload={reload}/>}</div>
}
export function Workspace(props){
 const {tab,tabs,navigate,info,email,logout,children}=props;
 const shipping=["Orders","Delivery"].includes(tab);
 return <main className="desk shell">
 <aside className="rail"><a href="/" title="Storefront"><Icon name="Products"/><strong>INNERNOKYES</strong></a>
 {tabs.includes("Orders")&&<OrderBell owner={props.role==="owner"}/>}
 {tabs.map(t=><button key={t} title={t==="Homepage editor"?"Banners & images":t} aria-label={t==="Homepage editor"?"Banners & images":t} aria-pressed={t===tab} onClick={()=>navigate(t)}><Icon name={t}/><span>{t==="Homepage editor"?"Banners & images":t}</span></button>)}
 <div className="identity"><button title="My profile" onClick={()=>navigate(tabs.at(-1))}>{info.photos[email]?<Face email={email} src={info.photos[email]}/>:<Icon name="Customers"/>}<span>My profile</span></button>{logout}</div></aside>
 <div className={"board "+(shipping?"shipping":"")}>
 {props.pending?<p role="status">Opening section…</p>:shipping?<Orders key={tab} {...props}/>:<><h1>{tab==="Homepage editor"?"Banners & images":tab}</h1>{tab==="Dashboard"?<Dashboard {...props}/>:tab==="Visitors"?<Visitors {...props}/>:tab==="Customers"?<Customers {...props}/>:children}</>}
 </div></main>
}
