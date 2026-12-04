import { Heart, Sparkles } from "lucide-react";
export default function SiteFooter({tagline="Made for the moments worth remembering."}:{tagline?:string}){
 return <footer className="site-footer"><div className="site-footer-mark"><Heart size={13} fill="currentColor"/> rendezvous.</div><div className="site-footer-tagline">{tagline}</div><div className="site-footer-credit"><Sparkles size={10} style={{display:"inline",verticalAlign:"-1px",marginRight:5}}/>A creation by <strong>COREX AI</strong></div><div className="site-footer-copy">© 2026 COREX AI</div></footer>;
}
