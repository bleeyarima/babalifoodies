import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createSessionClient } from "@/lib/supabase/server";

const Schema = z.object({
  name: z.string().min(2).max(100), email: z.string().email().max(254), phone: z.string().min(7).max(30),
  fulfilment: z.enum(["pickup", "delivery"]), address: z.string().max(500).optional(), deliveryZone: z.string().max(120).optional(), notes: z.string().max(1000).optional(),
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(30),
});

export async function POST(request: Request) {
  try {
    const body = Schema.safeParse(await request.json());
    if (!body.success) return NextResponse.json({ error: "Please check your checkout details." }, { status: 400 });
    const input = body.data;
    const supabase = createAdminClient();
    let userId: string | null = null;
    try { const sessionClient = await createSessionClient(); const { data: { user } } = await sessionClient.auth.getUser(); userId = user?.id ?? null; } catch { /* Guest checkout remains available. */ }
    const ids = [...new Set(input.items.map((item) => item.productId))];
    const { data: products, error: productsError } = await supabase.from("products").select("id,name,price_kobo,halal_status,is_published").in("id", ids);
    if (productsError) throw new Error("Could not validate the menu. Please try again.");
    if (!products || products.length !== ids.length || products.some((p) => !p.is_published || p.halal_status !== "approved")) return NextResponse.json({ error: "One or more items are no longer available for ordering." }, { status: 400 });
    const productMap = new Map(products.map((product) => [product.id, product]));
    const orderLines = input.items.map((item) => { const product = productMap.get(item.productId)!; return { product_id: product.id, product_name: product.name, quantity: item.quantity, unit_price_kobo: product.price_kobo, line_total_kobo: product.price_kobo * item.quantity }; });
    let deliveryFee = 0;
    let deliveryZoneId: string | null = null;
    if (input.fulfilment === "delivery") {
      if (!input.address || !input.deliveryZone) return NextResponse.json({ error: "Enter a delivery address and area." }, { status: 400 });
      const { data: zone } = await supabase.from("delivery_zones").select("id,fee_kobo").eq("zone_name", input.deliveryZone.trim()).eq("is_active", true).maybeSingle();
      if (!zone) return NextResponse.json({ error: "Delivery is not yet configured for that area. Please contact Babali to confirm availability and charges." }, { status: 400 });
      deliveryFee = zone.fee_kobo; deliveryZoneId = zone.id;
    }
    const total = orderLines.reduce((sum, line) => sum + line.line_total_kobo, 0) + deliveryFee;
    if (!Number.isSafeInteger(total) || total <= 0) return NextResponse.json({ error: "The order total is invalid." }, { status: 400 });
    const { data: order, error: orderError } = await supabase.from("orders").insert({ user_id: userId, customer_name: input.name, email: input.email, phone: input.phone, fulfilment: input.fulfilment, delivery_address: input.address || null, delivery_zone_id: deliveryZoneId, delivery_fee_kobo: deliveryFee, notes: input.notes || null, subtotal_kobo: total - deliveryFee, total_kobo: total, status: "awaiting_payment", payment_status: "pending", currency: "NGN" }).select("id").single();
    if (orderError || !order) throw new Error("Unable to create the order. Please try again.");
    const { error: lineError } = await supabase.from("order_items").insert(orderLines.map((line) => ({ ...line, order_id: order.id })));
    if (lineError) { await supabase.from("orders").delete().eq("id", order.id); throw new Error("Unable to save the order items."); }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      // Keep the request as an enquiry; no payment is claimed or collected without a configured merchant key.
      await supabase.from("orders").update({ status: "pending_confirmation" }).eq("id", order.id);
      return NextResponse.json({ orderId: order.id, message: "Order request received. The team will contact you to confirm the payment process." });
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", { method: "POST", headers: { Authorization: `Bearer ${paystackSecret}`, "Content-Type": "application/json" }, body: JSON.stringify({ email: input.email, amount: total, currency: "NGN", callback_url: `${siteUrl}/checkout/verify`, metadata: { order_id: order.id, customer_name: input.name } }), cache: "no-store" });
    const paystack = await paystackResponse.json();
    if (!paystackResponse.ok || !paystack.status || !paystack.data?.authorization_url || !paystack.data?.reference) throw new Error(paystack.message || "Payment initialization failed.");
    const { error: updateError } = await supabase.from("orders").update({ payment_reference: paystack.data.reference }).eq("id", order.id);
    if (updateError) throw new Error("Payment reference could not be saved. Contact support before retrying.");
    return NextResponse.json({ orderId: order.id, authorizationUrl: paystack.data.authorization_url });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Checkout failed." }, { status: 500 });
  }
}
