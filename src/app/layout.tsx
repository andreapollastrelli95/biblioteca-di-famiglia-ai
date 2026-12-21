import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "./style.css";
export const metadata: Metadata = {
  title: "La Biblioteca di Famiglia AI",
  description: "Il sapere di oggi, da condividere domani.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Biblioteca",
    statusBarStyle: "default",
  },
  icons: { icon: "/icon-192.png", apple: "/icon-180.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#12372a",
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
