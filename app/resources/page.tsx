import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ResourceExplorer from "@/components/ResourceExplorer";
import { getPublishedResources } from "@/lib/catalogue";
import { terms } from "@/lib/cms";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Free teaching resources",description:"Discover free learning resources for UK Key Stages 1 to 4."};

// The existing catalogue uses K1…K4. Use UK labels without editing CMS records.
function stageLabel(name:string){
  return name.trim().replace(/^(?:ks?|key stage)\s*([1-4])$/i,"KS$1");
}
function yearStage(year:string){
  const n = Number(/^Year (\d+)$/i.exec(year)?.[1]);
  if (!(n>=1 && n<=11)) return "";
  return n<=2?"KS1":n<=6?"KS2":n<=9?"KS3":"KS4";
}
const subjectLabel=(s:string)=>s==="Georgraphy"?"Geography":s;
const typeLabel=(s:string)=>s==="Coloring"?"Colouring":s==="Wordsearch"?"Word search":s;

type Query = Partial<Record<"stage"|"type"|"subject"|"q",string|string[]>>;
function first(input?:string|string[]){return (Array.isArray(input)?input[0]:input) || "";}

export default async function ResourcesPage({searchParams}:{searchParams:Promise<Query>}) {
  const params=await searchParams;
  const stage=stageLabel(first(params.stage)), type=first(params.type), subject=first(params.subject);
  const query=first(params.q).trim().slice(0,160);
  const kinds=["stages","subjects","types","categories","years"] as const;
  const [published,...data]=await Promise.all([getPublishedResources(), ...kinds.map(async kind=>{
    try{return (await terms(kind)).filter(t=>!!t.enabled).map(t=>String(t.name));}
    catch{return [] as string[];}
  })]);
  const resources=published.map(r=>({...r, subject:subjectLabel(r.subject),type:typeLabel(r.type),
    stages:r.stages.length ? r.stages.map(stageLabel) : [...new Set(r.years.split(",").map(y=>yearStage(y.trim())).filter(Boolean))]
  }));
  const unique=(items:string[])=>Array.from(new Set(items.filter(Boolean)));
  const options={
    stages:unique([...data[0].map(stageLabel),...resources.flatMap(r=>r.stages)]),
    subjects:unique([...data[1].map(subjectLabel),...resources.map(r=>r.subject)]),
    types:unique([...data[2].map(typeLabel),...resources.map(r=>r.type)]),
    categories:unique([...data[3],...resources.map(r=>r.category)]),
    years:unique([...data[4],...resources.flatMap(r=>r.years.split(",").map(s=>s.trim()))]).sort((a,b)=>a.localeCompare(b,"en-GB",{numeric:true}))
  };
  if(type==="interactive" && !resources.some(r=>r.type==="Interactive activity")) redirect("/tools");
  const chosen=type==="interactive"?"Interactive activity":type==="printable"?
    options.types.find(t=>t==="Classroom Worksheets") || "Printable worksheet":typeLabel(type);
  return <ResourceExplorer key={JSON.stringify([stage,type,subject,query])} resources={resources} options={options}
    initialStage={options.stages.includes(stage)?stage:"All"} initialType={options.types.includes(chosen)?chosen:"All"}
    initialSubject={options.subjects.includes(subjectLabel(subject))?subjectLabel(subject):"All"} initialQuery={query}/>;
}
