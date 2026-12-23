"use client";
import {media,shop,edge,form as payload} from "./client";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Context, money } from "./store";
import "./runway.css";

import { home } from "./home-config";
const pad = (n) => String(n).padStart(2, "0");
export default function Hero() {
  const { products, change, panel, settings } = useContext(Context);
  const h = home(settings);
  const [hover, hovering] = useState(false);
  const featured = products
    .filter((p) => p.featured)
    .sort((a, b) => a.position - b.position);
  const looks = h.models
    .filter((m) => m.visible && m.src)
    .flatMap((m) => {
      const p = (h.modelsOnly ? products : featured).find((x) => x.id === m.product);
      if (!p || (p.cover && !h.modelsOnly)) return [];
      const extra = products.find((x) => x.id === m.extra);
      return [{ ...m, items: extra ? [p, extra] : [p] }];
    });
  for (const p of h.modelsOnly ? [] : featured) {
    if (p.cover || (!h.models.some((m) => m.product === p.id) && p.id > 2))
      looks.splice(Math.min(p.position, looks.length), 0, {
        src: p.cover || p.image,
        title: p.banner,
        alt: p.name,
        items: [p],
        flat: true,
      });
  }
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
    if (hover || paused || mode || panel || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) set((i) => (i + 1) % count);
    }, h.interval);
    return () => clearInterval(timer);
  }, [hover, paused, mode, panel, count, h.interval]);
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
        style={{ "--sky": h.sky, "--floor": h.floor }}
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
            <button onClick={() => view("")}>← {h.allLooks}</button>
          ) : (
            <>
              <h1>{h.heading}</h1>
              <span>{h.edition}</span>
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
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") hovering(true);
              }}
              onPointerLeave={() => hovering(false)}
              data-slot={Math.abs(d) > 2 ? "back" : d}
              key={l.src + i}
              disabled={Math.abs(d) > 2 || (!!mode && d !== 0)}
              aria-label={(d ? "Select " : "Inspect ") + l.title}
              onClick={() =>
                d ? move(d) : focus(mode ? "" : l.focus || "full")
              }
            >
              <img
                src={media(l.src)}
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
            {mode ? h.allLooks : h.viewLook}　{mode ? "−" : "＋"}
          </button>
          {mode && !look.flat && (
            <button
              className="inspect"
              onClick={() => focus(mode === "full" ? look.focus : "full")}
            >
              {mode === "full" ? h.zoomIn : h.zoomOut}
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
          <h2>{h.panelTitle}</h2>
          <span>{pad(look.items.length)}</span>
        </div>
        <div key={current} className="lookitems">
          <small>{look.title}</small>
          {look.items.map((p) => (
            <div className="lookrow" key={p.id}>
              <a href={p.url}>
                <img alt={p.name} src={media(p.image)} />
              </a>
              <div>
                <a href={p.url}>{p.name}</a>
                <p>
                  {p.color} · {p.original>p.price && <del className="was">{money(p.original)}</del>} {money(p.price)}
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
            {h.totalLabel}{" "}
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
            {h.addLook}　↗
          </button>
          <Link href="/search">{h.shopAll} →</Link>
        </div>
      </aside>
    </section>
  );
}
