import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileTabBar from "@/components/MobileTabBar";
import SiteChrome from "@/components/SiteChrome";
import BagToast from "@/components/BagToast";
import HydrateStore from "@/lib/HydrateStore";

export const metadata = {
  title: "Hesma Collection — Anti-Tarnish Fine Jewellery",
  description: "Everyday fine jewellery, designed to last. Earrings, necklaces, bracelets, rings & watches.",
  icons: { icon: "/favicon.png" },
};

export const viewport = { themeColor: "#4A0D6B" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <HydrateStore />
        <SiteChrome><Navbar /></SiteChrome>
        <main className="flex-1">{children}</main>
        <SiteChrome><Footer /></SiteChrome>
        <BagToast />
        <MobileTabBar />
      </body>
    </html>
  );
}
