"use client";
import {media,shop,edge,form as payload} from "./client";
import { toast, flash, useReveal } from "./feedback";

import {useRouter} from "next/navigation";
import { useTransition, useRef, useContext, useState } from "react";
import { Context, Cards, money } from "./store";
import Link from "next/link";
import {Workspace, Profile} from "./workspace";
import { managers } from "./operations";
import "./workspace.css";
import dynamic from "next/dynamic";
const Team=dynamic(()=>import("./team"),{loading:()=> <p role="status">Loading team…</p>});
import { adminTabs,tabsFor } from "./permissions";
const Editor=dynamic(()=>import("./editor"),{loading:()=> <p role="status">Loading editor…</p>});
async function send(e, action, done) {
  e.preventDefault();
  const form = e.currentTarget,
    data = new FormData(form);
  if (form.dataset.busy) return;
  form.dataset.busy = "1";
  data.set("action", action);
  try {
    const res = await shop({ method: "POST", body: data });
    const out = await res.json();
    if(out.confirmation)return toast("Check your inbox to confirm your email, then sign in.");
    if (!res.ok) toast(out.error, true);
    else {
      flash(
        {
          login: "Signed in",
          "staff-login": "Signed in",
          "setup-owner":
            "Owner created. Sign in with your new email and password.",
          "change-password": "Password changed. Sign in again.",
          "create-staff": "Staff account created",
          register: "Account created",
          logout: "Signed out",
          delete: "Product deleted",
          status: "Order status updated",
          product: "Product saved",
          homepage: "Homepage saved",
        }[action] || "Settings saved",
      );
      done(out);
    }
  } catch {
    toast("Request failed. Check your connection.", true);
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
  const grid = useRef(null);
  useReveal(
    grid,
    results
      .slice(0, limit)
      .map((p) => p.id)
      .join(","),
  );
  return (
    <main ref={grid} className="shell">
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
export { Checkout } from "./checkout";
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
            {[[a.first, a.last].filter(Boolean).join(" "), a.phone, a.email]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            {[a.street, a.city, a.state, a.postal].filter(Boolean).join(", ")}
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
function Credentials({ label, ...props }) {
  return (
    <label className="credential">
      <span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path
            d={
              props.type === "password"
                ? "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3"
                : props.type === "email"
                  ? "M2 5h20v14H2z M2 5l10 8L22 5"
                  : "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0z"
            }
          />
        </svg>
        <input placeholder={label} aria-label={label} required {...props} />
      </span>
    </label>
  );
}
export function Account({ email, admin, restricted, orders }) {
  const [join, switchMode] = useState(!restricted);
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
    <main className="membership">
      <section className={join ? "member joining" : "member"}>
        <div className="memberTop">
          <a href="/" aria-label="Back to store">
            ←
          </a>
          <h1>{restricted ? "Admin sign in" : join ? "Sign Up" : "Sign In"}</h1>
        </div>
        <form
          onSubmit={(e) => {
            const fields = e.currentTarget.elements;
            if (join && fields.password.value !== fields.confirmation.value) {
              e.preventDefault();
              toast("Passwords do not match", true);
              fields.confirmation.focus();
              return;
            }
            send(
              e,
              restricted ? "staff-login" : join ? "register" : "login",
              (r) => location.assign(r.admin ? "/admin" : "/account"),
            );
          }}
        >
          <div className="expand">
            <Credentials
              label="Name"
              name="name"
              disabled={!join}
              autoComplete="name"
            />
          </div>
          <Credentials
            label={restricted ? "Admin email" : "Email"}
            name="email"
            type={restricted ? "text" : "email"}
            autoComplete="username"
          />
          <Credentials
            label="Password"
            type="password"
            name="password"
            autoComplete={join ? "new-password" : "current-password"}
            minLength={10}
            maxLength={256}
            title="At least 10 characters"
          />
          <div className="expand">
            <Credentials
              label="Confirm password"
              name="confirmation"
              type="password"
              disabled={!join}
              autoComplete="new-password"
            />
          </div>
          {join ? (
            <small>Use at least 10 characters for your password.</small>
          ) : (
            <label className="remember">
              Remember me
              <input type="checkbox" name="remember" />
            </label>
          )}
          <button className="enter">{join ? "Sign Up" : "Sign In"}</button>
          {!restricted && (
            <>
              <p>
                {join ? "Already have an account?" : "New here?"}{" "}
                <button type="button" onClick={() => switchMode(!join)}>
                  {join ? "Sign in here" : "Sign up here"}
                </button>
              </p>
              <a href="/search">Shop without an account →</a>
              {!join && <Link href="/admin">Admin sign in →</Link>}
            </>
          )}
        </form>
      </section>
    </main>
  );
}
export function Admin({ info,initial,
  products,
  settings,
  orders,
  email,
  role,
  members,
  events,
  team,
}) {
  const label =
    role === "owner"
      ? "Administrators"
      : role === "bootstrap"
        ? "Owner setup"
        : "My password";
  const base=tabsFor(role);
  const tabs=adminTabs(role);
  const tab=initial;
  const router=useRouter();
  const [pending,start]=useTransition();
  const [edit,set]=useState(null);
  const p=edit||{};
  function navigate(t){
    if(t===tab){set(null);return;}
    start(()=>router.replace("/admin?view="+encodeURIComponent(t)));
  }
  return (
    <Workspace {...{pending,tabs,tab,navigate,info,products,orders,email,role,send,reload}} logout={<Logout/>}>
      {tab===label && base.length>0 && <Profile {...{email,info,send,reload,role}}/>}
      {tab === label ? (
        <Team {...{ email, role, members, events, send }} />
      ) : tab === "Homepage editor" ? (
        <Editor {...{ products, settings, send, reload }} />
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
              <input required name="category" list="categories" placeholder="Choose or type a new category" defaultValue={p.category}/>
              <datalist id="categories">{[...new Set(["Men","Women","Socks",...products.map(v=>v.category)])].map(c=><option key={c} value={c}/>)}</datalist>
            </label>
            <Field
              title="Current price (NGN)"
              type="number"
              name="price"
              min="0"
              value={p.price}
            />
            {managers(role)&&<Field title="Unit cost (NGN) · private" name="cost" type="number" required={false} min="0" value={info.costs[p.id]??""}/>}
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
          {p.image && <img width="100" src={media(p.image)} alt="Current product" />}
          <Field
            title="Product photo · JPG, PNG, WebP up to 5 MB"
            name="photo"
            type="file"
            required={!p.image}
            accept="image/jpeg,image/png,image/webp"
          />
          <h3>Product details</h3>
          <Field
            title="Original price for discount (optional)"
            name="original"
            type="number"
            min="1"
            required={false}
            value={p.original ?? ""}
          />
          <Field title="Materials" required={false} value={p.materials} />
          <label>
            Size guide and fit
            <textarea name="fit" defaultValue={p.fit} />
          </label>
          <h3>Gallery</h3>
          <p>
            Optional. Empty slots use close-ups of the main photo. Keep all
            uploads together under 4 MB on Vercel.
          </p>
          {[0, 1, 2].map((i) => (
            <div key={i}>
              {p.gallery?.[i] && (
                <label>
                  <img
                    width="80"
                    src={media(p.gallery[i])}
                    alt="Current gallery view"
                  />
                  <input type="checkbox" name={"remove" + i} />
                  Remove photo
                </label>
              )}
              <Field
                title={"Extra photo " + (i + 1)}
                name={"angle" + i}
                type="file"
                required={false}
                accept="image/jpeg,image/png,image/webp"
              />
            </div>
          ))}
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
              <img width="100" src={media(p.cover)} alt="Banner" />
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
              <img width="64" src={media(x.image)} alt="" />
              <a href={x.url}>{x.name}</a>
              <span>
                {x.category} · {x.original>x.price&&<del>{money(x.original)}</del>} {money(x.price)} · {x.stock} left {x.featured ? "· Banner" : ""}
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
    </Workspace>
  );
}
