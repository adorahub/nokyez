import postgres from "npm:postgres@3.4.7";
import {createClient} from "npm:@supabase/supabase-js@2.49.8";
import {createHash,randomBytes} from "node:crypto";

import {Buffer} from "node:buffer";
import {allowed,roles} from "./permissions.js";
import {tabData} from "./admin-data.js";
import {stages,managers} from "./operations.js";
import {blocks,defaults,promotion,promoError} from "./home-config.js";

const env=(k)=>Deno.env.get(k);
const secret=env("SUPABASE_SERVICE_ROLE_KEY")||JSON.parse(env("SUPABASE_SECRET_KEYS")||"{}").default;
const base=env("SUPABASE_URL");
const publicKey=env("SUPABASE_ANON_KEY");
const client=(key)=>createClient(base,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
const service=client(secret);
const sql=postgres(env("SUPABASE_DB_URL"),{prepare:false,max:2,connect_timeout:5,idle_timeout:8,fetch_types:false,onnotice:()=>{}});
const random=()=>randomBytes(32).toString("hex");
const hash=(v)=>createHash("sha256").update(v).digest("hex");
const deny="Unable to sign in. Check your details.";
function database(conn){
 return {
  pg:true,
  prepare(text){
   let i=0;
   const statement=text.replaceAll("@","innernokyes.").replaceAll("?",()=>"$"+(++i));
   const all=(...args)=>conn.unsafe(statement,args);
   return {all,get:async(...args)=>(await all(...args))[0],run:async(...args)=>({changes:(await all(...args)).count})};
  },
  transaction:(fn)=>conn.begin(tx=>fn(database(tx)))
 };
}
const d=database(sql);
async function catalog(){
 const rows=await d.prepare("SELECT id,data FROM @items UNION ALL SELECT NULL,data FROM @config WHERE id=1 ORDER BY id").all();
 return {products:rows.filter(r=>r.id!==null).map(r=>({...JSON.parse(r.data),id:r.id})),settings:JSON.parse(rows.find(r=>r.id===null).data)};
}
const audit=(db,email,action,target)=>db.prepare("INSERT INTO @staff_events VALUES(?,?,?,?)").run(email,action,target,Date.now());
async function authActor(req){
 const token=req.headers.get("authorization")?.replace(/^Bearer /i,"");
 if(!token)throw Error("Session required.",{cause:"auth"});
 if(token===publicKey)return {};
 const {data,error}=await service.auth.getUser(token);
 if(error||!data.user?.email_confirmed_at)throw Error("Sign in again.",{cause:"auth"});
 const uid=data.user.id;
 const sessionId=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString()).session_id;
 const active=await sql`select id,created_at from auth.sessions where user_id=${uid} and id=${sessionId} and (not_after is null or not_after>now())`;
 if(!active.length)throw Error("Sign in again.",{cause:"auth"});
 const [staff]=await sql`select s.email,s.disabled,s.role,s.must_change,s.auth_after,p.src from innernokyes.staff s left join innernokyes.portraits p on p.email=s.email where s.auth_id=${uid}`;
 if(staff){
   if(staff.disabled||+new Date(active[0].created_at)<Number(staff.auth_after)||staff.email!==data.user.email?.toLowerCase())throw Error("Sign in again.",{cause:"auth"});
   return {uid,email:staff.email,role:staff.must_change?"pending":staff.role,photo:staff.src,token};
 }
 return {uid,email:data.user.email.toLowerCase(),token};
}
async function manage(actor,f){
 const {email,uid,role}=actor;
 const action=f.action,own=action==="change-password";
 check(uid&&role&&(own||role==="owner"),"Access denied.");
 const target=own?email:str(f.email,254).toLowerCase();
 check(validEmail(target)&&(own||target!==email));
 if(["create-staff","set-role"].includes(action))check(Object.hasOwn(roles,f.role));
 const change=own||action==="create-staff"||action==="reset-password";
 if(change)check(typeof f.password==="string"&&f.password.trim().length>=12&&f.password.length<=256&&f.password===f.confirmation,"Confirm a password of at least 12 characters.");
 if(own){
   check(f.current!==f.password,"Choose a different password.");
   const auth=client(publicKey).auth;
   const r=await auth.signInWithPassword({email,password:f.current});
   check(!r.error&&r.data.user?.id===uid,deny);
   await auth.signOut({scope:"local"});
 }
 const identity="staff:"+random();
 if(action==="create-staff"){
  const prior=await sql`select 1 from innernokyes.staff where email=${target}`;
  check(!prior.length,"Staff already exists.");
  const r=await service.auth.admin.createUser({email:target,password:f.password,email_confirm:true});
  check(!r.error&&r.data.user,"Unable to create this staff member.");
  await sql`insert into innernokyes.staff(email,identity_key,role,salt,digest,disabled,must_change,auth_id) values(${target},${identity},${f.role},${random()},${random()+random()},0,1,${r.data.user.id})`;
 }else{
  const [member]=await sql`select auth_id,role,identity_key from innernokyes.staff where email=${target}`;
  check(member&&(own?member.auth_id===uid:member.role!=="owner"),"Unavailable staff account.");
  if(change){
   check(member.auth_id,"Staff must link their account first.");
   const r=await service.auth.admin.updateUserById(member.auth_id,{password:f.password});
   check(!r.error,"Could not update password.");
  }
  await sql.begin(async tx=>{
   if(action==="remove-staff"){
    await tx`delete from innernokyes.portraits where email=${target}`;
    await tx`delete from innernokyes.staff where email=${target} and role!='owner'`;
   }else{
    const now=Date.now();
    await tx`update innernokyes.staff set identity_key=${identity},auth_after=${now},
      role=case when ${action==="set-role"} then ${f.role||member.role} else role end,
      must_change=case when ${change} then ${own?0:1}::integer else must_change end,
      disabled=case when ${action==="suspend"} then 1 when ${action==="restore"} then 0 else disabled end
      where email=${target}`;
   }
   await tx`delete from innernokyes.sessions where email=${member.identity_key}`;
   await tx`delete from public.nk_order_updates where recipient=${member.auth_id}`;
  });
 }
 await audit(d,email,action,target);
 return Response.json({signOut:own});
}
const bucket="nk-public-images";
async function upload(file,old=null){
 if(!file?.size)return old;
 check(file.size<=4000000,"Choose an image under 4 MB.");
 const bytes=new Uint8Array(await file.arrayBuffer());
 const hex=Buffer.from(bytes.slice(0,12)).toString("hex");
 const mime=hex.startsWith("89504e470d0a1a0a")?"image/png":hex.startsWith("ffd8ff")?"image/jpeg":/^52494646[0-9a-f]{8}57454250/.test(hex)?"image/webp":"";
 check(mime&&file.type===mime,"Choose a JPG, PNG or WebP.");
 const id=hash(bytes);
 const opts={contentType:mime,cacheControl:"31536000",upsert:false};
 const put=()=>service.storage.from(bucket).upload(id,bytes,opts);
 let r=await put();
 if(r.error&&/bucket not found/i.test(r.error.message)){
   await service.storage.createBucket(bucket,{public:true,fileSizeLimit:4000000,allowedMimeTypes:["image/png","image/jpeg","image/webp"]});
   r=await put();
 }
 check(!r.error||/already exists/i.test(r.error.message),"Image could not be stored.");
 return "/media/"+id;
}
function check(ok, message = "Check the information and try again.") {
  if (!ok) throw new Error(message, { cause: "input" });
}
function str(v, max = 120) {
  check(typeof v === "string" && v.trim() && v.length <= max);
  return v.trim();
}
function number(v, max = 100000000) {
  check(
    v !== "" && v != null && Number.isSafeInteger(+v) && +v >= 0 && +v <= max,
  );
  return +v;
}
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

async function handle(req){
  if(req.method==="GET"){
    const {products,settings}=await catalog();
    return Response.json({products,settings});
  }
  if(req.method!=="POST")return new Response(null,{status:405});
  check(Number(req.headers.get("content-length")||0)<12000000,"Upload smaller files.");
  const f=Object.fromEntries(await req.formData());
  const action=str(f.action,50);
  const ok=(data={})=>Response.json(data);
  
  if(action==="visit"){
    check(/^[a-f0-9-]{36}$/.test(f.id));
    const day=new Date().toISOString().slice(0,10);
    await d.prepare("INSERT INTO @traffic(day,visitor,country,city,views) VALUES(?,?,?,?,1) ON CONFLICT(day,visitor) DO UPDATE SET views=traffic.views+1").run(day,hash(day+f.id),"","");
    if(Math.random()<0.05)await d.prepare("DELETE FROM @traffic WHERE day<?").run(new Date(Date.now()-30*86400000).toISOString().slice(0,10));
    return ok();
  }
  const actor=await authActor(req);
  const {email,role,uid}=actor;
  if(action==="admin"){
    if(!role)return Response.json({error:"Administrator sign-in required."},{status:403});
    return ok(await tabData(d,actor,{view:f.view,team:f.team}));
  }
  if(action==="account"){
    if(!uid)return ok({orders:[]});
    if(role)return ok({email,admin:true,orders:[]});
    const {data}=await service.auth.admin.getUserById(uid);
    const name=String(data.user?.user_metadata?.name||email).slice(0,120);
    await sql`insert into innernokyes.accounts(email,name,salt,digest,auth_id) values(${email},${name},${random()},${random()+random()},${uid}) on conflict(email) do nothing`;
    const orders=await sql`select id,data from innernokyes.orders where email=${"auth:"+uid} order by id desc`;
    return ok({email,orders:orders.map(r=>{const v=JSON.parse(r.data);delete v.shipment;return {id:r.id,...v}})});
  }
  if(["change-password","create-staff","set-role","suspend","restore","remove-staff","reset-password"].includes(action))return await manage(actor,f);
  if(action==="portrait"){
    check(role&&role!=="pending");
    const src=await upload(f.photo);
    check(src,"Choose a photo.");
    await d.prepare("INSERT INTO @portraits VALUES(?,?) ON CONFLICT(email) DO UPDATE SET src=excluded.src").run(email,src);
    return ok();
  }
    if (action === "order") {
      const { products, settings } = await catalog();
      check(/^[a-f0-9-]{36}$/.test(f.attempt));
      const request = hash(f.attempt);
      const previous = await d
        .prepare("SELECT orderid FROM @payments WHERE request=?")
        .get(request);
      if (previous) return ok({ id: previous.orderid });
      const bag = JSON.parse(f.bag);
      check(Object.keys(bag).length > 0);
      const remaining = new Map();
      const lines = Object.entries(bag).map(([key, n]) => {
        const [id, size] = key.split("|");
        const p = products.find((x) => String(x.id) === id);
        check(
          p && p.sizes.includes(size) && number(n, 99) > 0,
          "Please check your bag.",
        );
        const left = (remaining.get(p) ?? p.stock) - n;
        check(left >= 0, "Not enough stock. Reduce your quantity.");
        remaining.set(p, left);
        return { name: p.name, size, n, price: p.price };
      });
      const address = {};
      for (const field of [
        "email",
        "phone",
        "street",
        "billing",
        "payment",
        "delivery",
      ])
        address[field] = str(f[field], 300);
      check(
        /^\+?[0-9 ()-]+$/.test(address.phone) &&
          /^\d{7,15}$/.test(address.phone.replace(/\D/g, "")),
        "Enter a valid phone number.",
      );
      for (const field of ["first", "last", "city", "state", "postal"])
        if (f[field]) address[field] = str(f[field], 300);
      check(
        validEmail(address.email) &&
          ["standard", "express"].includes(address.delivery) &&
          ["Card", "Bank transfer", "USSD"].includes(address.payment),
      );
      const fee = settings[address.delivery];
      const total = lines.reduce((sum, l) => sum + l.price * l.n, fee);
      check(
        total === +f.total,
        "Prices changed. Reload before placing your order.",
      );
      return await d.transaction(async (tx) => {
        // Simulated checkouts issue a receipt without consuming real inventory.
        const order = {
          demo:true,
          lines,
          address,
          total,
          fee,
          date: new Date().toISOString(),
          status: "Pending",
        };
        const { id } = await tx
          .prepare("INSERT INTO @orders(email,data) VALUES(?,?) RETURNING id")
          .get(role || !uid ? null : "auth:"+uid, JSON.stringify(order));
        await tx.prepare("INSERT INTO @payments VALUES(?,?)").run(request, id);
        return ok({ id });
      });
    }
    if (action === "newsletter") {
      const address = str(f.email, 254).toLowerCase();
      check(validEmail(address) && f.consent === "on");
      await d
        .prepare("INSERT INTO @newsletter VALUES(?,?) ON CONFLICT DO NOTHING")
        .run(address, Date.now());
      return ok();
    }
    if (!allowed(role, action))
      return Response.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    if (action === "homepage-image") {
      const src = await upload(f.photo);
      check(src);
      return ok({ src });
    }
    if (action === "homepage") {
      const input = JSON.parse(str(f.home, 80000));
      function clean(value, template) {
        if (Array.isArray(template)) {
          check(Array.isArray(value) && value.length <= 40);
          return value.map((row) => clean(row, template[0]));
        }
        if (typeof template === "object")
          return Object.fromEntries(
            Object.entries(template).map(([key, def]) => [
              key,
              clean(value[key], def),
            ]),
          );
        check(typeof value === typeof template);
        if (typeof value === "string") check(value.length <= 500);
        return value;
      }
      const h = clean({banners:[],showBar:true,modelsOnly:false,...input}, {...defaults,banners:[promotion],showBar:true,modelsOnly:false});
      for(const banner of h.banners){
        const error=promoError(banner);
        check(!error,error);
      }
      check(
        h.sections.length === blocks.length &&
          blocks.every((k) => h.sections.some((s) => s.name === k)),
      );
      check(
        h.speed >= 10 &&
          h.speed <= 200 &&
          h.fontSize >= 24 &&
          h.fontSize <= 100 &&
          h.interval >= 1500 &&
          h.interval <= 30000,
        "Check the speed, size and interval ranges.",
      );
      check(
        h.ticker.trim() && h.heading.trim() && h.brand.trim(),
        "Enter headline, brand and moving text.",
      );
      check(
        /^\/(?!\/)[a-z0-9_/?#=&.-]*$/i.test(h.destination),
        "Use a store path starting with /.",
      );
      for (const url of [h.socialInstagram, h.socialX])
        check(
          !url || new URL(url).protocol === "https:",
          "Enter a full HTTPS link.",
        );
      for (const path of [h.logo, h.campaign, ...h.models.map((m) => m.src)].filter(Boolean))
        check(
          /^\/(?:innernokyes\.webp|campaign\.webp|look-[0-5]\.webp|media\/[a-f0-9]{64})$/.test(
            path,
          ),
        );
      for (const c of [h.sky, h.floor, h.background])
        check(/^#[a-f0-9]{6}$/i.test(c));
      for (const pair of [...h.models, ...h.pairs])
        check(
          pair.product !== pair.extra,
          "Choose different products for each pair.",
        );
      await d
        .prepare(
          d.pg
            ? "UPDATE @config SET data=jsonb_set(data::jsonb,'{home}',?::jsonb)::text WHERE id=1"
            : "UPDATE @config SET data=json_set(data,'$.home',json(?))",
        )
        .run(JSON.stringify(h));
      await audit(d, email, action, "Homepage");
      return ok();
    }
    if (action === "settings") {
      const data = {
        announcement: str(f.announcement, 60),
        headline: str(f.headline),
        story: str(f.story, 2000),
        standard: number(f.standard),
        express: number(f.express),
      };
      await d.prepare(d.pg
        ? "UPDATE @config SET data=(data::jsonb || ?::jsonb)::text WHERE id=1"
        : "UPDATE @config SET data=json_patch(data,?) WHERE id=1").run(JSON.stringify(data));
    } else if (action === "status") {
      check(stages.includes(f.status));
      const fields=["driver","phone","carrier","eta","weight","volume","cartons","tracking","vehicle","location","notes"];
      const shipment=Object.fromEntries(fields.map(key=>[key,f[key]?str(f[key],200):""]));
      check(["Bike","Truck"].includes(shipment.vehicle));
      for(const key of ["weight","volume","cartons"]) if(shipment[key])check(Number.isFinite(+shipment[key])&&+shipment[key]>=0&&(key!=="cartons"||Number.isSafeInteger(+shipment[key])));
      if(shipment.eta)check(/^\d{4}-\d{2}-\d{2}$/.test(shipment.eta)&&Number.isFinite(Date.parse(shipment.eta)));
      const id=number(f.id);
      const row=await d.prepare("SELECT data FROM @orders WHERE id=?").get(id);
      check(row,"Order unavailable.");
      const order=JSON.parse(row.data);
      check(order.demo===false,"Order unavailable.");
      check((f.version||"")===(order.updated||""),"Order changed. Refresh before editing.");
      order.status=f.status;
      order.shipment=shipment;
      order.updated=new Date().toISOString();
      const saved=await d.prepare("UPDATE @orders SET data=? WHERE id=? AND data=?").run(JSON.stringify(order),id,row.data);
      check(saved.changes,"Order changed. Refresh before editing.");
    } else if (action === "delete") {
      await d.transaction(async tx=>{
        await tx.prepare("DELETE FROM @unit_costs WHERE id=?").run(number(f.id));
        await tx.prepare("DELETE FROM @items WHERE id=?").run(number(f.id));
      });
    } else if (action === "product") {
      const { products } = await catalog();
      const old = products.find((p) => String(p.id) === f.id);
      check(old || !f.id, "Product no longer available.");
      const name = str(f.name),
        slug =
          old?.slug ||
          (name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "item") +
            "-" +
            random().slice(0, 6);
      const sizes = [
        ...new Set(
          str(f.sizes)
            .split(",")
            .map((s) => str(s, 24)),
        ),
      ];
      check(!sizes.some((s) => s.includes("|")), "Sizes cannot include |.");
      const image = await upload(f.photo, old?.image);
      check(image, "Add a product photo.");
      const cover = await upload(f.cover, f.clear ? null : old?.cover);
      const gallery = [];
      for (let i = 0; i < 3; i++) {
        gallery.push(
          await upload(
            f["angle" + i],
            f["remove" + i] ? null : old?.gallery?.[i],
          ),
        );
      }
      const original = f.original ? number(f.original) : null;
      check(
        !original || original > number(f.price),
        "Original price must exceed the selling price.",
      );
      const data = JSON.stringify({
        original,
        gallery,
        materials: f.materials?.trim() || "",
        fit: f.fit?.trim() || "",
        name,
        slug,
        url: "/products/" + slug,
        image,
        cover,
        width: 1000,
        height: 1000,
        price: number(f.price),
        stock: number(f.stock),
        sizes,
        color: str(f.color),
        category: str(f.category),
        care: str(f.care, 1000),
        description: str(f.description, 2000),
        banner: f.banner?.trim() || name,
        featured: !!f.featured,
        position: number(f.position),
      });
      await d.transaction(async tx=>{
        let id=old?.id;
        if(old){
          const saved=await tx.prepare("UPDATE @items SET data=? WHERE id=?").run(data,id);
          check(saved.changes,"Product unavailable.");
        }else id=(await tx.prepare("INSERT INTO @items(data) VALUES(?) RETURNING id").get(data)).id;
        if(managers(role)&&f.cost!==undefined){
          await tx.prepare("INSERT INTO @unit_costs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET cost=excluded.cost").run(id,f.cost?number(f.cost,2000000000):null);
        }
      });
    } else check(false);
    await audit(
      d,
      email,
      action,
      String(f.id || f.name || "Store").slice(0, 120),
    );
    return ok();

}
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 const origins=(env("NK_ALLOWED_ORIGINS")||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(!origin||origin==="null"||!origins.includes(origin))return new Response(null,{status:403});
 const cors={"Access-Control-Allow-Origin":origin,"Vary":"Origin","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Cache-Control":"private,no-store"};
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 try{
  const res=await handle(req);
  for(const [k,v] of Object.entries(cors))res.headers.set(k,v);
  return res;
 }catch(e){
  const known=e.cause==="input"||e.cause==="auth";
  if(!known)console.error("Store request failed",e.code||e.name);
  return Response.json({error:known?e.message:"Could not process this request."},{status:e.cause==="auth"?401:known?400:503,headers:cors});
 }
});
