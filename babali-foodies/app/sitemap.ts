import type { MetadataRoute } from "next";
const paths = ["", "/our-story", "/restaurant", "/menu", "/reservations", "/experiences", "/catering", "/wellness", "/academy", "/kitchen-studio", "/consulting", "/partnerships", "/journal", "/halal-promise", "/contact"];
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://babalibyalmat.com";
  return paths.map((path) => ({ url: `${base.replace(/\/$/, "")}${path}`, changeFrequency: "monthly", priority: path === "" ? 1 : 0.7 }));
}
