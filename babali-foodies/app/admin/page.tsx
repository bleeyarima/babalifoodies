import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv, formatNaira } from "@/lib/utils";
import { AdminProductForm } from "@/components/admin-product-form";
import { publishProduct, approveProductHalal, updateReservationStatus, updateEnquiryStatus } from "@/app/admin/actions";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminPage() {
  if (!hasSupabaseEnv()) return <section className="verify-page wrap"><h1>Administration setup</h1><p>Connect Supabase and create an administrator account before accessing the dashboard.</p></section>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,full_name").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "owner") return <section className="verify-page wrap"><h1>Access restricted</h1><p>Your account does not have administrator permissions.</p><Link href="/account" className="button button-dark">Go to account</Link></section>;

  const admin = createAdminClient();
  const [productsResult, ordersResult, reservationsResult, enquiriesResult, productCountResult, orderCountResult] = await Promise.all([
    admin.from("products").select("id,name,category,price_kobo,halal_status,is_published,created_at").order("created_at", { ascending: false }).limit(25),
    admin.from("orders").select("id,customer_name,status,payment_status,total_kobo,created_at").order("created_at", { ascending: false }).limit(12),
    admin.from("reservations").select("id,name,email,phone,reservation_date,reservation_time,guest_count,status,created_at").order("created_at", { ascending: false }).limit(12),
    admin.from("enquiries").select("id,name,email,phone,subject,status,created_at").order("created_at", { ascending: false }).limit(12),
    admin.from("products").select("id", { count: "exact", head: true }),
    admin.from("orders").select("id", { count: "exact", head: true }),
  ]);
  const products = productsResult.data ?? [];
  const orders = ordersResult.data ?? [];
  const reservations = reservationsResult.data ?? [];
  const enquiries = enquiriesResult.data ?? [];

  return <section className="admin-page wrap">
    <div className="admin-top"><div><span className="eyebrow">BABALI MANAGEMENT</span><h1>Good day, {profile?.full_name || "Administrator"}.</h1><p>Product, order and customer enquiry overview.</p></div><Link href="/" className="text-link">View website ↗</Link></div>
    <div className="admin-stats">
      <div><span>Products</span><strong>{productCountResult.count ?? 0}</strong></div>
      <div><span>Orders</span><strong>{orderCountResult.count ?? 0}</strong></div>
      <div><span>Menu published</span><strong>{products.filter((p) => p.is_published).length}</strong></div>
      <div><span>Awaiting halal review</span><strong>{products.filter((p) => p.halal_status !== "approved").length}</strong></div>
      <div><span>Reservation requests</span><strong>{reservations.filter((r) => r.status === "pending").length}</strong></div>
      <div><span>New enquiries</span><strong>{enquiries.filter((e) => e.status === "new").length}</strong></div>
    </div>
    <div className="admin-columns">
      <div className="account-card"><h2>Menu products</h2>
        {products.length ? products.map((product) => <div className="admin-row admin-product-row" key={product.id}>
          <div><strong>{product.name}</strong><small>{product.category} · {product.halal_status} · {product.is_published ? "Published" : "Draft"}</small></div>
          <strong>{formatNaira(product.price_kobo)}</strong>
          {product.halal_status === "pending" ? <form action={approveProductHalal} className="admin-review-form"><input type="hidden" name="id" value={product.id}/><label className="review-attestation"><input type="checkbox" name="attestation" value="I have reviewed the product ingredients and supplier evidence against Babali's halal requirements." required/> I confirm the ingredient and supplier evidence has been reviewed.</label><button className="mini-button mini-button-review">Record halal review</button></form> : null}
          {product.halal_status === "approved" && !product.is_published ? <form action={publishProduct}><input type="hidden" name="id" value={product.id}/><button className="mini-button">Publish</button></form> : null}
        </div>) : <p>No products have been added yet.</p>}
      </div>
      <AdminProductForm/>
    </div>
    <div className="account-card admin-orders"><h2>Recent orders</h2>{orders.length ? orders.map((order) => <div className="admin-row" key={order.id}><span>{order.customer_name}</span><span>{order.status}</span><span>{order.payment_status}</span><strong>{formatNaira(order.total_kobo)}</strong></div>) : <p>No orders recorded yet.</p>}</div>
    <div className="admin-queue-grid">
      <div className="account-card"><h2>Dining reservation requests</h2>{reservations.length ? reservations.map((item) => <div className="queue-row" key={item.id}><div><strong>{item.name}</strong><small>{item.reservation_date} · {item.reservation_time} · {item.guest_count} guests</small><small>{item.phone} · {item.email}</small></div><form action={updateReservationStatus}><input type="hidden" name="id" value={item.id}/><select name="status" defaultValue={item.status} aria-label={`Reservation status for ${item.name}`}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="declined">Declined</option><option value="cancelled">Cancelled</option></select><button className="mini-button">Save</button></form></div>) : <p>No reservation requests yet.</p>}</div>
      <div className="account-card"><h2>Customer enquiries</h2>{enquiries.length ? enquiries.map((item) => <div className="queue-row" key={item.id}><div><strong>{item.name} · {item.subject}</strong><small>{item.phone} · {item.email}</small><small>{new Date(item.created_at).toLocaleString("en-NG")}</small></div><form action={updateEnquiryStatus}><input type="hidden" name="id" value={item.id}/><select name="status" defaultValue={item.status} aria-label={`Enquiry status for ${item.name}`}><option value="new">New</option><option value="reviewing">Reviewing</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select><button className="mini-button">Save</button></form></div>) : <p>No enquiries yet.</p>}</div>
    </div>
  </section>;
}
