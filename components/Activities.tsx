import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

export default function Activities(){
  return <div className="activities">
    <Link href="/tools/word-detective" className="activity case">
      <div className="case-art" aria-hidden="true"><i>A</i><i>B</i><i>?</i><Search size={100} strokeWidth={3}/></div>
      <div><h2>Word Detective</h2>
        <p>Use clues and letter hints to solve a new mystery word each day.</p>
        <strong>Play now <ArrowRight size={19}/></strong>
      </div>
    </Link>
    <Link href="/tools/calm-critters" className="activity forest">
      <div className="forest-art" aria-hidden="true"/>
      <div><h2>Calm Critters</h2>
        <p>Keep the classroom quiet and watch creatures appear in their world.</p>
        <strong>Explore worlds <ArrowRight size={19}/></strong>
      </div>
    </Link>
  </div>;
}
