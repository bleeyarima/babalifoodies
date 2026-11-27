"use client";

import { useState, type FormEvent } from "react";

export function ReservationForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Reservation request could not be submitted.");
      form.reset(); setMessage("Your reservation request has been received. It is pending confirmation by our team.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please call us to make your reservation."); }
    finally { setBusy(false); }
  }
  return <form className="form-card" onSubmit={submit}><span className="eyebrow">A PLACE AT THE TABLE</span><h2>Request a dining reservation.</h2><div className="form-grid"><label>Full name<input name="name" required autoComplete="name"/></label><label>Email<input name="email" type="email" required autoComplete="email"/></label><label>Phone<input name="phone" type="tel" required autoComplete="tel"/></label><label>Number of guests<select name="guestCount" defaultValue="2">{Array.from({length:12},(_,i)=><option key={i} value={i+1}>{i+1} {i===0?"guest":"guests"}</option>)}</select></label><label>Preferred date<input name="date" type="date" required min={new Date().toISOString().slice(0,10)}/></label><label>Preferred time<select name="time" required defaultValue=""><option value="" disabled>Select a time</option>{["12:00","13:00","14:00","17:00","18:00","19:00","20:00","21:00"].map(t=><option key={t}>{t}</option>)}</select></label><label className="full-field">Special requests<textarea name="notes" rows={3}/></label></div><p className="form-note">Submitting this form sends a request, not a confirmed booking. Our team will check availability and contact you.</p>{message?<p className="form-message" role="status">{message}</p>:null}<button disabled={busy} className="button button-dark">{busy?"Submitting…":"Request a table"}</button></form>;
}
