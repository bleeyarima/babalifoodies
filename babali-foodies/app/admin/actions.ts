"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ProductSchema = z.object({ name: z.string().min(2).max(100), slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/), description: z.string().min(10).max(600), category: z.string().min(2).max(80), price: z.coerce.number().positive().max(10000000), image_url: z.union([z.string().url(), z.literal("")]).optional(), ingredients: z.string().max(1500).optional(), supplier_reference: z.string().max(150).optional() });

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "owner") throw new Error("Administrator permission required.");
  return user;
}

export async function createProduct(formData: FormData) {
  await requireAdmin();
  const parsed = ProductSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Check the product details." };
  const admin = createAdminClient();
  const { error } = await admin.from("products").insert({
    name: parsed.data.name, slug: parsed.data.slug, description: parsed.data.description,
    category: parsed.data.category, price_kobo: Math.round(parsed.data.price * 100),
    image_url: parsed.data.image_url || null, halal_status: "pending", is_published: false,
    ingredients: (parsed.data.ingredients || "").split(",").map((item) => item.trim()).filter(Boolean),
    supplier_reference: parsed.data.supplier_reference || null,
    is_featured: false,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin"); revalidatePath("/menu");
  return { success: "Draft product saved. Complete halal review and approve it before publishing." };
}

export async function approveProductHalal(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id") || "");
  const attestation = String(formData.get("attestation") || "");
  if (!id || attestation !== "I have reviewed the product ingredients and supplier evidence against Babali's halal requirements.") return { error: "The halal review attestation is required." };
  const admin = createAdminClient();
  const { data: product, error: productError } = await admin.from("products").select("id,ingredients,supplier_reference").eq("id", id).single();
  if (productError || !product) return { error: "Product not found." };
  if (!product.ingredients?.length || !product.supplier_reference) return { error: "Add the complete ingredient list and supplier evidence reference before approval." };
  const { error } = await admin.from("products").update({ halal_status: "approved", halal_reviewed_by: user.id, halal_reviewed_at: new Date().toISOString() }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin"); revalidatePath("/menu");
  return { success: "Halal review recorded. The product can now be published after final owner review." };
}

export async function publishProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return { error: "Product ID is required." };
  const admin = createAdminClient();
  const { data, error } = await admin.from("products").select("halal_status").eq("id", id).single();
  if (error) return { error: error.message };
  if (data.halal_status !== "approved") return { error: "Only halal-approved products can be published." };
  const result = await admin.from("products").update({ is_published: true }).eq("id", id);
  if (result.error) return { error: result.error.message };
  revalidatePath("/admin"); revalidatePath("/menu");
  return { success: "Product published." };
}

export async function updateReservationStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["pending", "confirmed", "declined", "cancelled"].includes(status)) return { error: "Invalid reservation update." };
  const admin = createAdminClient();
  const { error } = await admin.from("reservations").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { success: "Reservation status updated." };
}

export async function updateEnquiryStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["new", "reviewing", "contacted", "closed"].includes(status)) return { error: "Invalid enquiry update." };
  const admin = createAdminClient();
  const { error } = await admin.from("enquiries").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { success: "Enquiry status updated." };
}
