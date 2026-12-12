import { catalog } from "./db";
export const dynamic = "force-dynamic";
import { base } from "./seo";
export default function sitemap() {
  return ["/", ...catalog().products.map((p) => p.url)].map((path) => ({
    url: new URL(path, base).href,
  }));
}
