import { catalog } from "./db";
import Hero from "./runway";
import { Catalog } from "./store";
import { base, meta } from "./seo";
export const metadata = meta(
  "INNERNOKYES | Underwear & Socks in Nigeria",
  "Explore INNERNOKYES everyday essentials for men and women. Browse black boxer briefs, matching bra and brief sets, and white crew socks.",
  "/",
);
export default function Home() {
  const { settings } = catalog();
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
        <h2>{settings.headline}</h2>
        <p>{settings.story}</p>
      </section>
    </main>
  );
}
