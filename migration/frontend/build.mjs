// Assemble a static export from an explicit list. No API, database, server
// components, middleware, deployment credentials or Supabase admin code.
import {mkdir,writeFile,copyFile,cp,readdir,readFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
const app="static-site/app/";
await mkdir(app+"products/[slug]",{recursive:true});
await cp("public","static-site/public",{recursive:true});
for(const f of ["banner-editor","checkout","editor","feedback","front","home-config","operations","permissions","promos","runway","screens","store","team","vehicle","workspace","products/[slug]/detail"]){
 const local="migration/ui/"+f+".js";
 const s=await readFile(existsSync(local)?local:"app/"+f+".js","utf8");
 if(s.includes("/api/")||s.includes("process.env."))throw Error("Unexpected server dependency: "+f);
 await writeFile(app+f+".js",s);
}
for(const f of await readdir("app"))if(f.endsWith(".css"))await copyFile("app/"+f,app+f);
await copyFile("app/products/[slug]/detail.css",app+"products/[slug]/detail.css");
for(const f of ["client","shell","layout"])await copyFile("migration/frontend/"+f+".js",app+f+".js");
for(const name of ["","admin","search","checkout","account","item"]){
 await mkdir(app+name,{recursive:true});
 await writeFile(app+(name?name+"/":"")+"page.js",
  'import Shell from "'+(name?'../':'./')+'shell"; export const metadata='+JSON.stringify({title:(name||'Shop')+' | INNERNOKYES',robots:{index:!["admin","account","checkout"].includes(name)}})+';export default function Page(){return <Shell section="'+name+'"/>}');
}
await writeFile("static-site/next.config.mjs","export default {output:'export',images:{unoptimized:true}}");
if(!process.argv.includes("--assemble-only")) execFileSync(process.execPath,["node_modules/next/dist/bin/next","build","static-site","--webpack"],{stdio:"inherit"});
