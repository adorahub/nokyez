"use client";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Context, money } from "./store";
import "./runway.css";

const models = [
  [0, 0, "Core essentials", "White vest and black boxer briefs"],
  [1, 1, "The matching set", "Black bra and brief set"],
  [2, 2, "Off duty", "Black tee, grey shorts and white socks"],
  [3, 2, "Denim days", "White tee, denim shorts and crew socks"],
  [4, 2, "Track club", "Red tee, black shorts and crew socks"],
  [5, 2, "After hours", "Varsity jacket and white crew socks"],
];
const pad = (n) => String(n).padStart(2, "0");
export default function Hero() {
  const { products, change, panel } = useContext(Context);
  const featured = products
    .filter((p) => p.featured)
    .sort((a, b) => a.position - b.position);
  const looks = featured.flatMap((p) => {
    const matches = models.filter((m) => m[1] === p.id);
    if (p.cover || !matches.length || p.image.startsWith("/media/"))
      return [
        {
          src: p.cover || p.image,
          title: p.banner,
          alt: p.name,
          items: [p],
          flat: true,
        },
      ];
    const socks = featured.find((x) => x.id === 2);
    return matches.map(([id, , title, alt]) => ({
      src: "/look-" + id + ".webp",
      title: id <= 2 ? p.banner : title,
      alt,
      items: socks && p !== socks ? [p, socks] : [p],
      focus: p.id === 2 ? "feet" : "body",
    }));
  });
  const count = looks.length;
  const [pos, set] = useState(0),
    [paused, pause] = useState(false),
    [mode, view] = useState(""),
    [sizes, select] = useState({});
  const start = useRef(null),
    dragged = useRef(false);
  const current = pos % count;
  const look = looks[current];
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    pause(q.matches);
    function update() {
      if (q.matches) pause(true);
    }
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (paused || mode || panel || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) set((i) => (i + 1) % count);
    }, 3200);
    return () => clearInterval(timer);
  }, [paused, mode, panel, count]);
  if (!look) return null;
  function move(delta) {
    view("");
    pause(true);
    set((current + delta + count) % count);
  }
  function focus(next) {
    view(next);
    pause(true);
  }
  return (
    <section
      className="runway"
      aria-label="Shop the looks"
      aria-roledescription="carousel"
    >
      <div
        className={"stage " + mode}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "Escape") view("");
        }}
        onPointerDown={(e) => {
          if (e.target.closest(".figure"))
            e.target.closest(".figure").setPointerCapture(e.pointerId);
          start.current = e.clientX;
          dragged.current = false;
        }}
        onPointerUp={(e) => {
          if (start.current !== null) {
            const dx = e.clientX - start.current;
            if (Math.abs(dx) > 42) {
              dragged.current = true;
              move(dx < 0 ? 1 : -1);
            }
          }
          start.current = null;
        }}
        onPointerCancel={() => (start.current = null)}
        onClickCapture={(e) => {
          if (dragged.current && e.detail) {
            e.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        <div className="stage-title">
          {mode ? (
            <button onClick={() => view("")}>← All looks</button>
          ) : (
            <>
              <h1>TRY THE LOOK</h1>
              <span>INNERNOKYES　 /　 COLLECTION 01</span>
            </>
          )}
        </div>
        {looks.map((l, i) => {
          const d =
            ((i - current + count + Math.floor(count / 2)) % count) -
            Math.floor(count / 2);
          return (
            <button
              className={"figure " + (l.flat ? "flat" : "")}
              data-slot={Math.abs(d) > 2 ? "back" : d}
              key={l.src + i}
              disabled={Math.abs(d) > 2 || (!!mode && d !== 0)}
              aria-label={(d ? "Select " : "Inspect ") + l.title}
              onClick={() =>
                d ? move(d) : focus(mode ? "" : l.focus || "full")
              }
            >
              <img
                src={l.src}
                alt={l.alt}
                draggable={false}
                fetchPriority={i === 0 ? "high" : "auto"}
              />
            </button>
          );
        })}
        <div className="controls">
          <span>
            {pad(current + 1)} <em>/ {pad(count)}</em>
          </span>
          <button className="inspect" onClick={() => focus(mode ? "" : "full")}>
            {mode ? "All looks" : "View look"}　{mode ? "−" : "＋"}
          </button>
          {mode && !look.flat && (
            <button
              className="inspect"
              onClick={() => focus(mode === "full" ? look.focus : "full")}
            >
              {mode === "full" ? "Zoom in" : "Zoom out"}
            </button>
          )}
          {count > 1 && (
            <div>
              <button aria-label="Previous look" onClick={() => move(-1)}>
                ←
              </button>
              <button
                aria-label={paused ? "Play carousel" : "Pause carousel"}
                onClick={() => {
                  view("");
                  pause(!paused);
                }}
              >
                {paused ? "▶" : "Ⅱ"}
              </button>
              <button aria-label="Next look" onClick={() => move(1)}>
                →
              </button>
            </div>
          )}
        </div>
      </div>
      <aside
        className="lookpanel"
        onFocus={() => pause(true)}
        onPointerDown={() => pause(true)}
      >
        <div className="line">
          <h2>Shop the look</h2>
          <span>{pad(look.items.length)}</span>
        </div>
        <div key={current} className="lookitems">
          <small>{look.title}</small>
          {look.items.map((p) => (
            <div className="lookrow" key={p.id}>
              <Link href={p.url}>
                <img alt={p.name} src={p.image} />
              </Link>
              <div>
                <Link href={p.url}>{p.name}</Link>
                <p>
                  {p.color} · {money(p.price)}
                </p>
                <select
                  aria-label={"Size for " + p.name}
                  value={sizes[p.id] || p.sizes[0]}
                  onChange={(e) => select({ ...sizes, [p.id]: e.target.value })}
                >
                  {p.sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <button
                aria-label={"Add " + p.name + " to bag"}
                disabled={!p.stock}
                onClick={() =>
                  change(p.id + "|" + (sizes[p.id] || p.sizes[0]), 1)
                }
              >
                {p.stock ? "+" : "×"}
              </button>
            </div>
          ))}
        </div>
        <div className="lookfoot">
          <div className="line">
            Look total{" "}
            <b>{money(look.items.reduce((s, p) => s + p.price, 0))}</b>
          </div>
          <button
            className="cta"
            disabled={look.items.some((p) => !p.stock)}
            onClick={() =>
              change(
                look.items.map((p) => p.id + "|" + (sizes[p.id] || p.sizes[0])),
                1,
              )
            }
          >
            Add look to bag　↗
          </button>
          <Link href="/search">Shop all essentials →</Link>
        </div>
      </aside>
    </section>
  );
}
