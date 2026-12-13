"use client";

import { useRouter } from "next/navigation";
import { Sticker } from "./Stationery";
import { useMemo, useState } from "react";
import { ArrowUpRight, Pencil, Search, SlidersHorizontal, X } from "lucide-react";
import type { Resource } from "@/lib/resources";

type Options = {
  stages: string[];
  subjects: string[];
  types: string[];
  categories: string[];
  years: string[];
};

type ExplorerProps = {
  resources: Resource[];
  options: Options;
  initialQuery?: string;
  initialStage?: string;
  initialType?: string;
  initialSubject?: string;
};

function normalise(text:string) {
  return text.toLowerCase().replace(/\bmaths?\b/g,"mathematics")
    .replace(/\bcoloring\b/g,"colouring").replace(/wordsearch/g,"word search")
    .replace(/\bkey stage (\d)\b/g,"ks$1").replace(/\bgcse\b/g,"ks4")
    .replace(/[^a-z0-9]+/g," ").trim();
}

function ResourceCover({ url, title }: { url?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`resource-cover${!url || failed ? " resource-cover--placeholder" : ""}`}>
      {url && !failed ? (
        <img src={url} alt={`Preview of ${title}`} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <Pencil size={54} strokeWidth={1.7} aria-hidden="true" />
      )}
    </div>
  );
}

export default function ResourceExplorer({
  resources,
  options,
  initialQuery = "",
  initialStage = "All",
  initialType = "All",
  initialSubject = "All",
}: ExplorerProps) {
  const [stage, setStage] = useState(initialStage);
  const [subject, setSubject] = useState(initialSubject);
  const [type, setType] = useState(initialType);
  const [category, setCategory] = useState("All");
  const [year, setYear] = useState("All");
  const [query, setQuery] = useState(initialQuery);
  const router=useRouter();

  const indexed = useMemo(() => resources.map(resource => ({
    resource,
    text: normalise([resource.title, resource.description, resource.category, resource.subject,
      resource.type, resource.years, ...resource.stages].join(" ")),
  })), [resources]);

  const items = useMemo(() => {
    const words = normalise(query).split(" ");
    return indexed.filter(({resource, text}) =>
      (stage === "All" || resource.stages.includes(stage)) &&
      (subject === "All" || resource.subject === subject) &&
      (type === "All" || resource.type === type) &&
      (category === "All" || resource.category === category) &&
      (year === "All" || resource.years.split(",").map(value => value.trim()).includes(year)) &&
      words.every(word => /^\d+$/.test(word) ? text.split(" ").includes(word) : text.includes(word))
    ).map(item => item.resource);
  }, [indexed, stage, subject, type, category, year, query]);

  function reset() {
    setStage("All");
    setSubject("All");
    setType("All");
    setCategory("All");
    setYear("All");
    setQuery("");
    router.replace("/resources",{scroll:false});
  }

  function select(label: string, value: string, change: (next: string) => void, values: string[], allLabel: string) {
    return (
      <label key={label}>
        {label}
        <select value={value} onChange={(event) => change(event.target.value)}>
          <option value="All">{allLabel}</option>
          {values.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <>
      <section className="notebook inside"><div className="container">
        <div><h1>Resource <span>library</span></h1>
          <p>Choose a subject or year group to find free activities and lesson downloads.</p>
        </div><Sticker kind={1}/>
      </div></section>

      <section className="section library-section">
        <div className="container">
          <div className="filters-panel">
            <label className="search-box">
              <Search size={21} />
              <span className="sr-only">Search resources</span>
              <input type="search" placeholder="Search topics or subjects" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="library-selects">
              {select("Key stage", stage, setStage, options.stages, "All stages")}
              {select("Year group", year, setYear, options.years, "All year groups")}
              {select("Subject", subject, setSubject, options.subjects, "All subjects")}
              {select("Resource type", type, setType, options.types, "All types")}
              {select("Category / topic", category, setCategory, options.categories, "All categories")}
            </div>
            <div className="library-filter-bottom">
              <span><SlidersHorizontal size={16} /> Filter by stage, subject or topic</span>
              <button type="button" className="filter-clear" onClick={reset}>Reset filters <X size={15} /></button>
            </div>
          </div>

          <div className="results-bar">
            <strong role="status">{items.length} {items.length === 1 ? "resource" : "resources"}</strong>
            <span>Every resource is free.</span>
          </div>

          {items.length ? (
            <div className="resource-grid library-grid">
              {items.map((resource) => {
                const external = resource.url.startsWith("http");
                const hasDetails = resource.stages.length > 0 || !!resource.years.trim();
                const attachments = resource.attachments ?? [];
                const content = (
                  <>
                    <div className="resource-top">
                      <span className="resource-subject">
                        {resource.subject}{resource.category ? ` · ${resource.category}` : ""}
                      </span>
                      {!attachments.length && <span className="round-arrow"><ArrowUpRight size={18} /></span>}
                    </div>
                    <ResourceCover url={resource.thumbnailUrl} title={resource.title} />
                    <div className="resource-body">
                      <span className="resource-type">{resource.type}</span>
                      <h2>{resource.title}</h2>
                      <p>{resource.description}</p>
                    </div>
                    {hasDetails && (
                      <div className="resource-footer">
                        {resource.stages.length > 0 && <span>{resource.stages.join(" · ")}</span>}
                        {resource.years.trim() && <span>{resource.years}</span>}
                      </div>
                    )}
                  </>
                );
                if (attachments.length) return (
                  <article key={resource.id} className="resource-card accent-purple">
                    {content}
                    <div className="resource-attachment-links" aria-label={"Downloads for " + resource.title}>
                      <strong>Lesson downloads</strong>
                      {resource.url !== "#" && !attachments.some(file => file.url === resource.url) &&
                        <a className="button button-outline" href={resource.url} target="_blank" rel="noopener noreferrer">Open main resource <ArrowUpRight size={15}/></a>}
                      {attachments.map(file => <a key={file.url} className="button button-outline" href={file.url}
                        target="_blank" rel="noopener noreferrer">{file.label} <span>PDF</span></a>)}
                    </div>
                  </article>
                );
                return (
                  <a key={resource.id} className="resource-card accent-purple" href={resource.url}
                    target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                    {content}
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <Sticker kind={1}/>
              <h2>{resources.length ? "No matching resources yet" : "Fresh resources are on their way"}</h2>
              <p>{resources.length ? "Try a shorter search or choose a different year group." : "We're creating new games, worksheets and teaching materials from scratch. Check back soon!"}</p>
              {resources.length>0 && <button className="button button-primary" onClick={reset}>Show all resources</button>}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
