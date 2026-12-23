"use client";
import {media,shop,edge,form as payload} from "./client";
import {useState,useEffect} from "react";
import {phase,moment} from "./home-config";
import "./promos.css";

export function Creative({b,preview=false,phone=false}){
 const content=<div className="nk-promo" data-align={b.align} data-size={b.format} style={{backgroundColor:b.background,color:b.ink,textAlign:b.align}}>
 {b.image&&<picture>
 {!preview&&b.mobile&&<source media="(max-width: 680px)" srcSet={media(b.mobile)}/>}
 <img src={media(phone&&b.mobile?b.mobile:b.image)} alt={b.alt} style={{objectPosition:b.x+"% "+b.y+"%"}}/>
 </picture>}
 {b.image&&<i style={{opacity:b.shade/100}}/>}
 {(b.title||b.copy||b.action)&&<div className="nk-message">
 {b.title&&<strong>{b.title}</strong>}{b.copy&&<span>{b.copy}</span>}{b.action&&<b>{b.action} ↗</b>}
 </div>}</div>;
 return !preview&&b.link?<a className="nk-click" href={b.link}>{content}</a>:content;
}
export function Promotions({h,slot}){
 const [now,tick]=useState(null);
 useEffect(()=>{
   const dates=h.banners.filter(b=>b.enabled&&b.slot===slot).flatMap(b=>[b.start,b.end]).filter(Boolean).map(moment);
   if(!dates.length)return;
   let timer;
   function sync(){
     const time=Date.now();
     tick(time);
     const next=Math.min(...dates.filter(t=>t>time));
     if(Number.isFinite(next))timer=setTimeout(sync,Math.min(next-time+50,86400000));
   }
   sync();
   return ()=>clearTimeout(timer);
 },[h.banners,slot]);
 return h.banners.map((b,i)=>b.slot===slot&&(!(b.start||b.end)||now!==null)&&phase(b,now)==="Live"?<Creative key={i} b={b}/>:null);
}
