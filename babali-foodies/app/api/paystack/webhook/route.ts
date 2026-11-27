import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 401 });
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const suppliedBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  try {
    const event = JSON.parse(rawBody) as { event?: string; data?: { reference?: string } };
    if (event.event !== "charge.success" || !event.data?.reference) return NextResponse.json({ received: true });
    const supabase = createAdminClient();
    const { data: order } = await supabase.from("orders").select("id,total_kobo,currency,payment_status").eq("payment_reference", event.data.reference).maybeSingle();
    if (!order || order.payment_status === "paid") return NextResponse.json({ received: true });
    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(event.data.reference)}`, { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
    const verification = await verifyResponse.json();
    if (!verifyResponse.ok || verification.data?.status !== "success" || verification.data?.amount !== order.total_kobo || verification.data?.currency !== order.currency) return NextResponse.json({ error: "Transaction verification failed." }, { status: 400 });
    const { error } = await supabase.from("orders").update({ payment_status: "paid", status: "received", paid_at: new Date().toISOString() }).eq("id", order.id);
    if (error) throw error;
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paystack webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
