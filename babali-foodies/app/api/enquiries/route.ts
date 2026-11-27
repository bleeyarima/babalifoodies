import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
const Schema = z.object({ name: z.string().min(2).max(100), email: z.string().email().max(254), phone: z.string().min(7).max(30), subject: z.string().min(2).max(100), message: z.string().min(5).max(3000), website: z.string().optional() });
export async function POST(request: Request) {
  try {
    const parsed = Schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Please complete the required fields." }, { status: 400 });
    if (parsed.data.website) return NextResponse.json({ success: true });
    const supabase = createAdminClient();
    const { error } = await supabase.from("enquiries").insert({ name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone, subject: parsed.data.subject, message: parsed.data.message, status: "new" });
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Enquiry error:", error);
    return NextResponse.json({ error: "We could not save your enquiry. Please contact Babali directly by phone or email." }, { status: 500 });
  }
}
