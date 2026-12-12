import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { catalog } from "../../db";
import { base, meta } from "../../seo";
import { Buy } from "../../store";
async function lookup(params) {
  const { slug } = await params;
  return catalog().products.find((p) => p.slug === slug) || notFound();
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
    <main className="product">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
      <Image
        src={p.image}
        alt={p.name}
        width={p.width}
        height={p.height}
        unoptimized
      />
      <div>
        <Link href="/search">← Shop all</Link>
        <h1>{p.name}</h1>
        <p>{p.description}</p>
        <p>
          {new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
          }).format(p.price)}
        </p>
        <Buy key={p.id} p={p} />
      </div>
    </main>
  );
}
