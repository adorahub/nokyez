import { Hero, Range, Catalog } from "./store";
import { base, meta } from "./seo";
export const metadata = meta(
  "Nokyez | Underwear, Tanks & Socks in Nigeria",
  "Explore Nokyez everyday essentials for men and women. Browse boxer briefs, ribbed tanks, sports bras, crew socks and multipacks priced in naira.",
  "/",
);
export default function Home() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Nokyez",
            url: base.href,
          }),
        }}
      />
      <Hero />
      <section className="story" id="story">
        <small>01　 /　THE BRAND</small>
        <h2>What you wear first should feel like a second skin.</h2>
        <p>
          Nokyez starts with the pieces closest to you. Our collection pairs
          simple silhouettes with soft textures, from ribbed tanks to everyday
          briefs.
        </p>
      </section>
      <section className="range">
        <h2>Shop the Range</h2>
        <Range />
      </section>
      <section className="banner">
        <small>NOKYEZ　 /　 001</small>
        <h2>Down to the essentials.</h2>
        <Range discover />
      </section>
      <Catalog />
    </main>
  );
}
