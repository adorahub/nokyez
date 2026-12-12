import { products } from "./catalog";
import { base } from "./seo";
export default function sitemap() {
  return ["/", ...products.map((p) => p.url)].map((path) => ({
    url: new URL(path, base).href,
  }));
}
