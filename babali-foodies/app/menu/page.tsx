import type { Metadata } from "next";
import { MenuBrowser } from "@/components/menu-browser";
import { getPublishedProducts } from "@/lib/data";
import { SectionHeading } from "@/components/section-heading";
export const metadata: Metadata = { title: "Menu | Halal Nigerian Cuisine" };
export default async function MenuPage() { const products = await getPublishedProducts(); return <><section className="inner-hero"><div className="wrap inner-hero-inner"><span className="eyebrow">THE BABALI MENU · ABUJA</span><h1>A journey through<br/><em>Nigerian flavours.</em></h1><p>From heritage dishes to contemporary creations, discover a menu shaped by Nigeria and guided by our halal food commitment.</p></div></section><section className="menu-page-section wrap"><SectionHeading eyebrow="EXPLORE THE MENU" title="A place for familiar favourites and new discoveries." text="Only products approved for ingredients, halal sourcing and preparation are published for online ordering."/><MenuBrowser products={products}/></section></>; }
