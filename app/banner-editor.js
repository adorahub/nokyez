"use client";
import {useState,useEffect} from "react";
import {promotion,slots,formats,phase,promoError} from "./home-config";
import {Creative} from "./promos";

const presets={
 "Announcement":{title:"Free delivery this weekend",slot:slots[0]},
 "Black Friday":{title:"Black Friday",copy:"Discover the collection",format:"Large",background:"#111111",ink:"#ffde40",action:"Shop now",link:"/search",slot:"Before Hero"},
 "Discount":{title:"Season sale",copy:"Selected styles",background:"#93172b",format:"Standard",action:"View offers",link:"/search",slot:"Before Product rows"},
 "Image banner":{format:"Original ratio",slot:"Before Campaign"}
};
export default function BannerEditor({draft,patch,edit,buttons,photo}){
 const [phone,preview]=useState(false);
 const [now,time]=useState(null);
 useEffect(()=>{time(Date.now());const id=setInterval(()=>time(Date.now()),30000);return ()=>clearInterval(id)},[]);
 const list=draft.banners;
 return <details open><summary>Announcements & promotional banners ({list.length})</summary>
 <p>Choose a template, edit it and turn on Publish. Save homepage to apply changes. Offers here are display messages. Set sale prices in Products.</p>
 <label><input type="checkbox" checked={draft.showBar} onChange={e=>patch("showBar",e.target.checked)}/> Show the original currency and announcement bar</label>
 <div className="nk-tools">{Object.entries(presets).map(([name,value])=><button type="button" key={name} disabled={list.length>=40} onClick={()=>patch("banners",[{...promotion,...value},...list])}>+ {name}</button>)}</div>
 {list.map((b,i)=>{
  const change=changes=>edit("banners",i,changes);
  function field(key,label,type="text",options){
   const props={value:b[key],onChange:e=>change({[key]:type==="range"?Number(e.target.value):e.target.value})};
   return <label>{label}{options?<select {...props}>{options.map(x=><option key={x}>{x}</option>)}</select>:<input {...props} type={type} maxLength={500}/>}</label>
  }
  return <div key={i} className="nk-entry">
  <div className="cap"><strong>Banner {i+1} · {now?phase(b,now):"Preview"}</strong><label><input type="checkbox" checked={b.enabled} onChange={e=>change({enabled:e.target.checked})}/> Publish</label></div>
  <div className="nk-tools">{["Desktop","Mobile"].map((x,j)=><button type="button" key={x} aria-pressed={phone===!!j} onClick={()=>preview(!!j)}>{x}</button>)}</div>
  <div className="nk-preview" style={{width:phone?360:"100%"}}><Creative b={b} preview phone={phone}/></div>
  <div className="twoup">{field("slot","Placement","",slots)}{field("format","Height","",formats)}</div>
  <p>The first two placements appear across the storefront. Other placements follow homepage sections. Banners in the same position follow this list’s order.</p>
  {field("title","Headline")}{field("copy","Message")}
  <div className="twoup">{field("action","Button text")}{field("link","Store link, e.g. /search")}</div>
  {field("align","Text position","",["left","center","right"])}
  <div className="twoup">{field("background","Background","color")}{field("ink","Text colour","color")}</div>
  {photo("Desktop image",b.image,image=>change(image?{image}:{image:"",mobile:""}))}
  {b.image&&<>{photo("Mobile image (optional)",b.mobile,mobile=>change({mobile}))}
  {field("alt","Image description")}{field("shade","Darken image · "+b.shade+"%","range")}
  {b.format!=="Original ratio"&&<div className="twoup">{field("x","Horizontal focus · "+b.x+"%","range")}{field("y","Vertical focus · "+b.y+"%","range")}</div>}</>}
  <div className="twoup">{field("start","Start · Nigeria time","datetime-local")}{field("end","End · Nigeria time","datetime-local")}</div>
  <small>Leave both dates empty to control visibility manually.</small>
  {promoError(b)&&<p role="alert">{promoError(b)}</p>}
  {buttons("banners",i)}
  </div>
 })}
 </details>
}
