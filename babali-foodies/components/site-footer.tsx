import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main wrap">
        <div className="footer-brand"><span className="eyebrow eyebrow-light">FOOD WELLNESS · CULINARY TRAINING</span><h2>Rooted in heritage.<br/><em>Made for memorable moments.</em></h2><p>{site.description}</p></div>
        <div className="footer-column"><span className="footer-label">EXPLORE</span><Link href="/our-story">Our story</Link><Link href="/restaurant">The restaurant</Link><Link href="/menu">Menu</Link><Link href="/wellness">Food wellness</Link><Link href="/halal-promise">Our halal promise</Link><Link href="/academy">Culinary academy</Link></div>
        <div className="footer-column"><span className="footer-label">CONNECT</span><a href={`mailto:${site.email}`}>{site.email}</a>{site.phones.map((phone) => <a key={phone} href={`tel:${phone.replaceAll(" ", "")}`}>{phone}</a>)}<a href={site.instagram} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13}/></a></div>
        <div className="footer-column"><span className="footer-label">VISIT US</span>{site.address.map((line) => <span key={line}>{line}</span>)}<span>Abuja, Nigeria</span></div>
      </div>
      <div className="footer-bottom wrap"><span>© {new Date().getFullYear()} Babali Foodies by Almat. All rights reserved.</span><span>Halal-led Nigerian hospitality · Abuja</span></div>
    </footer>
  );
}
