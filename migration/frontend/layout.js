import "@fontsource/italiana/latin-400.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-600.css";
import "./shop.css";
import "./globals.css";
import "./front.css";
import "./motion.css";
import "./products/[slug]/detail.css";
import {Suspense} from "react";
export default function Layout({children}){
 return <html lang="en-NG"><body><Suspense fallback={<p role="status">Loading…</p>}>{children}</Suspense></body></html>;
}
