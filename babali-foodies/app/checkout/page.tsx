import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
export const metadata: Metadata = { title: "Checkout" };
export default function CheckoutPage(){return <section className="cart-section wrap"><span className="eyebrow">A FEW DETAILS</span><h1>Let's complete<br/><em>your order.</em></h1><CheckoutForm/></section>;}
