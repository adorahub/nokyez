"use client";
import { toast } from "./feedback";
import { useContext, useState, useRef } from "react";
import { Context, money } from "./store";
import Link from "next/link";
function Field({ title, name = title.toLowerCase(), value, ...props }) {
  return (
    <label>
      {title}
      <input required name={name} defaultValue={value} {...props} />
    </label>
  );
}
const methods = ["Card", "Bank transfer", "USSD"];
const steps = ["Bag", "Delivery", "Payment", "Review"];
function Payment({ method, choose, total }) {
  return (
    <>
      <h3>Payment method</h3>
      <div className="paymethods">
        {methods.map((name, i) => (
          <label key={name}>
            <input
              type="radio"
              name="payment"
              checked={method === name}
              onChange={() => choose(name)}
              value={name}
            />
            <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  [
                    "M2 5H22V19H2ZM2 9H22M5 15H10",
                    "M2 9L12 3L22 9ZM5 11V18M12 11V18M19 11V18M2 21H22",
                    "M6 2H18V22H6ZM10 18H14",
                  ][i]
                }
              />
            </svg>
            {name}
          </label>
        ))}
      </div>
      <div className="paybox" key={method}>
        <small>Demo only · {method}</small>
        {method === "Card" ? (
          <>
            <div className="plastic">
              <div className="line">
                <strong>INNERNOKYES</strong>
                <small>Test card</small>
              </div>
              <div className="chip" />
              <div className="digits">••••　••••　••••　4242</div>
              <div className="line">
                <span>DEMO CUSTOMER</span>
                <span>12 / 30</span>
              </div>
            </div>
            <p>
              This sample card previews the payment flow. No card details are
              collected.
            </p>
          </>
        ) : method === "Bank transfer" ? (
          <>
            <h3>Transfer preview</h3>
            <div className="line">
              Bank <strong>Demo Bank</strong>
            </div>
            <div className="line">
              Account <strong>TEST ONLY</strong>
            </div>
            <div className="line">
              Amount <strong>{money(total)}</strong>
            </div>
            <p>
              In live checkout, the bank will provide a temporary account. Do
              not send money.
            </p>
          </>
        ) : (
          <>
            <h3>Pay by phone</h3>
            <label>
              Choose a sample bank
              <select name="sampleBank">
                <option>Demo Bank</option>
                <option>Sample Bank</option>
              </select>
            </label>
            <p>
              The bank’s dial code would appear here. No call or bank approval
              is required for this demo.
            </p>
          </>
        )}
      </div>
    </>
  );
}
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
        <div className="line itemline" key={key}>
          <img width="58" src={p.image} alt="" />
          <span>
            {p.name}
            <br />
            <span>
              {size} · Qty {n}
            </span>
          </span>
          <b>{money(n * p.price)}</b>
        </div>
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
    [same, tie] = useState(true),
    [payment, pay] = useState(methods[0]);
  const [step, set] = useState(1),
    [info, save] = useState({}),
    [receipt, finish] = useState(null);
  const [status, show] = useState(""),
    [error, warn] = useState(""),
    [outcome, simulate] = useState("Success");
  const popup = useRef(null),
    heading = useRef(null),
    attempt = useRef("");
  const fee = settings[method],
    total = subtotal + fee;
  function go(i) {
    set(i);
    requestAnimationFrame(() => heading.current?.focus());
  }
  function review(e) {
    e.preventDefault();
    if (step === 1) save(Object.fromEntries(new FormData(e.currentTarget)));
    if (step < 3) return go(step + 1);
    show("confirm");
    warn("");
    popup.current.showModal();
  }
  async function complete() {
    if (status === "processing") return;
    show("processing");
    await new Promise((resolve) => setTimeout(resolve, 850));
    if (outcome !== "Success") {
      show(outcome);
      toast("Demo payment: " + outcome, true);
      return;
    }
    const data = new FormData();
    if (!attempt.current) attempt.current = crypto.randomUUID();
    for (const [k, v] of Object.entries({
      ...info,
      action: "order",
      payment,
      delivery: method,
      total,
      bag: JSON.stringify(bag),
      attempt: attempt.current,
    }))
      data.set(k, v);
    try {
      const res = await fetch("/api/shop", { method: "POST", body: data });
      const result = await res.json();
      if (!res.ok) {
        warn(result.error);
        toast(result.error, true);
        show("error");
        return;
      }
      popup.current.close();
      toast("Demo order confirmed");
      finish({
        id: result.id,
        subtotal,
        fee,
        lines,
        date: new Date().toLocaleDateString("en-NG"),
      });
      clear();
      window.scrollTo(0, 0);
    } catch {
      toast("Could not confirm the order", true);
      warn("Could not confirm the order. Check your connection and retry.");
      show("error");
    }
  }
  if (receipt)
    return (
      <main className="shell receipt">
        <small>INNERNOKYES　 /　 DEMO RECEIPT</small>
        <h1>Order confirmed</h1>
        <div className="line">
          <strong>Demo order #{receipt.id}</strong>
          {receipt.date}
        </div>
        <p>
          Simulated {payment.toLowerCase()} payment. No money was taken and no
          delivery is scheduled.
        </p>
        <Summary {...receipt} />
        <hr />
        <p>
          {info.email} · {info.phone}
          <br />
          {info.street}
        </p>
        <div className="options">
          <button onClick={() => window.print()}>Print / Save PDF</button>
          <Link href="/search">Continue shopping →</Link>
        </div>
      </main>
    );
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
            disabled={i > step}
            aria-current={i === step ? "step" : undefined}
            onClick={() => (i ? go(i) : open("Shopping bag"))}
          >
            <span>{i < step ? "✓" : i + 1}</span>
            {label}
          </button>
        ))}
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {["", "Checkout", "Payment", "Review order"][step]}
      </h1>
      <p className="notice">
        Demo checkout · Use sample information only. No real payment or
        delivery.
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
          <fieldset disabled={step !== 2} hidden={step !== 2}>
            <Payment method={payment} choose={pay} total={total} />
          </fieldset>
          {step === 3 && (
            <>
              <div className="review">
                <div className="line">
                  <h3>Delivery</h3>
                  <button type="button" onClick={() => go(1)}>
                    Edit
                  </button>
                </div>
                <p>
                  {info.email} · {info.phone}
                </p>
                <p>{info.street}, Nigeria</p>
                <p>{method === "express" ? "Express" : "Standard"} delivery</p>
                <h3>Billing address</h3>
                <p>{info.billing}</p>
              </div>
              <div className="review">
                <div className="line">
                  <h3>Payment</h3>
                  <button type="button" onClick={() => go(2)}>
                    Change
                  </button>
                </div>
                <p>
                  {payment === "Card" ? "Test card ending in 4242" : payment} ·{" "}
                  {money(total)}
                </p>
              </div>
            </>
          )}
        </section>
        <aside className="summary">
          <Summary
            {...{ lines, subtotal, fee }}
            edit={() => open("Shopping bag")}
          />
          <button className="cta">
            {step === 1
              ? "Continue to payment"
              : step === 2
                ? "Review order"
                : "Pay " + money(total) + " · Demo"}
          </button>
          {step > 1 && (
            <button type="button" onClick={() => go(step - 1)}>
              ← Back to {steps[step - 1]}
            </button>
          )}
        </aside>
      </form>
      <dialog
        className="gateway"
        ref={popup}
        aria-label="Demo payment"
        onCancel={(e) => {
          if (status === "processing") e.preventDefault();
        }}
      >
        <small>INNERNOKYES　 /　 TEST MODE</small>
        <h2>{money(total)}</h2>
        <p>{payment === "Card" ? "Demo card •••• 4242" : payment}</p>
        <div aria-live="polite">
          {status === "confirm" ? (
            <>
              <p>
                Successful tests save a demo order and reduce store stock. No
                real funds move.
              </p>
              <label>
                Simulate result
                <select
                  value={outcome}
                  onChange={(e) => simulate(e.target.value)}
                >
                  <option>Success</option>
                  <option>Declined</option>
                  <option>Pending</option>
                </select>
              </label>
              <button className="cta" onClick={complete}>
                Confirm demo payment
              </button>
            </>
          ) : status === "processing" ? (
            <p>
              <span className="spinner" /> Processing demo payment…
            </p>
          ) : (
            <>
              <h3>
                {status === "Pending"
                  ? "Awaiting confirmation"
                  : status === "Declined"
                    ? "Payment declined"
                    : "Order not confirmed"}
              </h3>
              <p>
                {status === "error"
                  ? error
                  : "Your bag is saved. No charge has been made."}
              </p>
              <button
                className="cta"
                onClick={() => {
                  simulate("Success");
                  show("confirm");
                }}
              >
                {status === "Pending" ? "Check demo status" : "Try again"}
              </button>
              <button
                onClick={() => {
                  popup.current.close();
                  go(2);
                }}
              >
                Change payment method
              </button>
            </>
          )}
        </div>
        {status !== "processing" && (
          <button onClick={() => popup.current.close()}>Cancel</button>
        )}
      </dialog>
    </main>
  );
}
