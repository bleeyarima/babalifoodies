"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatNaira } from "@/lib/utils";

export function CartPage() {
  const { lines, subtotal, setQuantity, remove } = useCart();
  if (!lines.length) return <div className="empty-cart"><span className="eyebrow">YOUR BAG</span><h1>Your table is waiting.</h1><p>Your bag is currently empty. Explore the menu once our approved selections are available.</p><Link className="button button-dark" href="/menu">Explore the menu</Link></div>;
  return <div className="cart-layout"><div className="cart-lines">{lines.map(({ product, quantity }) => <div className="cart-line" key={product.id}><div className="cart-line-image" style={product.image_url ? { backgroundImage: `url(${product.image_url})` } : undefined}/><div className="cart-line-info"><span className="product-category">{product.category}</span><h3>{product.name}</h3><strong>{formatNaira(product.price_kobo)}</strong></div><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => setQuantity(product.id, quantity - 1)}><Minus size={14}/></button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => setQuantity(product.id, quantity + 1)}><Plus size={14}/></button></div><button className="icon-button" aria-label={`Remove ${product.name}`} onClick={() => remove(product.id)}><Trash2 size={17}/></button></div>)}</div><aside className="cart-summary"><span className="eyebrow">ORDER SUMMARY</span><h2>Your selection</h2><div className="summary-row"><span>Subtotal</span><strong>{formatNaira(subtotal)}</strong></div><p>Delivery charges, if applicable, are confirmed against your selected delivery area before payment.</p><Link className="button button-dark button-full" href="/checkout">Continue to checkout</Link><Link className="text-link" href="/menu">Continue exploring</Link></aside></div>;
}
