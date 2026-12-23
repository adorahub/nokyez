export const stages=["Approved","Assigned","Packed","Shipped","In transit","On the way","Out for delivery","Delivered","Completed","Cancelled","Awaiting approval","Declined"];
export const stage=o=>o.status==="Pending"?"Created":o.status;
export const managers=role=>["owner","admin"].includes(role);
export function totals(orders,costs,products) {
 const finished=orders.filter(o=>["Delivered","Completed"].includes(o.status)&&o.paymentStatus==="Paid");
 const sales=finished.reduce((s,o)=>s+o.total-o.fee,0);
 const units=finished.flatMap(o=>o.lines).reduce((s,l)=>s+Number(l.n),0);
 const missing=finished.filter(o=>costs[o.id]==null).length;
 const profit=missing?null:sales-finished.reduce((s,o)=>s+Number(costs[o.id]),0);
 return {sales,units,profit,missing,left:products.reduce((s,p)=>s+p.stock,0)};
}
