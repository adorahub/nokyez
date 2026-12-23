"use client";
import {media,shop,edge,form as payload} from "./client";
import { toast, useReveal } from "./feedback";
import { useContext, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Context, money } from "./store";
import { home } from "./home-config";
import { Promotions } from "./promos";
import Hero from "./runway";
function Tape({ h }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    const sync = () =>
      node.parentElement.style.setProperty(
        "--duration",
        node.scrollWidth / h.speed + "s",
      );
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    sync();
    return () => observer.disconnect();
  }, [h.speed]);
  const copy = Array.from(
    { length: Math.max(2, Math.ceil(180 / h.ticker.length)) },
    () => h.ticker,
  ).join("　");
  return (
    <div
      className="tape"
      tabIndex={0}
      aria-label={h.ticker}
      style={{ "--size": h.fontSize + "px" }}
    >
      <div ref={ref} aria-hidden>
        {copy}　
      </div>
      <div aria-hidden>{copy}　</div>
    </div>
  );
}
function Heart({ p }) {
  const { wish, toggle } = useContext(Context);
  return (
    <button
      aria-label={"Save " + p.name}
      aria-pressed={wish.includes(p.id)}
      onClick={() => toggle(p.id)}
    >
      {wish.includes(p.id) ? "♥" : "♡"}
    </button>
  );
}
function Rows({ h }) {
  const grid = useRef(null);
  const { products, category, change } = useContext(Context);
  const [compare, set] = useState([]),
    [pair, choose] = useState(null);
  const modal = useRef();
  const picks = [
    ...new Set(
      h.picks
        .map((row) => products.find((p) => p.id === row.product))
        .filter(Boolean),
    ),
  ];
  const items = category
    ? products.filter((p) => p.category === category)
    : picks.length
      ? picks
      : products;
  useReveal(grid, category);
  const pairs = h.pairs
    .map((v) => ({
      ...v,
      a: products.find((x) => x.id === v.product),
      b: products.find((x) => x.id === v.extra),
    }))
    .filter((v) => v.a && v.b);
  function header(t) {
    return (
      <div className="line">
        <h2>{t}</h2>
        <Link href="/search">{h.viewAll}　›</Link>
      </div>
    );
  }
  return (
    <section ref={grid} className="shelves" id="catalog">
      {header(category || h.collection)}
      <div className="shelf">
        {items.map((p) => (
          <div className="tile" key={p.id}>
            <a href={p.url}>
              <img src={media(p.image)} alt={p.name} />
              <small>{h.brand}</small>
              <b>{p.name}</b>
              {p.original>p.price && <del className="was">{money(p.original)}</del>} {money(p.price)}.00
            </a>
            <div className="tools">
              <Heart p={p} />
              <button
                aria-label={"Compare " + p.name}
                aria-pressed={compare.includes(p.id)}
                onClick={() => {
                  toast(
                    compare.includes(p.id)
                      ? "Removed from comparison"
                      : "Added to comparison",
                  );
                  set(
                    compare.includes(p.id)
                      ? compare.filter((x) => x !== p.id)
                      : [...compare.slice(-1), p.id],
                  );
                }}
              >
                ⇄
              </button>
            </div>
          </div>
        ))}
      </div>
      {!items.length && <p>No items in this category.</p>}
      {!!compare.length && (
        <div className="compare">
          <button
            onClick={() => {
              set([]);
              toast("Comparison cleared");
            }}
          >
            Clear ×
          </button>
          <h3>
            {compare.length === 1
              ? "Select another product to compare"
              : "Compare products"}
          </h3>
          <div className="pair">
            {products
              .filter((x) => compare.includes(x.id))
              .map((x) => (
                <a key={x.id} href={x.url}>
                  {x.name}
                  <br />
                  {x.original>x.price && <del className="was">{money(x.original)}</del>} {money(x.price)} · {x.color}
                  <br />
                  {x.sizes.join(" / ")}
                </a>
              ))}
          </div>
        </div>
      )}
      {!!pairs.length && (
        <>
          {header(h.combos)}
          <div className="shelf">
            {pairs.map((v, i) => (
              <button
                className="tile"
                key={i}
                onClick={() => {
                  choose(v);
                  modal.current.showModal();
                }}
              >
                <span className="duo">
                  <img alt={v.a.name} src={media(v.a.image)} />
                  <img alt={v.b.name} src={media(v.b.image)} />
                </span>
                <small>{h.brand}</small>
                <b>{v.title}</b>
                {money(v.a.price + v.b.price)}.00
              </button>
            ))}
          </div>
        </>
      )}
      <dialog ref={modal} aria-label={h.pairAction}>
        <button
          className="close"
          aria-label="Close pair"
          onClick={() => modal.current.close()}
        >
          ×
        </button>
        {pair && (
          <form
            key={pair.title + pair.a.id + pair.b.id}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              modal.current.close();
              change(
                [pair.a, pair.b].map(
                  (p) => p.id + "|" + data.get(String(p.id)),
                ),
                1,
              );
            }}
          >
            <h2>{pair.title}</h2>
            {[pair.a, pair.b].map((p) => (
              <label key={p.id}>
                <img width="90" src={media(p.image)} alt="" />
                <br />
                {p.name} · {p.original>p.price && <del className="was">{money(p.original)}</del>} {money(p.price)}
                <select name={String(p.id)}>
                  {p.sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            ))}
            <button className="cta" disabled={!pair.a.stock || !pair.b.stock}>
              {h.pairAction} · {money(pair.a.price + pair.b.price)}
            </button>
          </form>
        )}
      </dialog>
    </section>
  );
}
const glyphs = [
  "M12 2l3 6 7 2-5 5 1 7-6-4-6 4 1-7-5-5 7-2Z",
  "M4 7h16v14H4z M8 10V6a4 4 0 0 1 8 0v4",
  "M2 7h12v10H2z M14 10h5l3 4v3h-8 M7 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  "M12 21L3 12C-3 3 8 0 12 7C16 0 27 3 21 12Z",
];
export function Front() {
  const { settings } = useContext(Context),
    h = home(settings);
  const parts = {
    "Product spotlight": <Spotlight h={h} />,
    Hero: <Hero />,
    "Moving headline": <Tape h={h} />,
    Campaign: (
      <section className="campaign" style={{ backgroundColor: h.background }}>
        {h.campaign&&<img src={media(h.campaign)} alt={h.brand} />}
        <div>
          <small>{h.issue}</small>
          <h2>{h.campaignTitle}</h2>
          <Link className="cta light" href={h.destination}>
            {h.discover}
          </Link>
        </div>
      </section>
    ),
    "Product rows": <Rows h={h} />,
    "Brand story": (
      <section id="story" className="story">
        <small>{h.storyLabel}</small>
        <h2>{settings.headline}</h2>
        <p>{settings.story}</p>
      </section>
    ),
    Benefits: (
      <section className="benefits">
        {h.benefits.map((v, i) => (
          <div key={i}>
            <svg viewBox="0 0 24 24">
              <path d={glyphs[i % 4]} />
            </svg>
            <b>{v.title}</b>
            <p>{v.copy}</p>
          </div>
        ))}
      </section>
    ),
  };
  return <>{h.sections.map(s=><div key={s.name}>
      <Promotions h={h} slot={"Before "+s.name}/>
      {s.show&&parts[s.name]}
    </div>)}<Promotions h={h} slot="End of homepage"/></>;
}
export function Bottom({ h, open }) {
  const [note, message] = useState("");
  async function join(e) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      const res = await shop({
        method: "POST",
        body: new FormData(form),
      });
      if (!res.ok) throw Error();
      form.reset();
      toast("Newsletter signup saved");
      message("Demo signup saved. No emails will be sent.");
    } catch {
      toast("Unable to save. Please retry.", true);
      message("Unable to save. Please retry.");
    }
  }
  return (
    <footer className="bottomInfo">
      <div>
        <Link href="/" className="logo">
          {h.logo?<img src={media(h.logo)} alt={h.brand} />:h.brand}
        </Link>
        <div className="networks">
          {h.socialInstagram && <a href={h.socialInstagram}>Instagram ↗</a>}
          {h.socialX && <a href={h.socialX}>X ↗</a>}
        </div>
      </div>
      <details open>
        <summary>{h.footerMenu}</summary>
        <Link href="/search">{h.shop}</Link>
        {h.sections.some((s) => s.show && s.name === "Brand story") && (
          <Link href="/#story">{h.storyLink}</Link>
        )}
        <Link href="/account">{h.account}</Link>
        <button onClick={() => open("Wishlist")}>{h.favorites}</button>
        <button onClick={() => open("Shopping bag")}>{h.bagLabel}</button>
      </details>
      <form onSubmit={join}>
        <small>{h.newsTitle}</small>
        <p>{h.newsCopy}</p>
        <input type="hidden" name="action" value="newsletter" />
        <div>
          <input
            type="email"
            aria-label="Newsletter email"
            placeholder="Email"
            required
            name="email"
          />
          <button aria-label="Subscribe">→</button>
        </div>
        <label>
          <input type="checkbox" name="consent" required />
          {h.consent}
        </label>
        <p role="status">{note}</p>
      </form>
      <div className="legal">
        <small>{h.copyright}</small>
        <small>{h.payments}</small>
      </div>
    </footer>
  );
}
function Spotlight({ h }) {
  const { products } = useContext(Context);
  const [index, set] = useState(0),
    [paused, pause] = useState(false);
  const n = products.length;
  useEffect(() => {
    if (
      n < 2 ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => set((i) => (i + 1) % n), 5200);
    return () => clearInterval(timer);
  }, [paused, n]);
  if (!n) return null;
  const p = products[index % n];
  return (
    <section
      className="focusStage"
      aria-label={h.spotlightTitle}
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
    >
      <small>
        {h.spotlightTitle}　/　{String((index % n) + 1).padStart(2, "0")} —{" "}
        {String(n).padStart(2, "0")}
      </small>
      <div className="orbit">
        {(n > 1 ? [-1, 0, 1] : [0]).map((offset) => {
          const item = products[(index + n + offset) % n];
          return (
            <img
              key={offset + ":" + item.id}
              data-side={offset}
              data-color={item.color}
              src={media(item.image)}
              alt={offset ? "" : item.name}
            />
          );
        })}
        {n > 1 &&
          [-1, 1].map((d) => (
            <button
              key={d}
              aria-label={d === 1 ? "Next product" : "Previous product"}
              onClick={() => {
                pause(true);
                set((index + n + d) % n);
              }}
            >
              {d === 1 ? "→" : "←"}
            </button>
          ))}
      </div>
      <h2>{p.name}</h2>
      <a href={p.url}>
        {h.spotlightAction}　·　{p.original>p.price && <del className="was">{money(p.original)}</del>} {money(p.price)}　↗
      </a>
    </section>
  );
}
