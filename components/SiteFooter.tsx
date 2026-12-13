import Link from "next/link";
import { ArrowUpRight, Coffee } from "lucide-react";
export default function SiteFooter() {
  return <footer className="footer">
    <div className="container">
      <div className="footer-main">
        <div><Link href="/" className="footer-brand">Teach Me a Lesson</Link>
          <p>Free UK teaching resources from KS1 to GCSE.</p></div>
        <div className="footer-links">
          <Link href="/resources">Resource library</Link>
          <Link href="/tools">Classroom tools</Link>
          <Link href="/admin">Staff sign in</Link>
        </div>
        <a className="coffee" href="https://buymeacoffee.com/weareelixir" target="_blank" rel="noopener noreferrer">
          <Coffee size={19}/> Buy the Teacher a Coffee <ArrowUpRight size={16}/>
        </a>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} <a href="https://weareelixir.co.uk/" target="_blank" rel="noopener noreferrer">We Are Elixir</a></div>
    </div>
  </footer>;
}
