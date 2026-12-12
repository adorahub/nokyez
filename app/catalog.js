export const products = [
  [
    "Core boxer briefs",
    15000,
    "Men",
    0,
    "Black boxer briefs with a contrasting white waistband and a close fit under jeans.",
  ],
  [
    "Ribbed crop tank",
    21000,
    "Women",
    1,
    "A white ribbed tank with a cropped hem and a scoop neck for layering.",
  ],
  [
    "Crew socks",
    8500,
    "Socks",
    2,
    "Ivory crew socks with a ribbed cuff to wear with trainers or loafers.",
  ],
  [
    "Flex sports bra",
    19000,
    "Women",
    3,
    "A black racerback sports bra with a wide underband and a scoop neckline.",
  ],
  [
    "Boxer briefs • 2 pack",
    27000,
    "Men",
    0,
    "Two pairs of black Core boxer briefs with contrasting white waistbands.",
  ],
  [
    "Crew socks • 3 pack",
    22000,
    "Socks",
    2,
    "Three pairs of ivory crew socks with tall ribbed cuffs.",
  ],
].map(([name, price, category, image, description], id) => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return {
    id,
    name,
    price,
    category,
    image: "/item" + image + ".webp",
    description,
    slug,
    url: "/products/" + slug,
  };
});
export const money = (n) => "₦" + n.toLocaleString("en-NG");
