"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { products } from "./catalog";
const Context = createContext(null);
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
function Cards({ items }) {
  const { close } = useContext(Context);
  return items.map((p) => (
    <Link className="card" href={p.url} key={p.id} onClick={close}>
      <Photo p={p} />
      {p.name}
      <br />
    </Link>
  ));
}
export default function Store({ children }) {
  const [bag, setBag] = useState({});
  const [wish, setWish] = useState([]);
  const [category, setCategory] = useState("");
  const [panel, setPanel] = useState("");
  const [query, setQuery] = useState("");
  const dialog = useRef(null);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    try {
      setBag(JSON.parse(localStorage.innerBag || "{}"));
      setWish(JSON.parse(localStorage.innerWish || "[]"));
    } catch {}
  }, []);
  function open(label) {
    setPanel(label);
    setQuery("");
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
    const next = { ...bag, [key]: (bag[key] || 0) + delta };
    if (!next[key]) delete next[key];
    setBag(next);
    try {
      localStorage.innerBag = JSON.stringify(next);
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
  const results = products.filter((p) =>
    (p.name + " " + p.category)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const links = groups.map((g) => (
    <button key={g} onClick={() => shop(g)}>
      {g || "Shop all"}
    </button>
  ));
  return (
    <Context.Provider value={{ shop, close, category, wish, toggle, change }}>
      <div className="bar">
        <span>₦ NGN</span>
        <small>COMFORT FOR EVERY BODY.</small>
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
          onClick={() => open("Search")}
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
          {panel === "Search" && (
            <>
              <input
                autoFocus
                type="search"
                aria-label="Search products"
                placeholder="Search products"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {results.length ? (
                <Cards items={results} />
              ) : (
                "No products found."
              )}
            </>
          )}
          {panel === "Wishlist" &&
            (wish.length ? (
              <Cards items={products.filter((p) => wish.includes(p.id))} />
            ) : (
              "Your wishlist is empty."
            ))}
          {panel === "Shopping bag" && (
            <>
              {Object.entries(bag).map(([key, n]) => {
                const [id, size] = key.split("-");
                const p = products[id];
                return (
                  <div key={key}>
                    <p>
                      {p.name} · {size}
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
                  <p>Preview only. Checkout is unavailable.</p>
                </>
              ) : (
                <div className="empty-bag">
                  <Image src="/empty-bag.jpg" width={240} height={240} alt="" unoptimized />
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
export function Buy({ id }) {
  const { wish, toggle, change } = useContext(Context);
  const sizes =
    products[id].category === "Socks"
      ? ["One size"]
      : ["S", "M", "L", "XL", "XXL"];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        change(id + "-" + e.currentTarget.elements.size.value, 1);
      }}
    >
      <label>
        Size
        <select name="size">
          {sizes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button className="cta">Add to bag</button>
      <button type="button" onClick={() => toggle(id)}>
        {wish.includes(id) ? "Remove from wishlist" : "Add to wishlist"}
      </button>
    </form>
  );
}
export function Hero() {
  const [i, set] = useState(0);
  const p = products[i];
  return (
    <section className="feature">
      <div className="intro">
        <small>INNERNOKYES　 /　 0{i + 1} OF 03</small>
        <h1>{["Boxer briefs", "The matching set", "Crew socks"][i]}</h1>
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
        <Photo p={p} />
      </Link>
    </section>
  );
}
export function Catalog() {
  const { shop, category } = useContext(Context);
  return (
    <section id="catalog">
      <div className="line">
        <h2>{category || "The collection"}</h2>
        <button onClick={() => shop()}>View all ↗</button>
      </div>
      <div id="grid">
        <Cards
          items={products.filter((p) => !category || p.category === category)}
        />
      </div>
    </section>
  );
}
