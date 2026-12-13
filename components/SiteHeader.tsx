"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Gamepad2, Menu, X } from "lucide-react";

const links = [
  ["/", "Home"], ["/resources", "Resources"], ["/resources?type=printable", "Worksheets"], ["/tools", "Classroom tools"]
];
function CurrentLinks({close}:{close:()=>void}){
  const path=usePathname();
  const search=useSearchParams();
  const active=path==="/resources" && search.get("type")==="printable"?links[2][0]:path;
  return <Links active={active} close={close}/>;
}
function Links({active,close}:{active?:string;close:()=>void}){
  return links.map(([href,label])=><Link key={href} href={href} aria-current={active===href?"page":undefined} onClick={close}>{label}</Link>);
}
export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close=()=>setOpen(false);
  useEffect(()=>setOpen(false),[path]);
  return <header className="site-header" onKeyDown={e=>{
    if(open && e.key === "Escape"){setOpen(false);toggle.current?.focus();}
  }} onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}>
    <div className="container header-inner">
      <Link href="/" className="brand-link" aria-label="Teach Me a Lesson home" onClick={()=>setOpen(false)}>
        <img src="/brand/teach-me-a-lesson-logo.webp" alt="Teach Me a Lesson by We Are Elixir" width="400" height="200"/>
      </Link>
      <button ref={toggle} type="button" className="menu-toggle" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="site-links" onClick={()=>setOpen(!open)}>
        {open ? <X/> : <Menu/>}
      </button>
      <nav id="site-links" className={open?"site-nav expanded":"site-nav"} aria-label="Main navigation">
        <Suspense fallback={<Links close={close}/>}><CurrentLinks close={close}/></Suspense>
      </nav>
      <Link className="button button-primary play-link" href="/tools/word-detective" onClick={()=>setOpen(false)}>
        <Gamepad2 aria-hidden="true" size={23}/> <span>Word Detective</span>
      </Link>
    </div>
  </header>;
}
