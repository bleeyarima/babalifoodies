"use client";

import { useMemo, useState } from "react";
import { Search, ShoppingBag, ShieldCheck } from "lucide-react";
import type { MenuProduct } from "@/lib/data";
import { menuCategories } from "@/lib/menu-categories";
import { formatNaira } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";

export function MenuBrowser({ products }: { products: MenuProduct[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const { add } = useCart();
  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map((item) => item.category)))], [products]);
  const filtered = products.filter((item) => (category === "All" || item.category === category) && `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="menu-browser">
    <div className="menu-toolbar"><label className="search-box"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the menu" aria-label="Search menu"/></label><div className="menu-filters">{categories.map((item) => <button key={item} className={category === item ? "filter-chip active" : "filter-chip"} onClick={() => setCategory(item)}>{item}</button>)}</div></div>
    {products.length === 0 ? <div className="empty-menu"><div className="empty-icon"><ShoppingBag size={24}/></div><span className="eyebrow">A MENU TAKING SHAPE</span><h3>Our kitchen is preparing the menu.</h3><p>We are curating a thoughtful selection of Nigerian favourites and contemporary halal dishes. Approved menu items, ingredients, prices and availability will appear here once confirmed by our team.</p><div className="menu-category-grid">{menuCategories.map((item) => <div className="menu-category-card" key={item.name}><span>{item.name}</span><p>{item.description}</p></div>)}</div><a className="button button-dark" href="/contact">Enquire about the menu</a><p className="tiny-note"><ShieldCheck size={14}/> Only products approved for halal ingredients and sourcing can be published for ordering.</p></div> : filtered.length === 0 ? <p className="empty-state">No menu items match that search.</p> : <div className="product-grid">{filtered.map((product) => <article className="product-card" key={product.id}><div className="product-image" style={product.image_url ? { backgroundImage: `url(${product.image_url})` } : undefined}><span className="halal-pill"><ShieldCheck size={13}/> Halal approved</span></div><div className="product-copy"><span className="product-category">{product.category}</span><h3>{product.name}</h3><p>{product.description}</p><div className="product-buy"><strong>{formatNaira(product.price_kobo)}</strong><button className="add-button" onClick={() => add(product)}>Add to bag <ShoppingBag size={15}/></button></div></div></article>)}</div>}
  </div>;
}
