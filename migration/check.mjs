// No database, network or credentials. Run from the root after --assemble-only.
import assert from "node:assert/strict";
import {readFileSync as read,existsSync,globSync} from "node:fs";
import {SourceTextModule,SyntheticModule,createContext} from "node:vm";
import {resolve,dirname} from "node:path";
import * as crypto from "node:crypto";
import {Buffer} from "node:buffer";
const text=path=>read(path,"utf8");
for(const page of ["","admin/","account/","search/","checkout/","item/"])
 assert(existsSync("static-site/app/"+page+"page.js"));
for(const path of globSync("static-site/app/**/*.js")){
 const code=text(path);
 assert(!/DATABASE_URL|ADMIN_PASSWORD|SERVICE_ROLE|SECRET_KEYS|\/api\//.test(code),path);
 for(const [,dep]of code.matchAll(/(?:from |import\(|import )["'](\.[^"']+)["']/g)){
  const base=resolve(dirname(path),dep);
  assert(existsSync(base)||existsSync(base+".js"),path+" missing "+dep);
 }
}
let handle;
const origin="https://test.invalid";
const env={NK_ALLOWED_ORIGINS:origin,SUPABASE_ANON_KEY:"guest",SUPABASE_SERVICE_ROLE_KEY:"mock"};
const context=createContext({Deno:{env:{get:k=>env[k]},serve:fn=>{handle=fn}},Response,Request,URL,console});
const modules=new Map();
const mock={
 "node:crypto":crypto,"node:buffer":{Buffer},
 "npm:postgres@3.4.7":{default:()=>({unsafe(){throw Error("Unexpected database call")}})},
 "npm:@supabase/supabase-js@2.49.8":{createClient:()=>({auth:{getUser:async()=>({error:"Invalid token"})}})}
};
function load(path){
 if(modules.has(path))return modules.get(path);
 const opts={identifier:path,context};
 const data=mock[path];
 const mod=data?new SyntheticModule(Object.keys(data),function(){
  for(const [k,v] of Object.entries(data))this.setExport(k,v);
 },opts):new SourceTextModule(text(path),opts);
 modules.set(path,mod);return mod;
}
const root=load(resolve("migration/edge/nokyez-store/index.ts"));
await root.link((name,parent)=>load(name.startsWith(".")?resolve(dirname(parent.identifier),name):name));
await root.evaluate();
async function send(action,token="guest",site=origin){
 const body=new FormData();body.set("action",action);
 return handle(new Request("https://api.invalid",{method:"POST",headers:{origin:site,authorization:"Bearer "+token},body}));
}
assert.equal((await send("admin","guest","https://untrusted.invalid")).status,403);
assert.equal((await send("admin","invalid")).status,401);
for(const a of ["admin","settings","product","delete","homepage","homepage-image","status"])
 assert.equal((await send(a)).status,403,a);
for(const a of ["change-password","create-staff","set-role","suspend","restore","remove-staff","reset-password","portrait"])
 assert.equal((await send(a)).status,400,a);
assert.deepEqual(await (await send("account")).json(),{orders:[]});
assert.match(text("migration/config.toml"),/verify_jwt = true/);
console.log("Static routes, client imports, client isolation, CORS and unauthenticated access checks passed.");
