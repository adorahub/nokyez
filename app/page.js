import { Hero, Catalog } from "./store";
import { base, meta } from "./seo";
export const metadata = meta(
  "INNERNOKYES | Underwear & Socks in Nigeria",
  "Explore INNERNOKYES everyday essentials for men and women. Browse black boxer briefs, matching bra and brief sets, and white crew socks.",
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
            name: "INNERNOKYES",
            url: base.href,
          }),
        }}
      />
      <Hero />
      <Catalog />
      <section className="story" id="story">
        <small>01　 /　THE BRAND</small>
        <h2>What you wear first should feel like a second skin.</h2>
        <p>
          Our first collection pairs black underwear with crisp white bands. The
          same monogram runs down our white crew socks.
        </p>
      </section>
    </main>
  );
}
