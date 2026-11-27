"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your message could not be sent.");
      form.reset(); setMessage("Thank you. Your enquiry has been received.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again or contact us by phone."); }
    finally { setBusy(false); }
  }
  return <form className="form-card" onSubmit={submit}><span className="eyebrow">LET'S CONNECT</span><h2>Tell us what you have in mind.</h2><div className="form-grid"><label>Full name<input name="name" required autoComplete="name"/></label><label>Email address<input name="email" type="email" required autoComplete="email"/></label><label>Phone number<input name="phone" type="tel" required autoComplete="tel"/></label><label>I'm enquiring about<select name="subject" required defaultValue=""><option value="" disabled>Select a service</option><option>Restaurant / menu</option><option>Dining reservation</option><option>Event catering</option><option>Healthy fortified meals</option><option>Nutrition & wellness</option><option>Culinary training</option><option>Kitchen studio rental</option><option>Hospitality consulting</option><option>Partnership / collaboration</option><option>Other</option></select></label><label className="full-field">Message<textarea name="message" required rows={5}/></label><input name="website" className="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true"/></div>{message ? <p className="form-message" role="status">{message}</p> : null}<button disabled={busy} className="button button-dark">{busy ? "Sending…" : "Send enquiry"}</button></form>;
}
