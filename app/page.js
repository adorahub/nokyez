import { Front } from "./front";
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
      <Front />
    </main>
  );
}
