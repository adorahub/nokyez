"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
export const money = (n) => "₦" + n.toLocaleString("en-NG");
export const Context = createContext(null);
const groups = ["Men", "Women", "Socks", ""];
function Photo({ p }) {
  return (
    <Image
      src={p.image}
      alt={p.name}
      width={p.width}
      height={p.height}
      unoptimized
    />
  );
}
export function Cards({ items }) {
  const { close } = useContext(Context);
  return items.map((p) => (
    <Link className="card" href={p.url} key={p.id} onClick={close}>
      <Photo p={p} />
      {p.name}
      <br />
      {money(p.price)} · {p.stock ? p.color : "Sold out"}
    </Link>
  ));
}
export default function Store({ children, products, settings }) {
  const [raw, setBag] = useState({});
  const [wish, setWish] = useState([]);
  const [category, setCategory] = useState("");
  const [panel, setPanel] = useState("");

  const dialog = useRef(null);
  const router = useRouter();
  const path = usePathname();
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
    if (path !== "/") router.push("/#catalog");
    else document.getElementById("catalog").scrollIntoView();
  }
  function change(key, delta) {
    const [id] = key.split("|");
    const used = lines
      .filter((l) => String(l.p.id) === id)
      .reduce((s, l) => s + l.n, 0);
    if (
      delta > 0 &&
      (used + delta > products.find((p) => String(p.id) === id).stock ||
        (bag[key] || 0) + delta > 99)
    ) {
      alert("Quantity exceeds available stock or the 99 item limit.");
      return;
    }
    const next = { ...bag, [key]: (bag[key] || 0) + delta };
    if (!next[key]) delete next[key];
    setBag(next);
    try {
      localStorage.innerBag2 = JSON.stringify(next);
    } catch {}
    open("Shopping bag");
  }
  function toggle(id) {
    const next = wish.includes(id)
      ? wish.filter((x) => x !== id)
      : [...wish, id];
    setWish(next);
    try {
      localStorage.innerWish = JSON.stringify(next);
    } catch {}
  }
  const count = Object.values(bag).reduce((a, b) => a + b, 0);
  const links = groups.map((g) => (
    <button key={g} onClick={() => shop(g)}>
      {g || "Shop all"}
    </button>
  ));
  return (
    <Context.Provider
      value={{
        products,
        settings,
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
      <div className="bar">
        <span>₦ NGN</span>
        <small>{settings.announcement}</small>
        <span>🇳🇬　English</span>
      </div>
      <header>
        <button
          className="mobile"
          onClick={() => open("Shop")}
          aria-label="Menu"
        >
          ☰
        </button>
        <Link href="/" className="logo">
          <Image
            src="/innernokyes.webp"
            alt="INNERNOKYES"
            width={1280}
            height={427}
            unoptimized
          />
        </Link>
        <nav>
          <button onClick={() => shop()}>Shop</button>
          {links.slice(0, 3)}
          <button onClick={() => open("Shop")}>☰　All</button>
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
          <small>Search products here</small>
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
      </header>
      {children}
      <footer>
        <Link className="logo" href="/">
          <Image
            src="/innernokyes.webp"
            alt="INNERNOKYES"
            width={1280}
            height={427}
            unoptimized
          />
        </Link>
        <Link href="/#story">Our story</Link>
        <button onClick={() => open("Wishlist")}>Wishlist</button>
        <button onClick={() => open("Shopping bag")}>Shopping bag</button>
        <small>© 2026 INNERNOKYES</small>
      </footer>
      <dialog
        ref={dialog}
        aria-label={panel}
        onCancel={() => setPanel("")}
        onClick={(e) => {
          if (e.clientX < dialog.current.getBoundingClientRect().left) close();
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
                    <p>
                      {p.name} · {size} · {money(p.price * n)}
                    </p>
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
export function Buy({ p }) {
  const { wish, toggle, change } = useContext(Context);
  const [size, set] = useState(p.sizes[0]),
    [n, qty] = useState(1);
  return (
    <div className="buy">
      <div className="line">
        <b>{p.color}</b>
        <span>{p.stock ? p.stock + " in stock" : "Sold out"}</span>
      </div>
      <p>Size</p>
      <div className="options">
        {p.sizes.map((s) => (
          <button key={s} aria-pressed={s === size} onClick={() => set(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="line">
        <span>Quantity</span>
        <div className="options">
          <button disabled={n <= 1} onClick={() => qty(n - 1)}>
            −
          </button>
          {n}
          <button
            disabled={n >= Math.min(99, p.stock)}
            onClick={() => qty(n + 1)}
          >
            +
          </button>
        </div>
      </div>
      <button
        className="cta"
        disabled={!p.stock}
        onClick={() => change(p.id + "|" + size, n)}
      >
        Add to bag · {money(p.price * n)}
      </button>
      <button onClick={() => toggle(p.id)}>
        {wish.includes(p.id) ? "♥ Remove from wishlist" : "♡ Add to wishlist"}
      </button>
      <details>
        <summary>Product details</summary>
        {p.description} · {p.category} · IN-{String(p.id).padStart(4, "0")}
      </details>
      <details>
        <summary>Care instructions</summary>
        {p.care}
      </details>
      <details>
        <summary>Delivery</summary>Choose standard or express delivery at
        checkout. Demo orders are not shipped.
      </details>
    </div>
  );
}
export function Hero() {
  const [i, set] = useState(0);
  const { products: all } = useContext(Context);
  const featured = all
    .filter((p) => p.featured)
    .sort((a, b) => a.position - b.position);
  const products = featured;
  const p = products[i] || products[0];
  if (!p) return null;
  return (
    <section className="feature">
      <div className="intro">
        <small>
          INNERNOKYES　 /　 0{i + 1} OF {products.length}
        </small>
        <h1>{p.banner}</h1>
        <p>{p.description}</p>
        <Link className="cta" href={p.url}>
          View product　↗
        </Link>
        <div className="steps">
          {products.map((item, j) => (
            <button
              key={j}
              aria-label={item.name}
              aria-pressed={i === j}
              onClick={() => set(j)}
            >
              0{j + 1}
            </button>
          ))}
        </div>
      </div>
      <Link href={p.url}>
        <Photo p={{ ...p, image: p.cover || p.image }} />
      </Link>
    </section>
  );
}
export function Catalog() {
  const { products, shop, category } = useContext(Context);
  return (
    <section id="catalog">
      <div className="line">
        <h2>{category || "The collection"}</h2>
        <Link href="/search">View all ↗</Link>
      </div>
      <div id="grid">
        <Cards
          items={products.filter((p) => !category || p.category === category)}
        />
      </div>
    </section>
  );
}
