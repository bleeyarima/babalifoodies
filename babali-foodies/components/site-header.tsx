"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Menu, X, ShoppingBag, ArrowUpRight } from "lucide-react";
import { navItems } from "@/lib/site";
import { useCart } from "@/components/cart-provider";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand-lockup" aria-label="Babali Foodies home">
          <Image src="/images/babali-official-logo.png" alt="Official Babali Foodies & Chefry Limited logo" width={96} height={96} priority className="brand-logo" />
          <span className="brand-caption"><strong>Babali Foodies</strong><small>BY ALMAT · ABUJA</small></span>
        </Link>
        <nav className={`desktop-nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
          {navItems.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          <Link href="/cart" className="cart-link" aria-label={`Shopping bag with ${count} items`}><ShoppingBag size={18}/><span>Bag</span><b>{count}</b></Link>
          <Link href="/menu" className="button button-gold header-order">Order Now</Link>
          <Link href="/reservations" className="button button-dark header-book">Book a table <ArrowUpRight size={15}/></Link>
          <button className="mobile-toggle" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        </div>
      </div>
    </header>
  );
}
