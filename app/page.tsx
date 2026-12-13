import Link from "next/link";
import { ArrowRight, Search, Star } from "lucide-react";
import { STAGES } from "@/lib/resources";
import { Sticker, Teachrex } from "@/components/Stationery";
import Activities from "@/components/Activities";

export default function HomePage(){
  return <>
    <section className="notebook">
      <div className="container hero">
        <div className="intro">
          <div className="kicker"><Star size={19} fill="#ffda56"/> Free UK teaching resources</div>
          <h1>What shall we<br/><span>learn today?
            <svg viewBox="0 0 470 24" aria-hidden="true"><path fill="#ffc42a" d="M1 17Q188-11 467 11L456 17Q215 6 5 24Z"/></svg>
          </span></h1>
          <p>Find worksheets, games and classroom tools for KS1 to GCSE. Free to use at school or at home.</p>
          <form className="find" action="/resources" role="search">
            <Search aria-hidden="true"/><input type="search" name="q" aria-label="Search resources" placeholder="Search a topic or subject"/>
            <button className="button button-primary" type="submit">Search</button>
          </form>
          <div className="quick"><b>Try</b>{["Maths","English","Science"].map(s=><Link href={"/resources?q="+s} key={s}>{s}</Link>)}</div>
        </div>
        <Teachrex/>
      </div>
    </section>
    <section className="container stages">
      <div className="row-title"><h2>Choose a key stage</h2><Link href="/resources">All resources <ArrowRight size={18}/></Link></div>
      <div className="stage-grid">{STAGES.map((s,i)=>
        <Link key={s.id} className="stage-card" href={"/resources?stage="+s.id}>
          <div><h3>{s.id}{i===3?" / GCSE":""}</h3><span>{s.years}</span></div>
          <Sticker kind={i}/><ArrowRight size={21}/>
        </Link>
      )}</div>
    </section>
    <section className="container play">
      <div className="row-title"><h2>In the classroom</h2><Link href="/tools">All tools <ArrowRight size={18}/></Link></div>
      <Activities/>
    </section>
  </>;
}
