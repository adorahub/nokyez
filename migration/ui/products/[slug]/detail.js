"use client";
import {media,shop,edge,form as payload} from "../../client";
import { useContext, useRef, useState } from "react";
import Link from "next/link";
import { Context, money } from "../../store";

const icons = {
  heart: "M12 21L3 12C-3 3 8 0 12 7C16 0 27 3 21 12Z",
  bag: "M5 7H19L21 21H3ZM9 10V5a3 3 0 016 0v5",
  zoom: "M17 10a7 7 0 11-14 0 7 7 0 0114 0M15 15l6 6M7 10h6M10 7v6",
  ruler: "M2 16L16 2L22 8L8 22ZM6 12l3 3M10 8l2 2M14 4l3 3",
  truck:
    "M2 17V5H14V17H8M14 9H19L22 13V17H20M14 17H16M8 18a2 2 0 11-4 0 2 2 0 014 0M20 18a2 2 0 11-4 0 2 2 0 014 0",
  card: "M2 5H22V19H2ZM2 9H22M6 15H10",
  arrow: "M12 3V21M5 14L12 21L19 14",
};
function Icon({ name, fill = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      style={{
        stroke: "currentColor",
        fill: fill ? "currentColor" : "none",
        strokeLinejoin: "round",
        strokeLinecap: "round",
      }}
    >
      <path d={icons[name]} />
    </svg>
  );
}
function Heart({ item }) {
  const { wish, toggle } = useContext(Context);
  const on = wish.includes(item.id);
  return (
    <button
      className="saveitem"
      aria-label={"Wishlist " + item.name}
      aria-pressed={on}
      onClick={() => toggle(item.id)}
    >
      <Icon name="heart" fill={on} />
    </button>
  );
}
const labels = ["Details", "Materials", "Size & Fit", "Shipping & Returns"];
export default function Detail({ p }) {
  const { products, settings, change } = useContext(Context);
  const [index, pick] = useState(0),
    [size, select] = useState(p.sizes[0]),
    [n, qty] = useState(1),
    [tab, setTab] = useState(0);
  const zoom = useRef(),
    guide = useRef();
  const related = products.filter((x) => x.id !== p.id).slice(0, 4);
  const positions = {
    "/boxers.jpg": ["50% 21%", "26% 55%", "75% 73%"],
    "/set.webp": ["50% 45%", "22% 30%", "61% 68%"],
    "/socks.jpg": ["40% 29%", "72% 25%", "32% 83%"],
  }[p.image] || ["50% 25%", "25% 50%", "70% 70%"];
  const views = [
    { image: p.image },
    ...positions.map((pos, i) =>
      p.gallery?.[i] ? { image: p.gallery[i] } : { image: p.image, pos },
    ),
  ];
  function photo(i) {
    const v = views[i];
    return (
      <img
        src={media(v.image)}
        alt={p.name + (v.pos ? " close-up" : "")}
        style={
          v.pos
            ? { transform: "scale(2.15)", transformOrigin: v.pos }
            : undefined
        }
      />
    );
  }
  function next(dir) {
    pick((i) => (i + dir + views.length) % views.length);
  }
  const fit = (
    <>
      <p>
        {p.fit ||
          "Check the size label on a similar item you wear and compare it with the available sizes below."}
      </p>
      <p>
        <b>Available sizes</b>　{p.sizes.join(" · ")}
      </p>
    </>
  );
  const shipping = settings.standard ? money(settings.standard) : "Free";
  return (
    <>
      <div className="pdp-top">
        <section className="gallery" aria-label="Product gallery">
          <div className="previews">
            {views.map((v, i) => (
              <button
                key={i}
                aria-pressed={i === index}
                aria-label={"View " + (i + 1)}
                onClick={() => pick(i)}
              >
                {photo(i)}
              </button>
            ))}
            <button aria-label="Next photo" onClick={() => next(1)}>
              <Icon name="arrow" />
            </button>
          </div>
          <button
            className="mainshot"
            aria-label="Zoom image"
            onClick={() => zoom.current.showModal()}
          >
            {photo(index)}
            <span>
              <Icon name="zoom" />
            </span>
          </button>
        </section>
        <section className="decision">
          <span className="tag">{p.category}</span>
          <h1>{p.name}</h1>
          <div className="rating">
            <span aria-hidden="true">☆☆☆☆☆</span> No reviews yet
          </div>
          <div className="cost">
            <strong>{money(p.price)}</strong>
            {p.original > p.price && (
              <>
                <del>{money(p.original)}</del>
                <span className="tag">
                  {Math.round(100 * (1 - p.price / p.original))}% off
                </span>
              </>
            )}
          </div>
          <p>{p.description}</p>
          <div className="variant">
            <b>Colour</b>　{p.color}
            <span className="swatch" style={{ backgroundColor: p.color }} />
          </div>
          <div className="line">
            <span>
              <b>Size</b>　{size}
            </span>
            <button
              className="sizing"
              onClick={() => guide.current.showModal()}
            >
              <Icon name="ruler" />
              Size guide
            </button>
          </div>
          <div className="sizes">
            {p.sizes.map((s) => (
              <button
                key={s}
                aria-pressed={s === size}
                onClick={() => select(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="line stock">
            <div>
              <button
                aria-label="Decrease quantity"
                disabled={n <= 1}
                onClick={() => qty(n - 1)}
              >
                −
              </button>
              {n}
              <button
                aria-label="Increase quantity"
                disabled={n >= Math.min(99, p.stock)}
                onClick={() => qty(n + 1)}
              >
                +
              </button>
            </div>
            {p.stock ? p.stock + " in stock" : "Sold out"}
          </div>
          <div className="actions">
            <button
              disabled={!p.stock}
              onClick={() => change(p.id + "|" + size, n)}
            >
              <Icon name="bag" />
              {p.stock ? "Add to Cart" : "Sold out"}
              {n > 1 ? " · " + money(p.price * n) : ""}
            </button>
            <Heart item={p} />
          </div>
          <div className="perks">
            <span>
              <Icon name="truck" />
              <b>Standard</b>
              {shipping}
            </span>
            <span>
              <Icon name="bag" />
              <b>Express</b>
              {money(settings.express)}
            </span>
            <span>
              <Icon name="card" />
              <b>Demo checkout</b>No charge
            </span>
          </div>
        </section>
      </div>
      <section className="moreinfo">
        <div>
          <div className="sections">
            {labels.map((l, i) => (
              <button
                key={l}
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
              >
                {l}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {
              [
                <div key="description">
                  <p>{p.description}</p>
                  <p>
                    Collection　<b>{p.category}</b>
                    <br />
                    Colour　<b>{p.color}</b>
                    <br />
                    Style code　<b>IN-{String(p.id).padStart(4, "0")}</b>
                  </p>
                </div>,
                <div key="materials">
                  <p>
                    {p.materials ||
                      "See the garment label for fabric composition."}
                  </p>
                  <b>Care</b>
                  <p>{p.care}</p>
                </div>,
                fit,
                <p key="shipping">
                  Standard delivery · {shipping}
                  <br />
                  Express delivery · {money(settings.express)}
                  <br />
                  This is a demo store. Orders are not shipped or charged, so no
                  returns are needed.
                </p>,
              ][tab]
            }
          </div>
        </div>
        <div className="texture">{photo(1)}</div>
      </section>
      {!!related.length && (
        <section>
          <div className="line">
            <h2>You May Also Like</h2>
            <Link href="/search">View all　→</Link>
          </div>
          <div className="suggestions">
            {related.map((x) => (
              <div key={x.id}>
                <a href={x.url}>
                  <img src={media(x.image)} alt={x.name} />
                  <b>
                    {x.name}
                    <br />
                    {x.original>x.price && <del className="was">{money(x.original)}</del>} {money(x.price)}
                  </b>
                </a>
                <Heart item={x} />
              </div>
            ))}
          </div>
        </section>
      )}
      <dialog
        className="viewer"
        ref={zoom}
        aria-label="Image viewer"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") next(1);
          if (e.key === "ArrowLeft") next(-1);
        }}
      >
        <div>{photo(index)}</div>
        <button
          className="close"
          aria-label="Close photo"
          onClick={() => zoom.current.close()}
        >
          ×
        </button>
        <button aria-label="Previous photo" onClick={() => next(-1)}>
          ‹
        </button>
        <button aria-label="Next photo" onClick={() => next(1)}>
          ›
        </button>
      </dialog>
      <dialog ref={guide} className="guide" aria-label="Size guide">
        <button
          className="close"
          aria-label="Close guide"
          onClick={() => guide.current.close()}
        >
          ×
        </button>
        <h2>Size guide</h2>
        {fit}
      </dialog>
    </>
  );
}
