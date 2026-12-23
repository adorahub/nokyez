"use client";
import { toast } from "./feedback";
import { useContext, useState, useRef, useEffect } from "react";
import { BagItem, Context, money } from "./store";
import Link from "next/link";
function Field({ title, name = title.toLowerCase(), value, ...props }) {
  return (
    <label>
      {title}
      <input required name={name} defaultValue={value} {...props} />
    </label>
  );
}
const steps=["Bag","Delivery","Review"];
function Summary({ lines, subtotal, fee, edit }) {
  return (
    <>
      <div className="line">
        <h3>Order summary</h3>
        {edit && (
          <button type="button" onClick={edit}>
            Edit bag
          </button>
        )}
      </div>
      {lines.map(({ key, p, size, n }) => (
        <BagItem key={key} p={p} size={size} n={n} />
      ))}
      <hr />
      <div className="line">
        Subtotal <span>{money(subtotal)}</span>
      </div>
      <div className="line">
        Delivery <span>{fee ? money(fee) : "Free"}</span>
      </div>
      <hr />
      <h3 className="line">
        Total <span>NGN　{money(subtotal + fee)}</span>
      </h3>
    </>
  );
}
export function Checkout({ email }) {
  const { lines, bag, settings, subtotal, clear, open } = useContext(Context);
  const [method, choose] = useState("standard"),
    [same,tie]=useState(true);
  const [step,set]=useState(1),[info,save]=useState({}),[receipt,finish]=useState(null);
  const [busy,setBusy]=useState(false),[error,warn]=useState(""),[tracking,track]=useState("");
  const heading=useRef(null),attempt=useRef(""),sending=useRef(false);
  const fee=settings[method],total=subtotal+fee;
  function go(i){set(i);warn("");requestAnimationFrame(()=>heading.current?.focus())}
  async function lookup(key){
    const data=new FormData();
    data.set("action","track-request");data.set("attempt",key);
    setBusy(true);warn("");
    try{
      const res=await fetch("/api/shop",{method:"POST",body:data,signal:AbortSignal.timeout(15000)});
      const out=await res.json();
      if(!res.ok)throw Error();
      finish(out);
    }catch{warn("Unable to load this request. Check your private link and retry.")}
    finally{setBusy(false)}
  }
  useEffect(()=>{
    const key=new URLSearchParams(location.hash.slice(1)).get("request");
    if(key){track(key);lookup(key)}
  },[]);
  async function review(e){
    e.preventDefault();
    if(step===1){
      save({...Object.fromEntries(new FormData(e.currentTarget)),bag:JSON.stringify(bag),total});
      go(2);return;
    }
    if(sending.current)return;
    if(info.bag!==JSON.stringify(bag)||info.total!==total){go(1);warn("Your bag changed. Review your details again.");return}
    sending.current=true;setBusy(true);warn("");
    const data=new FormData();
    if(!attempt.current)attempt.current=crypto.randomUUID();
    for(const [k,v] of Object.entries({...info,delivery:method,action:"submit-order",attempt:attempt.current}))data.set(k,v);
    try{
      const res=await fetch("/api/shop",{method:"POST",body:data,signal:AbortSignal.timeout(20000)});
      const out=await res.json();
      if(!res.ok){warn(out.error||"Check your details and try again.");return}
      const key=attempt.current;
      history.replaceState(null,"","#request="+key);
      track(key);finish({id:out.id,status:"Awaiting approval",total});
      clear();window.scrollTo(0,0);
    }catch{warn("We couldn’t confirm submission. Retry here without reloading to avoid duplicate orders.")}
    finally{sending.current=false;setBusy(false)}
  }
  if(tracking)return <main className="shell receipt">
    <small>INNERNOKYES / Order request</small>
    {receipt&&<>
      <h1>Order #NK{String(receipt.id).padStart(5,"0")}</h1>
      <h2 aria-live="polite">{receipt.status}</h2>
      <p>{money(receipt.total)} including delivery · No online payment collected.</p>
      {receipt.status==="Awaiting approval"&&<p>We received your request. The store will check availability before confirming.</p>}
      {receipt.status==="Approved"&&<p>Your items are reserved. The store can now arrange payment and delivery with you.</p>}
      <p>Keep this link private. Anyone with it can see your order number, total and status.</p>
      <input aria-label="Private status link" readOnly value={location.href} onFocus={e=>e.target.select()}/>
      <button className="cta" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);toast("Status link copied")}catch{warn("Select the status link above and copy it.")}}}>Copy private link</button>
    </>}
    {error&&<p role="alert">{error}</p>}
    <p><button disabled={busy} onClick={()=>lookup(tracking)}>{busy?"Checking…":"Refresh status"}</button></p>
    <p><a href="/search">Continue shopping →</a></p>
  </main>;
  if (!lines.length)
    return (
      <main className="shell receipt">
        <img width="190" src="/empty-bag.jpg" alt="" />
        <h1>Your bag is empty</h1>
        <Link href="/search" className="cta">
          Continue shopping
        </Link>
      </main>
    );
  return (
    <main className="shell checkout">
      <div className="progress">
        {steps.map((label, i) => (
          <button
            type="button"
            key={label}
            disabled={busy||i > step}
            aria-current={i === step ? "step" : undefined}
            onClick={() => (i ? go(i) : open("Shopping bag"))}
          >
            <span>{i < step ? "✓" : i + 1}</span>
            {label}
          </button>
        ))}
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {["", "Checkout", "Review request"][step]}
      </h1>
      <p className="notice">
        Submit your order for store approval. You will not be charged online. Your items are reserved only after approval.
      </p>
      <form className="split" onSubmit={review}>
        <section>
          <fieldset disabled={step !== 1} hidden={step !== 1}>
            <h3>{email ? "Delivery details" : "Guest checkout"}</h3>
            {!email && (
              <p>No account needed. Enter your delivery details below.</p>
            )}
            <div className="pair">
              <Field
                title="Email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email || ""}
              />
              <Field
                title="Phone"
                type="tel"
                autoComplete="tel"
                maxLength={32}
                minLength={7}
                placeholder="0801 234 5678"
              />
            </div>
            <Field title="Recipient name" name="first" autoComplete="name" maxLength={120} />
            <Field
              title="Delivery address in Nigeria"
              name="street"
              autoComplete="street-address"
              maxLength={300}
              placeholder="House number, street, city and state"
            />
            <label>
              <input
                type="checkbox"
                checked={same}
                onChange={() => tie(!same)}
              />
              Billing address same as delivery
            </label>
            {same ? (
              <input type="hidden" name="billing" value="Same as shipping" />
            ) : (
              <Field title="Billing address" name="billing" />
            )}
            <h3>Delivery method</h3>
            <div className="pair">
              {["standard", "express"].map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name="delivery"
                    checked={method === v}
                    value={v}
                    onChange={() => choose(v)}
                  />
                  {v} · {money(settings[v])}
                </label>
              ))}
            </div>
          </fieldset>
          {step===2&&<div className="review">
            <h3>Delivery to {info.first}</h3>
            <p>{info.email} · {info.phone}</p><p>{info.street}, Nigeria</p>
            <p>{method==="express"?"Express":"Standard"} delivery</p>
            <p>Billing · {info.billing}</p>
            <button type="button" disabled={busy} onClick={()=>go(1)}>Edit details</button>
            <p>The store can contact you by phone or email to confirm this request. No payment details are needed.</p>
          </div>}
        </section>
        <aside className="summary">
          <Summary {...{lines,subtotal,fee}} edit={!busy&&step===1?()=>open("Shopping bag"):null}/>
          {error&&<p role="alert">{error}</p>}
          <button className="cta" disabled={busy}>{busy?"Submitting…":step===1?"Review order":"Submit order request"}</button>
        </aside>
      </form>
    </main>
  );
}
