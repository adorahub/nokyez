"use client";
import {media,shop,edge,form as payload} from "./client";
import { Promotions } from "./promos";
import Feedback, { toast } from "./feedback";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { Bottom } from "./front";
import { home } from "./home-config";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
export const money = (n) => "₦" + n.toLocaleString("en-NG");
export const Context = createContext(null);
const groups = ["Men", "Women", "Socks", ""];
function Photo({ p }) {
  return (
    <Image
      src={media(p.image)}
      alt={p.name}
      width={p.width}
      height={p.height}
      unoptimized
    />
  );
}
export function BagItem({ p, size, n }) {
  return (
    <div className="line itemline">
      <img width="76" height="76" src={media(p.image)} alt={p.name} />
      <span>
        {p.name}
        <br />
        <span>
          {size} · Qty {n}
        </span>
      </span>
      <b>{money(n * p.price)}</b>
    </div>
  );
}
export function Cards({ items }) {
  const { close } = useContext(Context);
  return items.map((p) => (
    <a className="card" href={p.url} key={p.id} onClick={close}>
      <Photo p={p} />
      {p.name}
      <br />
      {p.original>p.price && <del className="was">{money(p.original)}</del>} {money(p.price)} · {p.stock ? p.color : "Sold out"}
    </a>
  ));
}
export default function Store({ children, products, settings }) {
  const h = home(settings);
  const [raw, setBag] = useState({});
  const [wish, setWish] = useState([]);
  const [category, setCategory] = useState("");
  const [panel, setPanel] = useState("");

  const dialog = useRef(null);
  const router = useRouter();
  const path = usePathname();
  useEffect(()=>{
    if(path==="/admin"||navigator.doNotTrack==="1"||navigator.globalPrivacyControl)return;
    try{
      const today=new Date().toISOString().slice(0,10);
      let saved=JSON.parse(localStorage.getItem("storeDailyVisit")||"null");
      if(saved?.day!==today){
        saved={day:today,id:crypto.randomUUID()};
        localStorage.setItem("storeDailyVisit",JSON.stringify(saved));
      }
      edge(payload("visit",{id:saved.id})).catch(()=>{});
    }catch{}
  },[path]);
  useEffect(() => {
    try {
      setBag(JSON.parse(localStorage.innerBag2 || "{}"));
      setWish(JSON.parse(localStorage.innerWish || "[]"));
    } catch {}
  }, []);
  const lines = Object.entries(raw).flatMap(([key, n]) => {
    const [id, size] = key.split("|");
    const p = products.find((x) => String(x.id) === id);
    return p?.sizes.includes(size) ? [{ key, n, p, size }] : [];
  });
  const bag = Object.fromEntries(lines.map((l) => [l.key, l.n]));
  const subtotal = lines.reduce((sum, l) => sum + l.n * l.p.price, 0);
  function clear() {
    setBag({});
    localStorage.removeItem("innerBag2");
  }
  function open(label) {
    setPanel(label);

    dialog.current.showModal();
  }
  function close() {
    dialog.current.close();
    setPanel("");
  }
  function shop(group = "") {
    close();
    setCategory(group);
    if (!h.sections.find((s) => s.name === "Product rows").show)
      router.push("/search");
    else if (path !== "/") router.push("/#catalog");
    else if (document.getElementById("catalog"))
      document.getElementById("catalog").scrollIntoView();
    else router.push("/search");
  }
  function change(keys, delta) {
    const next = { ...bag };
    for (const key of Array.isArray(keys) ? keys : [keys]) {
      const [id] = key.split("|");
      const used = Object.entries(next).reduce(
        (sum, [k, v]) => sum + (k.split("|")[0] === id ? v : 0),
        0,
      );
      const quantity = (next[key] || 0) + delta;
      if (
        delta > 0 &&
        (used + delta > products.find((p) => String(p.id) === id).stock ||
          quantity > 99)
      ) {
        toast("Quantity exceeds available stock or the 99 item limit.", true);
        return;
      }
      if (quantity > 0) next[key] = quantity;
      else delete next[key];
    }
    setBag(next);
    try {
      localStorage.innerBag2 = JSON.stringify(next);
    } catch {}
    open("Shopping bag");
    toast(
      delta > 0
        ? Array.isArray(keys)
          ? "Set added to your bag"
          : "Added to your bag"
        : next[keys]
          ? "Quantity updated"
          : "Removed from your bag",
    );
  }
  function toggle(id) {
    const next = wish.includes(id)
      ? wish.filter((x) => x !== id)
      : [...wish, id];
    setWish(next);
    toast(next.includes(id) ? "Added to wishlist" : "Removed from wishlist");
    try {
      localStorage.innerWish = JSON.stringify(next);
    } catch {}
  }
  const count = Object.values(bag).reduce((a, b) => a + b, 0);
  const links = groups.map((g) => (
    <button key={g} onClick={() => shop(g)}>
      {h[g.toLowerCase()] || h.shopAll}
    </button>
  ));
  return (
    <Context.Provider
      value={{
        products,
        settings,
        panel,
        bag,
        lines,
        subtotal,
        open,
        clear,
        shop,
        close,
        category,
        wish,
        toggle,
        change,
      }}
    >
      <Feedback />
      {path!=="/admin" && <><Promotions h={h} slot="Above announcement"/>{h.showBar&&<div className="bar">
        <span>{h.currency}</span>
        <small>{settings.announcement}</small>
        <span>{h.locale}</span>
      </div>}
      <header>
        <button
          className="mobile"
          onClick={() => open("Shop")}
          aria-label="Menu"
        >
          ☰
        </button>
        <Link href="/" className="logo">
          {h.logo?<Image
            src={media(h.logo)}
            alt={h.brand}
            width={1280}
            height={427}
            unoptimized
          />:h.brand}
        </Link>
        <nav>
          <button onClick={() => shop()}>{h.shop}</button>
          {links.slice(0, 3)}
          <button onClick={() => open("Shop")}>☰　{h.all}</button>
        </nav>
        <button
          className="search"
          onClick={() => router.push("/search")}
          aria-label="Search"
        >
          <svg>
            <circle cx="10" cy="10" r="7" />
            <path d="M15 15l6 6" />
          </svg>
          <small>{h.search}</small>
        </button>
        <button onClick={() => open("Wishlist")} aria-label="Wishlist">
          <svg>
            <path d="M12 21L3 12C-3 3 8 0 12 7C16 0 27 3 21 12Z" />
          </svg>
        </button>
        <button onClick={() => open("Shopping bag")} aria-label="Shopping bag">
          <svg>
            <path d="M5 7h14l1 14H4zM9 10V5a3 3 0 016 0v5" />
          </svg>
          {count || null}
        </button>
        <Link href="/account" aria-label="Account">
          <svg>
            <circle cx="10" cy="6" r="4" />
            <path d="M2 20v-2a8 6 0 0116 0v2Z" />
          </svg>
        </Link>
      </header><Promotions h={h} slot="Below navigation"/></>}
      {children}
      {path!=="/admin" && <Bottom h={h} open={open} />}
      <dialog
        ref={dialog}
        aria-label={panel}
        onCancel={() => setPanel("")}
        onClick={(e) => {
          const { left, right } = dialog.current.getBoundingClientRect();
          if (
            e.target === e.currentTarget &&
            (e.clientX < left || e.clientX > right)
          )
            close();
        }}
      >
        <button className="close" aria-label="Close" onClick={close}>
          ×
        </button>
        <article>
          <h2>{panel}</h2>
          {panel === "Shop" && links}
          {panel === "Wishlist" &&
            (wish.length ? (
              <Cards items={products.filter((p) => wish.includes(p.id))} />
            ) : (
              "Your wishlist is empty."
            ))}
          {panel === "Shopping bag" && (
            <>
              {lines.map(({ key, n, size, p }) => {
                return (
                  <div key={key}>
                    <BagItem p={p} size={size} n={n} />
                    <div className="line">
                      <button
                        aria-label="Decrease"
                        onClick={() => change(key, -1)}
                      >
                        −
                      </button>
                      {n}
                      <button
                        aria-label="Increase"
                        onClick={() => change(key, 1)}
                      >
                        +
                      </button>
                      <button
                        style={{ width: "auto" }}
                        onClick={() => change(key, -n)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
              {count ? (
                <>
                  <p>Subtotal　{money(subtotal)}</p>
                  <button
                    className="cta"
                    onClick={() => {
                      close();
                      router.push("/checkout");
                    }}
                  >
                    Checkout
                  </button>
                </>
              ) : (
                <div className="empty-bag">
                  <Image
                    src="/empty-bag.jpg"
                    width={240}
                    height={240}
                    alt=""
                    unoptimized
                  />
                  <p role="status">Your bag is empty</p>
                </div>
              )}
              <button className="cta" onClick={() => shop()}>
                Continue Shopping
              </button>
            </>
          )}
        </article>
      </dialog>
    </Context.Provider>
  );
}
