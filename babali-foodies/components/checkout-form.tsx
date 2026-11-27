"use client";

import { useState, type FormEvent } from "react";
import { useCart } from "@/components/cart-provider";
import { formatNaira } from "@/lib/utils";

export function CheckoutForm() {
  const { lines, subtotal, clear } = useCart();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", fulfilment: "pickup", address: "", deliveryZone: "", notes: "" });
  function update(field: keyof typeof form, value: string) { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    if (!lines.length) { setMessage("Your bag is empty."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Checkout could not be started.");
      if (result.authorizationUrl) { window.location.assign(result.authorizationUrl); return; }
      clear(); setMessage("Your order request has been received. Our team will contact you to confirm the next step.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  if (!lines.length) return <div className="notice-card"><h2>No items in your bag</h2><p>Add an approved menu item before checkout.</p><a className="button button-dark" href="/menu">Return to menu</a></div>;
  return <div className="checkout-layout"><form className="form-card" onSubmit={submit}><span className="eyebrow">YOUR DETAILS</span><h2>Where should we reach you?</h2><div className="form-grid"><label>Full name<input required value={form.name} onChange={(e) => update("name", e.target.value)} autoComplete="name"/></label><label>Email address<input required type="email" value={form.email} onChange={(e) => update("email", e.target.value)} autoComplete="email"/></label><label>Phone number<input required type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} autoComplete="tel"/></label><label>Fulfilment<select value={form.fulfilment} onChange={(e) => update("fulfilment", e.target.value)}><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>{form.fulfilment === "delivery" ? <><label className="full-field">Delivery address<textarea required value={form.address} onChange={(e) => update("address", e.target.value)} rows={3}/></label><label className="full-field">Delivery area / zone<input required value={form.deliveryZone} onChange={(e) => update("deliveryZone", e.target.value)} placeholder="Enter your area in Abuja"/></label></> : null}<label className="full-field">Order notes (optional)<textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} rows={3} placeholder="Allergies or special requests. We will confirm availability."/></label></div><p className="form-note">Please share allergies and dietary requirements. Our team will confirm any special preparation request.</p>{message ? <p className="form-message" role="status">{message}</p> : null}<button className="button button-dark button-full" disabled={busy}>{busy ? "Processing…" : "Continue to secure payment"}</button></form><aside className="cart-summary"><span className="eyebrow">ORDER SUMMARY</span><h2>Your selection</h2>{lines.map(({ product, quantity }) => <div className="summary-row" key={product.id}><span>{product.name} × {quantity}</span><strong>{formatNaira(product.price_kobo * quantity)}</strong></div>)}<div className="summary-row summary-total"><span>Subtotal</span><strong>{formatNaira(subtotal)}</strong></div><p>Delivery fees are based on configured delivery zones. If your area is not set up, the team will contact you before payment is collected.</p></aside></div>;
}
