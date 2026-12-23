import {headers} from "next/headers";
import "@fontsource/italiana/latin-400.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-600.css";
import { catalog } from "./db";
import "./shop.css";
export const dynamic = "force-dynamic";
import "./globals.css";
import "./front.css";
import "./motion.css";
import Store from "./store";
import { base, live } from "./seo";
export const metadata = {
  metadataBase: base,
  robots: { index: live, follow: true },
};
export default async function Layout({ children }) {
  const admin=(await headers()).get("x-nk-admin-document")==="1";
  return (
    <html lang="en-NG" data-scroll-behavior="smooth">
      <body>
        <Store {...(admin ? {products:[],settings:{}} : await catalog())}>{children}</Store>
      </body>
    </html>
  );
}
