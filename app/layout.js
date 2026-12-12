import { catalog } from "./db";
import "./shop.css";
export const dynamic = "force-dynamic";
import "./globals.css";
import Store from "./store";
import { base, live } from "./seo";
export const metadata = {
  metadataBase: base,
  robots: { index: live, follow: true },
};
export default function Layout({ children }) {
  return (
    <html lang="en-NG">
      <body>
        <Store {...catalog()}>{children}</Store>
      </body>
    </html>
  );
}
