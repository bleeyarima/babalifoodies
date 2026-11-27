import type { Metadata } from "next";
import { CartPage } from "@/components/cart-page";
export const metadata: Metadata = { title: "Your Bag" };
export default function CartRoute(){return <section className="cart-section wrap"><span className="eyebrow">ORDER ONLINE</span><h1>Your Babali bag.</h1><CartPage/></section>;}
