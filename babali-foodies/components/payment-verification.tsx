"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";

export function PaymentVerification({ reference }: { reference: string | null }) {
  const [state, setState] = useState("Verifying your payment securely…");
  const { clear } = useCart();
  useEffect(() => {
    if (!reference) { setState("No payment reference was provided."); return; }
    fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Payment could not be verified.");
        if (data.paid) clear();
        setState(data.paid ? "Payment confirmed. Thank you — your order has been received." : "Payment is still being confirmed. Please contact Babali with your payment reference.");
      })
      .catch((error: unknown) => setState(error instanceof Error ? error.message : "Payment verification failed."));
  }, [reference, clear]);
  return <section className="verify-page wrap"><span className="eyebrow">PAYMENT STATUS</span><h1>Thank you.</h1><p>{state}</p>{reference ? <p className="reference-line">Reference: {reference}</p> : null}<Link className="button button-dark" href="/">Return home</Link></section>;
}
