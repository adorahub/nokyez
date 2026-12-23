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

export function adminTabs(role) {
  const base=tabsFor(role);
  const label=role==="owner"?"Administrators":role==="bootstrap"?"Owner setup":"My password";
  return [
    ...(["owner","admin"].includes(role)?["Dashboard","Visitors","Customers"]:[]),
    ...(base.includes("Orders")?["Orders","Delivery"]:[]),
    ...base.filter(t=>t!=="Orders"),label
  ];
}
