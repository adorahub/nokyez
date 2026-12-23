export const readyForMail=()=>Boolean(process.env.RESEND_API_KEY&&process.env.RESEND_FROM);
export async function deliverAlert(d,id){
  if(!readyForMail())return;
  const now=Date.now();
  const entry=await d.prepare("UPDATE @order_inbox SET email_state='sending', attempts=attempts+1,retry_after=? WHERE order_id=? AND email_state!='sent' AND retry_after<=? RETURNING order_id").get(now+60000,id,now);
  if(!entry)return;
  let sent=false;
  try{
    const owner=await d.prepare("SELECT email FROM @staff WHERE role='owner' AND disabled=0").get();
    if(!owner)throw Error();
    const label="#NK"+String(id).padStart(5,"0");
    const res=await fetch("https://api.resend.com/emails",{
      method:"POST",signal:AbortSignal.timeout(7000),
      headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"nokyez-order-"+id},
      body:JSON.stringify({from:process.env.RESEND_FROM,to:[owner.email],
        subject:"INNERNOKYES · New order request "+label,
        text:"Order "+label+" was submitted for review. No online payment was collected. Sign in to view the current status and customer details.\n\nhttps://nokyez.vercel.app/admin?view=Orders&order="+id})
    });
    sent=res.ok&&!!(await res.json()).id;
  }catch{sent=false}
  await d.prepare("UPDATE @order_inbox SET email_state=?,retry_after=? WHERE order_id=?").run(sent?"sent":"failed",sent?0:Date.now()+300000,id);
}
