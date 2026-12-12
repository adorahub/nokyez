const domain =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL);
export const base = new URL(domain || "http://localhost:3000");
export const live =
  Boolean(domain) &&
  process.env.VERCEL_ENV !== "preview" &&
  base.protocol === "https:";
export function meta(title, description, path, image = "/innernokyes.webp") {
  const images = [{ url: image, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "INNERNOKYES",
      type: "website",
      locale: "en_NG",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
