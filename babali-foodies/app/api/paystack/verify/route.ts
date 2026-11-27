import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference");
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!reference || !secret) return NextResponse.json({ error: "Payment reference or payment configuration is missing." }, { status: 400 });
  try {
    const supabase = createAdminClient();
    const { data: order, error } = await supabase.from("orders").select("id,total_kobo,currency,payment_status").eq("payment_reference", reference).maybeSingle();
    if (error || !order) return NextResponse.json({ error: "Order not found for this payment reference." }, { status: 404 });
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
    const result = await response.json();
    const paid = response.ok && result.status && result.data?.status === "success" && result.data?.reference === reference && result.data?.amount === order.total_kobo && result.data?.currency === order.currency;
    if (paid && order.payment_status !== "paid") {
      const { error: updateError } = await supabase.from("orders").update({ payment_status: "paid", status: "received", paid_at: new Date().toISOString() }).eq("id", order.id);
      if (updateError) throw updateError;
    }
    return NextResponse.json({ paid: Boolean(paid), orderId: order.id });
  } catch (error) {
    console.error("Paystack verification error:", error);
    return NextResponse.json({ error: "Unable to verify payment at this time." }, { status: 500 });
  }
}
