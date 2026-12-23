"use client";
import {createClient} from "@supabase/supabase-js";

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// This gateway expects the project's public anon JWT, never a service credential.
export function publicConfig(url,key){
 if(!url||!key)return false;
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))return false;
 try{return JSON.parse(atob(key.split(".")[1].replaceAll("-","+").replaceAll("_","/"))).role==="anon"}catch{return false}
}
export const supa=publicConfig(url,anon)?createClient(url,anon):null;
const bucket=url+"/storage/v1/object/public/nk-public-images/";
export const media=path=>/^\/media\/[0-9a-f]{64}$/.test(path)?bucket+path.slice(7):path;
export function form(action,fields={}){
 const data=new FormData();
 data.set("action",action);
 for(const [k,v] of Object.entries(fields))if(v!=null)data.set(k,v);
 return data;
}
export async function edge(body,signal){
 if(!supa)throw Error("Supabase test connection required.");
 const {data:{session}}=await supa.auth.getSession();
 const headers={apikey:anon,Authorization:"Bearer "+(session?.access_token||anon)};
 return fetch(url+"/functions/v1/nokyez-store",{method:body?"POST":"GET",headers,body,cache:"no-store",signal:signal||AbortSignal.timeout(body?18000:9000)});
}
const failure=error=>Response.json({error},{status:400});
export async function shop({body}){
 const action=body.get("action");
 if(action==="logout"){
  await supa.auth.signOut({scope:"local"});
  return Response.json({});
 }
 if(["staff-login","login","register"].includes(action)){
   const email=body.get("email").trim().toLowerCase();
   const password=body.get("password");
   if(action==="register"){
     const {data,error}=await supa.auth.signUp({email,password,options:{data:{name:body.get("name")},emailRedirectTo:location.origin+"/account"}});
     if(error)return failure(error.message);
     if(!data.session)return Response.json({confirmation:true});
     return Response.json({});
   }
   const staff=action==="staff-login";
   const auth=await supa.auth.signInWithPassword({email,password});
   if(auth.error)return failure("Check your sign-in details and confirm your email.");
   if(staff){
     const r=await edge(form("admin"));
     if(!r.ok){
       await supa.auth.signOut({scope:"local"});
       return failure("Admin access unavailable. Check your account with the owner.");
     }
   }
   return Response.json({admin:staff});
 }
 const res=await edge(body);
 if(action==="change-password"&&res.ok)await supa.auth.signOut({scope:"local"});
 return res;
}
