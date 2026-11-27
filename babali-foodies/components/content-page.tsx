import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function ContentPage({ eyebrow, title, lead, body, image, cta = "Start a conversation", href = "/contact", accent = "" }: { eyebrow: string; title: string; lead: string; body: string[]; image?: string; cta?: string; href?: string; accent?: string }) {
  return <><section className={`inner-hero ${accent}`}><div className="wrap inner-hero-inner"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{lead}</p></div></section><section className="content-band wrap"><div className="content-copy">{body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}<Link href={href} className="button button-dark">{cta} <ArrowUpRight size={16}/></Link></div>{image ? <div className="content-image" style={{ backgroundImage: `url(${image})` }} /> : <div className="content-art"><span className="content-art-mark">B.</span><span>FOOD WELLNESS · CULINARY TRAINING</span></div>}</section></>;
}
