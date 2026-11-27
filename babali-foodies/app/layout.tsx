import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: { default: "Babali Foodies by Almat | Food Wellness & Culinary Training", template: "%s | Babali Foodies by Almat" },
  description: "Discover Nigerian culinary heritage, halal dining, event catering, culinary training and food wellness with Babali Foodies by Almat in Abuja.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  openGraph: { title: "Babali Foodies by Almat", description: "Food Wellness. Culinary Training.", type: "website", locale: "en_NG" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body><CartProvider><SiteHeader/><main>{children}</main><SiteFooter/></CartProvider></body></html>;
}
