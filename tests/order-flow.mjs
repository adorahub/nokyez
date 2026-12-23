// Run with Node 24 from the repository root. All storage, sessions and mail are isolated.
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
const root=mkdtempSync(tmpdir()+"/nk-order-");
const env={STORE_DIR:root};
const source=["operations","permissions","db","admin-data","order-service","order-mail","api/shop/route"].map(name=>
 readFileSync("app/"+name+".js","utf8").replace(/^import .*?;$/gm,"").replace(/^export /gm,"")
).join("\n").replace("async function session(source)", "async function originalSession(source)");
const build=new Function("DatabaseSync","createHash","mkdirSync","session","process","fetch",`
 const cache=fn=>fn,products=[{id:0,name:"Test item"}],staffActions=[],audit=async()=>{};
 ${source}
 return {POST,db,catalog,tabData,deliverAlert};
`);
let role=null,identity="one",address,mail=[];
const requests=build(DatabaseSync,createHash,mkdirSync,async()=>({role,identity,email:address}),{env},async(url,init)=>{
 mail.push(JSON.parse(init.body));return Response.json({id:"mock"});
});
const {db,POST,catalog,tabData}=requests;
const send=async fields=>{
 const body=new FormData();
 for(const [k,v] of Object.entries(fields))body.set(k,v);
 return POST(new Request("https://store.test/api/shop",{method:"POST",headers:{origin:"https://store.test",host:"store.test"},body}));
};
const stock=async()=>(await catalog()).products[0].stock;
const d=await db();
try{
 d.prepare("INSERT INTO @unit_costs VALUES(?,?)").run(0,2000);
 const order={action:"submit-order",first:"Test",bag:JSON.stringify({"0|S":2}),attempt:crypto.randomUUID(),email:"guest@example.com",phone:"08011111111",delivery:"standard",street:"Test",billing:"Test",total:30000};
 assert.equal((await send({...order,total:1})).status,400);
 const first=await send(order);
 assert.equal(first.status,200,await first.clone().text());
 const {id}=await first.json();
 assert.equal((await (await send(order)).json()).id,id);
 assert.equal(await stock(),30);
 const lookup=async()=> (await send({action:"track-request",attempt:order.attempt})).json();
 assert.equal((await lookup()).status,"Awaiting approval");
 assert.equal((await lookup()).address,undefined);
 const approve={action:"status",id,status:"Approved"};
 assert.equal((await send(approve)).status,403);
 role="inventory";
 assert.equal((await send(approve)).status,403);
 assert.equal((await send({action:"inbox"})).status,400);
 role="orders";address="orders@example.com";
 const inbox=async()=>(await send({action:"inbox"})).json();
 assert.equal((await inbox()).unread,1);
 assert.equal((await inbox()).items[0].mail,"queued");
 await send({action:"read-order",single:id});
 assert.equal((await inbox()).unread,0);
 identity="two";assert.equal((await inbox()).unread,1);
 assert.equal((await send(approve)).status,200);
 assert.equal((await send(approve)).status,400);
 assert.equal((await lookup()).status,"Approved");
 assert.equal(await stock(),28);
 assert.equal(d.prepare("SELECT cost FROM @order_costs").get().cost,4000);
 const saved=JSON.parse(d.prepare("SELECT data FROM @orders").get().data);
 const cancel={...approve,version:saved.updated,vehicle:"Bike",status:"Cancelled"};
 assert.equal((await send(cancel)).status,200);
 assert.equal((await send(cancel)).status,400);
 assert.equal(await stock(),30);
 const second=(await (await send({...order,attempt:crypto.randomUUID()})).json()).id;
 assert.equal((await send({...approve,id:second,status:"Declined"})).status,200);
 assert.equal(await stock(),30);
 assert.equal((await send({...approve,id:second})).status,400);
 const third=(await (await send({...order,attempt:crypto.randomUUID()})).json()).id;
 d.prepare("UPDATE @items SET data=json_set(data,'$.stock',0)").run();
 assert.equal((await send({...approve,id:third})).status,400);
 assert.equal((await inbox()).items[0].status,"Awaiting approval");
 assert.equal((await tabData(d,{role:"owner",email:address},{})).info.summary.sales,0);
 role="owner";
 d.prepare("INSERT INTO @staff VALUES(?,?,?,?,?,?,?)").run("owner@example.com","owner","owner","salt","digest",0,0);
 env.RESEND_API_KEY="fake";env.RESEND_FROM="notifications@example.com";
 await send({action:"send-alerts"});await send({action:"send-alerts"});
 assert.equal(mail.length,3);assert.ok(mail.every(m=>m.to[0]==="owner@example.com"));
 assert.equal((await inbox()).items[0].mail,"sent");
 console.log("Order lifecycle, stock, access control, private tracking, inbox and mock mail checks passed.");
}finally{rmSync(root,{recursive:true,force:true})}
