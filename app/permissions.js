export const roles = {
  admin: "Admin",
  inventory: "Inventory manager",
  orders: "Order manager",
  content: "Content manager",
};
const permissions = {
  Products: ["product", "delete"],
  "Homepage editor": ["homepage", "homepage-image"],
  "Homepage & fees": ["settings"],
  Orders: ["status"],
};
export function tabsFor(role) {
  if (role === "owner" || role === "admin") return Object.keys(permissions);
  if (role === "inventory") return ["Products"];
  if (role === "content") return ["Homepage editor"];
  if (role === "orders") return ["Orders"];
  return [];
}
export function allowed(role, action) {
  return tabsFor(role).some((tab) => permissions[tab].includes(action));
}
