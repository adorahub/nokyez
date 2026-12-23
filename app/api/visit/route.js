import {db,hash} from "../../db";
export async function POST(req){
 const h=req.headers;
 if(!h.get("origin")||new URL(h.get("origin")).host!==h.get("host"))return new Response(null,{status:403});
 const id=h.get("x-store-visit");
 if(!/^[a-f0-9-]{36}$/.test(id||""))return new Response(null,{status:400});
 const day=new Date().toISOString().slice(0,10);
 const d=await db();
 let city="Unknown";
 try{city=decodeURIComponent(h.get("x-vercel-ip-city")||city).slice(0,80)}catch{}
 await d.prepare("INSERT INTO @traffic(day,visitor,country,city,views) VALUES(?,?,?,?,1) ON CONFLICT(day,visitor) DO UPDATE SET views=traffic.views+1")
 .run(day,hash(day+id),(h.get("x-vercel-ip-country")||"Unknown").slice(0,12),city);
 if(Math.random()<0.05)await d.prepare("DELETE FROM @traffic WHERE day<?").run(new Date(Date.now()-30*86400000).toISOString().slice(0,10));
 return new Response(null,{status:204});
}
