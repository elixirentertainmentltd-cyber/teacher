// Small hand-drawn motifs used on the exercise book pages.
export function Sticker({kind}:{kind:number}) {
  return <svg aria-hidden="true" className="sticker" viewBox="0 0 100 100" fill="none" stroke="#152451" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    {kind===0 && <g transform="rotate(33 50 50)">
      <rect x="34" y="5" width="32" height="30" rx="9" fill="#ff829e"/>
      <path d="M34 26h32v46L50 96 34 72Z" fill="#ffd964"/>
      <path d="M54 27h11v44H54Z" fill="#ff952f" stroke="none"/>
      <path d="M34 71l8-3 8 4 8-4 8 3-16 25Z" fill="#ffe5c8"/>
      <path d="M44 85h12l-6 11Z" fill="#152451"/>
      <path d="M43 36v22" stroke="white"/><rect x="31" y="20" width="38" height="10" rx="3" fill="#96c9ff"/>
    </g>}
    {kind===1 && <g transform="rotate(-14 50 50)">
      <path d="M10 24q20-7 40 5 20-12 40-5v59q-24-4-40 6-16-10-40-6Z" fill="#4175ee"/>
      <path d="M15 15q19-6 35 6 16-12 35-6v58q-18-5-35 7-17-12-35-7Z" fill="#fff"/>
      <path d="M50 21v58M24 30l15 3m-15 8 15 3m-15 8 15 3m21-14 15-3M60 52l15-3" />
      <path d="M62 16V8h14v23l-7-4-7 6Z" fill="#ff7675"/>
    </g>}
    {kind===2 && <g transform="rotate(13 50 50)">
      <path d="M37 22h26v24l21 32q6 12-10 12H26q-16 0-10-12l21-32Z" fill="#fff"/>
      <path d="M28 59q10 6 22 1t21-2l13 20q6 12-10 12H26q-16 0-10-12Z" fill="#59dfba"/>
      <rect x="32" y="16" width="36" height="10" rx="5" fill="#b7dcff"/>
      <path d="M34 75h1m10 5h1m12-10h1M37 38h9" strokeWidth="5"/>
      <circle cx="77" cy="11" r="6" fill="#ffdf52"/><circle cx="19" cy="32" r="5" fill="#ff8c9d"/>
    </g>}
    {kind===3 && <g transform="rotate(38 50 50)">
      <path d="M35 51Q11 59 18 87l23-16h18l23 16q7-28-17-36" fill="#fc6684"/>
      <path d="M34 72Q22 26 50 4q28 22 16 68Z" fill="white"/>
      <path d="M35 24Q40 12 50 4q10 8 15 20Z" fill="#fc6684"/>
      <circle cx="50" cy="43" r="10" fill="#70c6ff"/>
      <path d="M42 78q0 8 8 18 8-10 8-18Z" fill="#ffc125"/>
    </g>}
  </svg>;
}

function Star({x,y,size,fill}:{x:number;y:number;size:number;fill:string}){
  return <path className="twinkle" transform={`translate(${x} ${y}) scale(${size})`} d="M0-22Q2-2 19 0 2 2 0 22-3 2-19 0-2-2 0-22Z" fill={fill} stroke="#18274f" strokeWidth="3"/>;
}

export function Teachrex() {
  return <div className="teachrex">
    <svg className="doodles" aria-hidden="true" viewBox="0 0 540 470" strokeLinecap="round" strokeLinejoin="round">
      <path fill="#ffda56" d="M132 104C197 39 335 35 399 100S518 306 408 390 180 472 97 361 67 169 132 104Z"/>
      <path stroke="#fff1a8" strokeWidth="3" fill="none" strokeDasharray="7 8" d="M138 113C206 44 326 42 392 108S504 302 402 381 189 458 106 354 79 180 138 113Z"/>
      <g stroke="#244bd9" strokeWidth="3.5" fill="none">
        <path strokeDasharray="7 9" d="M356 445c128-22 170-122 118-120-47 1 9 91 41-39"/>
        <g className="plane"><path fill="#fff" d="M456 245l74-49-16 84-26-21-16 10-2-21Z"/>
        <path d="M470 248l60-52-49 59-9 14" fill="#89c6ff"/><path d="M481 255l7 4"/></g>
      </g>
      <Star x={99} y={71} size={1.1} fill="#ff91c2"/><Star x={455} y={55} size={.83} fill="#ffcf37"/>
      <Star x={47} y={298} size={.79} fill="#ffdc4b"/><Star x={78} y={325} size={.43} fill="white"/>
      <path d="M482 99l16-10m-21-4 9-20m-24 14 1-24" fill="none" stroke="#ff8447" strokeWidth="6"/>
    </svg>
    <img src="/brand/teachrex.webp" alt="Teachrex holding a book and a star wand" width="920" height="920" fetchPriority="high"/>
    <span className="pencil"><Sticker kind={0}/></span>
    <span className="signature">Hi, I’m Teachrex!</span>
  </div>;
}
