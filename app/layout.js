import "@fontsource/italiana/latin-400.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-600.css";
import { catalog } from "./db";
import "./shop.css";
export const dynamic = "force-dynamic";
import "./globals.css";
import "./front.css";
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
        <Store {...catalog()}>
          {process.env.VERCEL === "1" && (
            <div
              style={{
                textAlign: "center",
                padding: 8,
                background: "#f6f5f2",
                fontSize: 12,
              }}
            >
              Demo store · Use sample details only. Accounts, orders and edits
              may reset.
            </div>
          )}
          {children}
        </Store>
      </body>
    </html>
  );
}
