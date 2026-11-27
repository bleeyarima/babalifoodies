import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/utils";

export type MenuProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price_kobo: number;
  image_url: string | null;
  is_featured: boolean;
  halal_status: "approved";
};

export async function getPublishedProducts(): Promise<MenuProduct[]> {
  if (!hasSupabaseEnv()) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select("id,name,slug,description,category,price_kobo,image_url,is_featured,halal_status")
      .eq("is_published", true)
      .eq("halal_status", "approved")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) { console.error("Product query failed:", error.message); return []; }
    return (data ?? []) as MenuProduct[];
  } catch (error) {
    console.error("Unable to load products:", error);
    return [];
  }
}
