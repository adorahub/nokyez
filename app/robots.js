import { base, live } from "./seo";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: live ? new URL("/sitemap.xml", base).href : undefined,
  };
}
