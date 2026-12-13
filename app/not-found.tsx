import Link from "next/link";
import { Teachrex } from "@/components/Stationery";
export default function NotFound() {
  return <section className="notebook"><div className="container hero">
    <div className="intro"><div className="kicker">Error 404</div>
      <h1>Wrong<br/><span>classroom?</span></h1><p>We couldn’t find that page. Try the resource library to find your lesson.</p>
      <Link href="/resources" className="button button-primary">Find a resource</Link>
    </div><Teachrex/>
  </div></section>;
}
