"use client";
import { useContext, useState } from "react";
import { Context, Cards, money } from "./store";
import Link from "next/link";
async function send(e, action, done) {
  e.preventDefault();
  const form = e.currentTarget,
    data = new FormData(form);
  if (form.dataset.busy) return;
  form.dataset.busy = "1";
  data.set("action", action);
  try {
    const res = await fetch("/api/shop", { method: "POST", body: data });
    const out = await res.json();
    if (!res.ok) alert(out.error);
    else done(out);
  } catch {
    alert("Request failed. Check your connection.");
  } finally {
    delete form.dataset.busy;
  }
}
function Field({ title, name = title.toLowerCase(), value, ...props }) {
  return (
    <label>
      {title}
      <input required name={name} defaultValue={value} {...props} />
    </label>
  );
}
export function Search({ initial }) {
  const { products } = useContext(Context);
  const max = Math.max(1, ...products.map((p) => p.price));
  const [q, set] = useState(initial),
    [filters, filter] = useState({}),
    [sort, sortBy] = useState("Featured"),
    [list, view] = useState(false),
    [limit, show] = useState(12),
    [low, min] = useState(0),
    [high, cap] = useState(max);
  const options = ["category", "color", "sizes"];
  const values = (k) => [...new Set(products.flatMap((p) => p[k]))];
  const results = products.filter(
    (p) =>
      p.price >= low &&
      p.price <= high &&
      q
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((w) =>
          [p.name, p.color, p.category, p.description]
            .join(" ")
            .toLowerCase()
            .includes(w),
        ) &&
      options.every(
        (k) =>
          !filters[k]?.length ||
          filters[k].some((v) => [p[k]].flat().includes(v)),
      ),
  );
  results.sort(
    (a, b) =>
      ({
        "A–Z": a.name.localeCompare(b.name),
        "Z–A": b.name.localeCompare(a.name),
        "Newest first": b.id - a.id,
        "Oldest first": a.id - b.id,
        "Cheapest first": a.price - b.price,
        "Expensive first": b.price - a.price,
      })[sort] || 0,
  );
  function reset() {
    filter({});
    min(0);
    cap(max);
    set("");
  }
  return (
    <main className="shell">
      <small>Shop / Search</small>
      <h1>Search the collection</h1>
      <input
        type="search"
        autoFocus
        placeholder="Search products, colours or categories"
        aria-label="Search products"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="options">
        {["All", ...values("category")].map((v) => (
          <button
            key={v}
            aria-pressed={v === (filters.category?.[0] || "All")}
            onClick={() =>
              filter({ ...filters, category: v === "All" ? [] : [v] })
            }
          >
            {v}
          </button>
        ))}
      </div>
      <div className="split browse">
        <aside>
          <div className="line">
            <b>Filters</b>
            <button onClick={reset}>Clear all</button>
          </div>
          <details open>
            <summary>Price</summary>
            {money(low)} – {money(high)}
            <input
              aria-label="Minimum"
              type="range"
              max={max}
              value={low}
              onChange={(e) => min(Math.min(high, +e.target.value))}
            />
            <input
              aria-label="Maximum"
              type="range"
              max={max}
              value={high}
              onChange={(e) => cap(Math.max(low, +e.target.value))}
            />
          </details>
          {options.map((k) => (
            <details key={k} open>
              <summary>{k}</summary>
              {values(k).map((v) => {
                const a = filters[k] || [];
                return (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={a.includes(v)}
                      onChange={() =>
                        filter({
                          ...filters,
                          [k]: a.includes(v)
                            ? a.filter((x) => x !== v)
                            : [...a, v],
                        })
                      }
                    />
                    {v}
                  </label>
                );
              })}
            </details>
          ))}
        </aside>
        <div>
          <div className="line">
            <select aria-label="Sort" onChange={(e) => sortBy(e.target.value)}>
              {[
                "Featured",
                "A–Z",
                "Z–A",
                "Newest first",
                "Oldest first",
                "Cheapest first",
                "Expensive first",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Results per group"
              value={limit}
              onChange={(e) => show(+e.target.value)}
            >
              {[12, 24, 48, Infinity].map((v) => (
                <option key={v} value={v}>
                  {v === Infinity ? "All" : v}
                </option>
              ))}
            </select>
            <button onClick={() => view(!list)}>
              {list ? "▦ Grid" : "☷ List"}
            </button>
          </div>
          <p>
            {results.length} results {q && "for “" + q + "”"}
          </p>
          <div className={list ? "rows" : "tiles"}>
            <Cards items={results.slice(0, limit)} />
          </div>
          {!results.length && (
            <center>
              <img width="150" src="/empty-bag.jpg" alt="" />
              <p>No matching products</p>
              <button onClick={reset}>Clear filters</button>
            </center>
          )}
          {results.length > limit && (
            <button onClick={() => show(Infinity)}>Show all</button>
          )}
        </div>
      </div>
    </main>
  );
}
export function Checkout({ email }) {
  const { lines, bag, settings, subtotal, clear, open } = useContext(Context);
  const [method, choose] = useState("standard"),
    [same, tie] = useState(true),
    [receipt, finish] = useState(null);
  const total = subtotal + settings[method];
  if (receipt || !lines.length)
    return (
      <main className="shell">
        <h1>{receipt ? "Demo order #" + receipt.id : "Your bag is empty"}</h1>
        {receipt && (
          <p>
            {money(receipt.total)} · No payment taken or shipment scheduled.
          </p>
        )}
        <Link className="cta" href="/">
          Continue shopping
        </Link>
      </main>
    );
  return (
    <main className="shell">
      <small>Bag　 /　Delivery　 /　 Payment　 /　 Review</small>
      <h1>Checkout</h1>
      <p>Demo only. Use sample details. No payment will be taken.</p>
      <form
        className="split"
        onSubmit={(e) =>
          send(e, "order", (r) => {
            finish({ ...r, total });
            clear();
          })
        }
      >
        <input type="hidden" name="bag" value={JSON.stringify(bag)} />
        <input type="hidden" name="total" value={total} />
        <section>
          <h3>Shipping information</h3>
          <Field title="Country" value="Nigeria" readOnly />
          <div className="pair">
            <Field title="First name" name="first" />
            <Field title="Last name" name="last" />
            <Field title="Email" type="email" value={email} />
            <Field title="Phone" type="tel" />
          </div>
          <Field title="Street address" name="street" />
          <div className="pair">
            <Field title="City" />
            <Field title="State" />
          </div>
          <Field title="Postal code" name="postal" />
          <label>
            <input type="checkbox" checked={same} onChange={() => tie(!same)} />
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
          <h3>Payment preview</h3>
          <div className="pair">
            {["Card", "Bank transfer"].map((v, i) => (
              <label key={v}>
                <input
                  type="radio"
                  name="payment"
                  value={v}
                  defaultChecked={!i}
                />
                {v}
              </label>
            ))}
          </div>
        </section>
        <aside className="summary">
          <div className="line">
            <h3>Order summary</h3>
            <button type="button" onClick={() => open("Shopping bag")}>
              Edit bag
            </button>
          </div>
          {lines.map(({ key, p, size, n }) => (
            <div className="line" key={key}>
              <img width="58" src={p.image} alt="" />
              <span>
                {p.name}
                <br />
                {size} × {n}
              </span>
              <b>{money(n * p.price)}</b>
            </div>
          ))}
          <hr />
          <div className="line">
            Subtotal <span>{money(subtotal)}</span>
          </div>
          <div className="line">
            Delivery <span>{money(settings[method])}</span>
          </div>
          <hr />
          <h3 className="line">
            Total <span>{money(total)}</span>
          </h3>
          <button className="cta">Place demo order · {money(total)}</button>
        </aside>
      </form>
    </main>
  );
}
function Orders({ orders, admin }) {
  return (
    <>
      <h3>Demo orders ({orders.length})</h3>
      {orders.map(({ id, status, lines, address: a, total, date }) => (
        <details key={id}>
          <summary>
            #{id}　{status}　{money(total)}
          </summary>
          <p>
            {date.slice(0, 10)} · {a.delivery} · {a.payment}
          </p>
          {lines.map((l, i) => (
            <p key={i}>
              {l.name} / {l.size} × {l.n} · {money(l.price * l.n)}
            </p>
          ))}
          <p>
            {a.first} {a.last} · {a.phone} · {a.email}
          </p>
          <p>
            {a.street}, {a.city}, {a.state}, {a.postal}
          </p>
          <p>Billing · {a.billing}</p>
          {admin && (
            <form onSubmit={(e) => send(e, "status", reload)}>
              <input type="hidden" name="id" value={id} />
              <select
                aria-label="Order status"
                name="status"
                defaultValue={status}
              >
                {["Pending", "Packed", "Shipped", "Delivered", "Cancelled"].map(
                  (v) => (
                    <option key={v}>{v}</option>
                  ),
                )}
              </select>
              <button>Update status</button>
            </form>
          )}
        </details>
      ))}
    </>
  );
}
const reload = () => location.reload();
function Logout() {
  return (
    <form
      onSubmit={(e) => send(e, "logout", () => location.assign("/account"))}
    >
      <button>Sign out</button>
    </form>
  );
}
export function Account({ email, admin, restricted, orders }) {
  const [join, switchMode] = useState(false);
  if (email)
    return (
      <main className="shell">
        <small>My account</small>
        <h1>{email}</h1>
        {admin ? (
          <Link className="cta" href="/admin">
            Manage store
          </Link>
        ) : restricted ? (
          <p>Sign out and use the administrator account to continue.</p>
        ) : (
          <Orders orders={orders} />
        )}
        <Logout />
      </main>
    );
  return (
    <main className={"shell auth " + (join ? "join" : "")}>
      <div className="poster">
        <small>INNERNOKYES　 /　 MEMBERS</small>
      </div>
      <form
        key={String(join)}
        onSubmit={(e) =>
          send(e, join ? "register" : "login", (r) =>
            location.assign(r.admin ? "/admin" : "/account"),
          )
        }
      >
        <small>{restricted ? "Store management" : "My account"}</small>
        <h1>{join ? "Join us" : "Welcome back"}</h1>
        {join && <Field title="Full name" name="name" autoComplete="name" />}
        <Field
          title={restricted ? "Admin username" : "Email"}
          name="email"
          type={restricted ? "text" : "email"}
          autoComplete="username"
        />
        <Field
          title="Password"
          type="password"
          minLength={10}
          placeholder="At least 10 characters"
          autoComplete={join ? "new-password" : "current-password"}
        />
        <button className="cta">{join ? "Create account" : "Sign in"}</button>
        {!restricted && (
          <button type="button" onClick={() => switchMode(!join)}>
            {join ? "Already a member? Sign in" : "New here? Sign up"}
          </button>
        )}
        {!restricted && <Link href="/admin">Admin sign in →</Link>}
      </form>
    </main>
  );
}
export function Admin({ products, settings, orders }) {
  const [tab, select] = useState("Products"),
    [edit, set] = useState(null);
  const p = edit || {};
  return (
    <main className="shell">
      <div className="line">
        <small>INNERNOKYES / Admin</small>
        <Logout />
      </div>
      <h1>Store management</h1>
      <div className="options">
        {["Products", "Homepage & fees", "Orders"].map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              select(t);
              set(null);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Orders" ? (
        <Orders orders={orders} admin />
      ) : tab === "Homepage & fees" ? (
        <form onSubmit={(e) => send(e, "settings", reload)}>
          <Field
            title="Announcement"
            value={settings.announcement}
            maxLength={60}
          />
          <Field title="Headline" value={settings.headline} />
          <label>
            Brand story
            <textarea required name="story" defaultValue={settings.story} />
          </label>
          <div className="pair">
            {["standard", "express"].map((v) => (
              <Field
                key={v}
                title={v + " fee (NGN)"}
                name={v}
                type="number"
                min="0"
                value={settings[v]}
              />
            ))}
          </div>
          <button className="cta">Save settings</button>
        </form>
      ) : edit ? (
        <form onSubmit={(e) => send(e, "product", reload)}>
          <h3>{p.id != null ? "Edit product" : "New product"}</h3>
          <input name="id" type="hidden" value={p.id ?? ""} />
          <div className="pair">
            <Field title="Name" value={p.name} />
            <label>
              Category
              <select name="category" defaultValue={p.category}>
                {["Men", "Women", "Socks"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <Field
              title="Price (NGN)"
              type="number"
              name="price"
              min="0"
              value={p.price}
            />
            <Field title="Stock" type="number" min="0" value={p.stock} />
            <Field title="Color" value={p.color} />
            <Field
              title="Sizes, comma separated"
              name="sizes"
              value={p.sizes?.join(", ")}
            />
          </div>
          <label>
            Description
            <textarea
              required
              name="description"
              defaultValue={p.description}
            />
          </label>
          <Field
            title="Care instructions"
            name="care"
            value={p.care || "Follow the garment label."}
          />
          {p.image && <img width="100" src={p.image} alt="Current product" />}
          <Field
            title="Product photo · JPG, PNG, WebP up to 5 MB"
            name="photo"
            type="file"
            required={!p.image}
            accept="image/jpeg,image/png,image/webp"
          />
          <h3>Homepage banner</h3>
          <label>
            <input
              type="checkbox"
              name="featured"
              defaultChecked={p.featured}
            />
            Show in carousel
          </label>
          <div className="pair">
            <Field
              title="Banner headline"
              name="banner"
              required={false}
              value={p.banner}
            />
            <Field
              title="Display position"
              name="position"
              type="number"
              min="0"
              value={p.position ?? products.length}
            />
          </div>
          {p.cover && (
            <label>
              <img width="100" src={p.cover} alt="Banner" />
              <input type="checkbox" name="clear" />
              Remove banner image
            </label>
          )}
          <Field
            title="Custom banner image · defaults to product photo"
            name="cover"
            type="file"
            required={false}
            accept="image/jpeg,image/png,image/webp"
          />
          <button className="cta">Save product</button>
          <button type="button" onClick={() => set(null)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <button className="cta" onClick={() => set({})}>
            + Add product
          </button>
          {products.map((x) => (
            <div className="line manage" key={x.id}>
              <img width="64" src={x.image} alt="" />
              <Link href={x.url}>{x.name}</Link>
              <span>
                {money(x.price)} · {x.stock} left {x.featured ? "· Banner" : ""}
              </span>
              <button onClick={() => set(x)}>Edit</button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (confirm("Delete " + x.name + " from the store?"))
                    send(e, "delete", reload);
                }}
              >
                <input type="hidden" name="id" value={x.id} />
                <button>Delete</button>
              </form>
            </div>
          ))}
        </>
      )}
    </main>
  );
}
