import {stages} from "./operations";
import {createHash} from "node:crypto";
const requestHash=value=>createHash("sha256").update(value).digest("hex");
function ensure(valid,message="Check your order details.") {
  if(!valid)throw new Error(message,{cause:"input"});
}
export function requestKey(attempt){
  ensure(typeof attempt==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(attempt));
  return requestHash(attempt);
}
export async function submitOrder(d,f,account,catalog,source){
  const key=requestKey(f.attempt);
  const existing=()=>d.prepare("SELECT order_id FROM @order_inbox WHERE request_key=?").get(key);
  const previous=await existing();
  if(previous)return {id:previous.order_id};
  const {products,settings}=await catalog(true);
  const bag=JSON.parse(f.bag);
  ensure(bag&&typeof bag==="object"&&!Array.isArray(bag)&&Object.keys(bag).length>0&&Object.keys(bag).length<=100);
  const used=new Map();
  const lines=Object.entries(bag).map(([key,n])=>{
    const [id,size]=key.split("|");
    const item=products.find(p=>String(p.id)===id);
    ensure(item&&key===id+"|"+size&&item.sizes.includes(size)&&Number.isInteger(n)&&n>0&&n<=99,"Check the sizes and quantities in your bag.");
    const qty=(used.get(id)||0)+n;
    ensure(qty<=item.stock,"Insufficient stock. Please update your bag.");
    used.set(id,qty);
    return {productId:item.id,name:item.name,size,price:item.price,n};
  });
  const address={};
  for(const field of ["email","phone","street","first","delivery","billing"]){
    ensure(typeof f[field]==="string"&&f[field].trim()&&f[field].length<=300);
    address[field]=f[field].trim();
  }
  address.email=address.email.toLowerCase();
  ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)&&address.email.length<=254,"Enter a valid email address.");
  ensure(/^\+?[0-9 ()-]+$/.test(address.phone)&&/^\d{7,15}$/.test(address.phone.replace(/\D/g,"")),"Enter a valid phone number.");
  ensure(["standard","express"].includes(address.delivery));
  const fee=settings[address.delivery];
  const total=lines.reduce((n,l)=>n+l.price*l.n,fee);
  ensure(Number.isSafeInteger(total)&&total===Number(f.total),"Prices have changed. Refresh and review the total.");
  const now=Date.now();
  const order={demo:false,address,lines,total,fee,date:new Date(now).toISOString(),status:"Awaiting approval",paymentStatus:"Unpaid"};
  try{
    return await d.transaction(async tx=>{
      for(const [scope,value,max] of [["contact",address.email,6],["source",source,40]]){
        if(!value)continue;
        const rateKey="request:"+scope+":"+requestHash(value);
        const tries=await tx.prepare("INSERT INTO @attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN attempts.expires<? THEN 1 ELSE attempts.n+1 END,expires=CASE WHEN attempts.expires<? THEN excluded.expires ELSE attempts.expires END RETURNING n").get(rateKey,now+600000,now,now);
        ensure(tries.n<=max,"Too many requests. Please wait ten minutes.");
      }
      const {id}=await tx.prepare("INSERT INTO @orders(email,data) VALUES(?,?) RETURNING id").get(account,JSON.stringify(order));
      await tx.prepare("INSERT INTO @order_inbox(order_id,request_key,created) VALUES(?,?,?)").run(id,key,now);
      return {id,created:true};
    });
  }catch(error){
    const duplicate=await existing();
    if(duplicate)return {id:duplicate.order_id};
    throw error;
  }
}

async function inventory(tx,order,id,restore){
  const sign=restore?1:-1;
  let cost=0,known=true;
  const sorted=[...order.lines].sort((a,b)=>a.productId-b.productId);
  for(const line of sorted){
    const row=await tx.prepare("SELECT data FROM @items WHERE id=?"+(tx.pg?" FOR UPDATE":"")).get(line.productId);
    ensure(row,"Product unavailable. Check the inventory first.");
    const p=JSON.parse(row.data);
    if(!restore)ensure(p.stock>=line.n&&p.sizes.includes(line.size)&&p.price===line.price,"Price, size or stock has changed. Review this request with the customer.");
    p.stock+=sign*line.n;
    await tx.prepare("UPDATE @items SET data=? WHERE id=?").run(JSON.stringify(p),line.productId);
    if(!restore){
      const unit=await tx.prepare("SELECT cost FROM @unit_costs WHERE id=?").get(line.productId);
      if(unit?.cost==null)known=false;
      else cost+=Number(unit.cost)*line.n;
    }
  }
  if(!restore&&known)await tx.prepare("INSERT INTO @order_costs VALUES(?,?)").run(id,cost);
}

export async function changeOrder(d,id,status,version,shipment,actor){
  await d.transaction(async tx=>{
    const row=await tx.prepare("SELECT data FROM @orders WHERE id=?"+(tx.pg?" FOR UPDATE":"")).get(id);
    ensure(row,"Order unavailable.");
    const order=JSON.parse(row.data);
    ensure(order.demo===false&&version===(order.updated||""),"Order changed. Refresh before editing.");
    const pending=order.status==="Awaiting approval";
    const terminal=["Completed","Declined","Cancelled"];
    if(pending){
      ensure(["Approved","Declined"].includes(status),"Approve or decline this request first.");
      if(status==="Approved")await inventory(tx,order,id,false);
    }else{
      ensure(!terminal.includes(order.status)&&!["Awaiting approval","Declined","Created"].includes(status));
      ensure(stages.indexOf(status)>=stages.indexOf(order.status),"Order progress cannot go backwards.");
      if(status==="Cancelled"){
        ensure(["Approved","Assigned","Packed"].includes(order.status),"Only unshipped orders can be cancelled.");
        await inventory(tx,order,id,true);
      }
      if(shipment)order.shipment=shipment;
    }
    order.status=status;
    order.updated=new Date().toISOString();
    await tx.prepare("UPDATE @orders SET data=? WHERE id=?").run(JSON.stringify(order),id);
    await tx.prepare("INSERT INTO @staff_events(actor,action,target,created) VALUES(?,?,?,?)").run(actor,"Order "+status,String(id),Date.now());
  });
}
