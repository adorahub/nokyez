export const fields = {
  "Product spotlight": {
    spotlightTitle: "In focus",
    spotlightAction: "Shop now",
  },
  "Header & navigation": {
    brand: "INNERNOKYES",
    shop: "Shop",
    men: "Men",
    women: "Women",
    socks: "Socks",
    all: "All",
    search: "Search products here",
    currency: "₦ NGN",
    locale: "🇳🇬 English",
  },
  Hero: {
    heading: "TRY THE LOOK",
    edition: "INNERNOKYES / COLLECTION 01",
    panelTitle: "Shop the look",
    viewLook: "View look",
    allLooks: "All looks",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    totalLabel: "Look total",
    addLook: "Add look to bag",
    shopAll: "Shop all essentials",
    interval: 3200,
    sky: "#262e3c",
    floor: "#aeb4b8",
  },
  "Moving headline": {
    ticker:
      "Everyday confidence · Premium fabrics · For him & her · INNERNOKYES ·",
    speed: 58,
    fontSize: 50,
  },
  Campaign: {
    issue: "INNERNOKYES / 001",
    campaignTitle: "Feel confident in what you wear underneath.",
    discover: "Discover",
    destination: "/search",
    background: "#817e74",
  },
  "Product rows": {
    collection: "For Him & Her",
    combos: "Wear together",
    viewAll: "View all",
    pairAction: "Shop the pair",
  },
  "Brand story": { storyLabel: "01 / THE BRAND" },
  Footer: {
    footerMenu: "Explore",
    storyLink: "Our story",
    account: "My account",
    favorites: "Wishlist",
    bagLabel: "Shopping bag",
    socialInstagram: "",
    socialX: "",
    newsTitle: "Newsletter",
    newsCopy: "Sign up for new arrivals and collection updates.",
    consent: "I agree to receive marketing emails and special offers.",
    copyright: "© 2026 INNERNOKYES. All rights reserved.",
    payments: "CARD · TRANSFER · USSD",
  },
};
export const blocks = [
  "Hero",
  "Moving headline",
  "Campaign",
  "Product rows",
  "Product spotlight",
  "Brand story",
  "Benefits",
];
export const defaults = {
  picks: [{ product: 0 }],
  ...Object.assign({}, ...Object.values(fields)),
  logo: "/innernokyes.webp",
  campaign: "/campaign.webp",
  sections: blocks.map((name) => ({ name, show: true })),
  models: [
    "Core essentials",
    "The matching set",
    "Off duty",
    "Denim days",
    "Track club",
    "After hours",
  ].map((title, i) => ({
    title,
    src: "/look-" + i + ".webp",
    alt: [
      "White vest with branded boxer waistband above denim shorts",
      "Black bra and matching waistband styled with track pants",
      "Black tee and grey shorts",
      "Denim shorts and crew socks",
      "Red tee and white socks",
      "Varsity jacket and white socks",
    ][i],
    product: Math.min(2, i),
    extra: i < 2 ? 2 : -1,
    focus: i < 2 ? "body" : "feet",
    visible: true,
  })),
  pairs: [
    { product: 0, extra: 2, title: "Boxer briefs + socks" },
    { product: 1, extra: 2, title: "Matching set + socks" },
  ],
  benefits: [
    ["Everyday essentials", "Simple pieces for everyday wear."],
    ["Find your fit", "Check the size guide on each item."],
    ["Delivery options", "Choose standard or express delivery."],
    ["Shop your way", "Save favourites to your wishlist."],
  ].map(([title, copy]) => ({ title, copy })),
};
export function home(settings) {
  const h = { ...defaults, picks: [], ...settings.home };
  if (!h.sections.some((s) => s.name === "Product spotlight"))
    h.sections = [...h.sections, { name: "Product spotlight", show: true }];
  return h;
}
