export const products = [
  [
    "Black boxer briefs",
    "Men",
    "/boxers.jpg",
    1280,
    1170,
    "Black boxer briefs with a long leg and a contrasting white INNERNOKYES waistband.",
  ],
  [
    "Black bra and brief set",
    "Women",
    "/set.webp",
    1231,
    1277,
    "A black triangle bra with adjustable straps and matching briefs, finished with white INNERNOKYES bands.",
  ],
  [
    "White crew socks",
    "Socks",
    "/socks.jpg",
    1237,
    1272,
    "White ribbed crew socks with the black INNERNOKYES monogram and vertical lettering.",
  ],
].map(([name, category, image, width, height, description], id) => {
  const slug = name.toLowerCase().replaceAll(" ", "-");
  return {
    id,
    name,
    category,
    image,
    width,
    height,
    description,
    slug,
    url: "/products/" + slug,
  };
});
