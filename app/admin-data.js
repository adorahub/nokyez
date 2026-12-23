import {adminTabs} from "./permissions";
import {managers,totals,stage} from "./operations";

// One result row regardless of catalog size. Only the last five orders
// and low-stock product names are needed by the dashboard.
const summarySQL = `
WITH sales AS (
 SELECT o.id, o.data::jsonb AS v, c.cost
 FROM @orders o LEFT JOIN @order_costs c ON o.id=c.id
 WHERE o.data::jsonb->'demo'='false'::jsonb
), finished AS (
 SELECT * FROM sales WHERE v->>'status' IN ('Delivered','Completed') AND v->>'paymentStatus'='Paid'
), stock AS (
 SELECT id,data::jsonb->>'name' AS name,(data::jsonb->>'stock')::bigint AS stock FROM @items
)
SELECT json_build_object(
 'units',(SELECT coalesce(sum((line->>'n')::bigint),0) FROM finished CROSS JOIN LATERAL jsonb_array_elements(v->'lines') line),
 'sales',(SELECT coalesce(sum((v->>'total')::bigint-(v->>'fee')::bigint),0) FROM finished),
 'cost',(SELECT coalesce(sum(cost),0) FROM finished),
 'missing',(SELECT count(*) FROM finished WHERE cost IS NULL),
 'left',(SELECT coalesce(sum(stock),0) FROM stock),
 'low',(SELECT json_agg(t) FROM (SELECT * FROM stock WHERE stock<=5 ORDER BY stock,id) t),
 'counts',(SELECT json_object_agg(status,n) FROM (
   SELECT CASE WHEN v->>'status'='Pending' THEN 'Created' ELSE v->>'status' END AS status,count(*) AS n FROM sales GROUP BY 1
 ) t),
 'latest',(SELECT json_agg(t) FROM (
   SELECT id,v->>'date' AS date,v->>'status' AS status,v->'total' AS total FROM sales ORDER BY id DESC LIMIT 5
 ) t)
)::text AS summary`;

export async function tabData(d,actor,query){
  const {email,role,photo}=actor;
  const tabs=adminTabs(role);
  const requested=query.view==="Banners"?"Homepage editor":query.view;
  const tab=query.team==="1"?tabs.at(-1):tabs.includes(requested)?requested:tabs[0];
  const info={orderId:Number(query.order)||null,photos:photo?{[email]:photo}:{},customers:[],traffic:[],costs:{}};
  const result={initial:tab,email,role,info,products:[],settings:{},orders:[],members:[],events:[]};
  const rows=async(sql,...args)=>(await d.prepare(sql).all(...args)).map(r=>({...r}));
  const indexed=rs=>Object.fromEntries(rs.map(r=>[r.id,r.cost]));
  // Pre-flag orders came from simulated checkout too. Only include explicitly live orders.
  const orders=async()=> (await rows(d.pg
    ? "SELECT id,data FROM @orders WHERE data::jsonb->'demo'='false'::jsonb ORDER BY id DESC"
    : "SELECT id,data FROM @orders WHERE json_type(data,'$.demo')='false' ORDER BY id DESC"
  )).map(r=>({id:r.id,...JSON.parse(r.data)}));
  if(tab==="Dashboard"){
    if(d.pg){
      const s=JSON.parse((await d.prepare(summarySQL).get()).summary);
      info.summary={units:s.units,sales:s.sales,left:s.left,missing:s.missing,profit:s.missing?null:s.sales-s.cost};
      info.counts=s.counts||{};
      result.products=s.low||[];
      result.orders=s.latest||[];
    }else{
      const all=await orders();
      const items=(await rows("SELECT id,data FROM @items")).map(r=>({id:r.id,...JSON.parse(r.data)}));
      info.summary=totals(all,indexed(await rows("SELECT * FROM @order_costs")),items);
      info.counts={};
      for(const o of all)info.counts[stage(o)]=(info.counts[stage(o)]||0)+1;
      result.orders=all.slice(0,5).map(({id,status,date,total})=>({id,status,date,total}));
      result.products=items.filter(p=>p.stock<=5);
    }
  }else if(tab==="Visitors"){
    const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
    info.traffic=(await rows("SELECT day,count(*) AS people,sum(views) AS views FROM @traffic WHERE day>=? GROUP BY day ORDER BY day DESC",since)).map(r=>({...r,people:Number(r.people),views:Number(r.views)}));
  }else if(tab==="Customers"){
    [info.customers,result.orders]=await Promise.all([rows("SELECT name,email FROM @accounts ORDER BY name"),orders()]);
  }else if(tab==="Orders"||tab==="Delivery"){
    result.orders=await orders();
  }else if(tab==="Products"||tab==="Homepage editor"){
    const fields=tab==="Products"&&managers(role);
    const list=await rows(fields?"SELECT i.id,i.data,c.cost FROM @items i LEFT JOIN @unit_costs c ON i.id=c.id ORDER BY i.id":"SELECT id,data FROM @items ORDER BY id");
    result.products=list.map(r=>({id:r.id,...JSON.parse(r.data)}));
    if(fields)info.costs=indexed(list);
  }else if(tab==="Administrators"&&role==="owner"){
    [result.members,result.events]=await Promise.all([
      rows("SELECT m.email,m.role,m.disabled,m.must_change,p.src FROM @staff m LEFT JOIN @portraits p ON p.email=m.email WHERE m.role!='owner' ORDER BY m.email"),
      rows("SELECT actor,action,target,created FROM @staff_events ORDER BY created DESC LIMIT 50")
    ]);
    for(const m of result.members)if(m.src)info.photos[m.email]=m.src;
  }
  if(tab==="Homepage editor"||tab==="Homepage & fees")
    result.settings=JSON.parse((await d.prepare("SELECT data FROM @config WHERE id=1").get()).data);
  return result;
}
