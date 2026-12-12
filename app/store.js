"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { products, money } from "./catalog";
const Context = createContext(null);
const groups = ["Men", "Women", "Socks", ""];
function Photo({ p }) {
  return (
    <Image src={p.image} alt={p.name} width={627} height={627} unoptimized />
  );
}
function Cards({ items }) {
  const { close } = useContext(Context);
  return items.map((p) => (
    <Link className="card" href={p.url} key={p.id} onClick={close}>
      <Photo p={p} />
      {p.name}
      <br />
      {money(p.price)}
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
      setBag(JSON.parse(localStorage.nokBag || "{}"));
      setWish(JSON.parse(localStorage.nokWish || "[]"));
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
      localStorage.nokBag = JSON.stringify(next);
    } catch {}
    open("Shopping bag");
  }
  function toggle(id) {
    const next = wish.includes(id)
      ? wish.filter((x) => x !== id)
      : [...wish, id];
    setWish(next);
    try {
      localStorage.nokWish = JSON.stringify(next);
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
          NOKYEZ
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
          NOKYEZ
        </Link>
        <Link href="/#story">Our story</Link>
        <button onClick={() => open("Wishlist")}>Wishlist</button>
        <button onClick={() => open("Shopping bag")}>Shopping bag</button>
        <small>© 2026 NOKYEZ</small>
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
                      {money(p.price * n)}
                    </div>
                  </div>
                );
              })}
              {count ? (
                <>
                  <p>
                    Subtotal　
                    {money(
                      Object.entries(bag).reduce(
                        (sum, [k, n]) =>
                          sum + products[k.split("-")[0]].price * n,
                        0,
                      ),
                    )}
                  </p>
                  <p>Preview only. Checkout is unavailable.</p>
                </>
              ) : (
                "Your bag is empty."
              )}
              <button className="cta" onClick={() => shop()}>
                Continue shopping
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
  const { shop } = useContext(Context);
  return (
    <section className="hero">
      <small>NOKYEZ　 /　 0{i + 1} / 04</small>
      <h1>
        {["EVERYDAY", "CLEAN", "SOFT", "PURE"][i]}
        <br />
        <span>{["COMFORT", "LINES", "LAYERS", "COTTON"][i]}</span>
      </h1>
      <Image
        id="models"
        src="/campaign.webp"
        alt="Nokyez denim and white basics campaign"
        width={740}
        height={1110}
        unoptimized
        preload
        style={{
          transform:
            "translateX(-50%) " +
            ["", "scaleX(-1)", "scale(1.4)", "scale(-1.4,1.4)"][i],
        }}
      />
      <div className="bottom">
        <p>
          Soft cotton, clean lines and a fit that moves with you. Everyday
          underwear for him and her.
        </p>
        <div>
          <button className="cta" onClick={() => shop("Men")}>
            Shop men
          </button>{" "}
          <button className="cta light" onClick={() => shop("Women")}>
            Shop women
          </button>
        </div>
      </div>
      <div id="slides">
        {groups.map((g, j) => (
          <button
            key={g}
            aria-label={"Slide " + (j + 1)}
            className={i === j ? "active" : ""}
            onClick={() => set(j)}
          />
        ))}
      </div>
    </section>
  );
}
export function Range({ discover }) {
  const { shop } = useContext(Context);
  return discover ? (
    <button className="cta light" onClick={() => shop()}>
      Discover
    </button>
  ) : (
    <div id="tiles">
      {groups.map((g, i) => (
        <button key={g} className="card" onClick={() => shop(g)}>
          <Photo p={products[i]} />
          Shop {g || "all"} →
        </button>
      ))}
    </div>
  );
}
export function Catalog() {
  const { shop, category } = useContext(Context);
  const items = products.filter((p) => !category || p.category === category);
  return (
    <section id="catalog">
      <div className="line">
        <h2>{category || "For Him & Her"}</h2>
        <button onClick={() => shop()}>View all ↗</button>
      </div>
      <div id="grid">
        <Cards items={items.filter((p) => p.id < 4)} />
      </div>
      {items.some((p) => p.id >= 4) && (
        <>
          <h2>Combo Deals</h2>
          <div id="sets">
            <Cards items={items.filter((p) => p.id >= 4)} />
          </div>
        </>
      )}
    </section>
  );
}
