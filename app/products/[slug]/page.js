import "./detail.css";

import { notFound } from "next/navigation";
import { catalog } from "../../db";
import { base, meta } from "../../seo";
import Detail from "./detail";
async function lookup(params) {
  const { slug } = await params;
  return (await catalog()).products.find((p) => p.slug === slug) || notFound();
}
export async function generateMetadata({ params }) {
  const p = await lookup(params);
  return meta(p.name + " | INNERNOKYES", p.description, p.url, p.image);
}
export default async function Product({ params }) {
  const p = await lookup(params);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    url: new URL(p.url, base).href,
    image: new URL(p.image, base).href,
    brand: { "@type": "Brand", name: "INNERNOKYES" },
  };
  return (
    <main className="pdp">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
      <Detail key={p.id} p={p} />
    </main>
  );
}
