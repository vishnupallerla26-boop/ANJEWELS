import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./catalog.css";
import { StoreProvider } from "./components/StoreContext";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "ANJEWELS | Jewellery for every celebration",
  description:
    "Discover imitation, one-gram gold and bridal jewellery crafted for your special moments.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </StoreProvider>
      </body>
    </html>
  );
}
