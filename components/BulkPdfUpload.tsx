"use client";

import { useRef, useState, type FormEvent } from "react";

type Term = { id: number; name: string; enabled: number };
type Kind = "subjects" | "types" | "categories" | "stages" | "years";
type QueueItem = {
  key: string;
  file: File;
  title: string;
  mediaId?: number;
  resourceId?: number;
  state: "ready" | "uploading" | "saving" | "done" | "error";
  error?: string;
};

const maxSize = 20 * 1024 * 1024;

function fileTitle(name: string) {
  const title = name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (title.length >= 3 ? title : "Resource " + title).slice(0, 200);
}

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Request failed (HTTP " + response.status + ").");
  if (data === null) throw new Error("The server returned an invalid response.");
  return data;
}

function positiveId(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new Error("The server returned an invalid ID.");
  }
  return value;
}

export default function BulkPdfUpload({ terms, onRefresh }: {
  terms: Record<Kind, Term[]>;
  onRefresh: () => Promise<void>;
}) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [settings, setSettings] = useState({
    subjectId: 0, typeId: 0, categoryId: 0, stageIds: [] as number[],
    yearIds: [] as number[], description: "", status: "draft",
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectionNotice, setSelectionNotice] = useState("");
  const locked = useRef(false);
  const pending = queue.filter(row => row.state !== "done");
  const completed = queue.length - pending.length;

  function update(key: string, patch: Partial<QueueItem>) {
    setQueue(current => current.map(row => row.key === key ? { ...row, ...patch } : row));
  }

  function addFiles(files: FileList | null) {
    if (!files || locked.current) return;
    const accepted: QueueItem[] = [];
    const rejected: string[] = [];
    const seen = new Set(queue.map(row => row.key));
    for (const file of Array.from(files)) {
      if (!/\.pdf$/i.test(file.name) || file.size < 1 || file.size > maxSize) {
        rejected.push(file.name + " (PDFs must be 1 byte to 20 MB)");
        continue;
      }
      const key = JSON.stringify([file.name, file.size, file.lastModified]);
      if (seen.has(key)) {
        rejected.push(file.name + " (already selected)");
        continue;
      }
      seen.add(key);
      accepted.push({ key, file, title: fileTitle(file.name), state: "ready" });
    }
    setQueue(current => [...current, ...accepted]);
    setSelectionNotice(rejected.length ? "Skipped: " + rejected.join("; ") : "");
    setNotice("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || !pending.length) return;
    if (pending.some(row => row.title.trim().length < 3 || row.title.trim().length > 200)) {
      setNotice("Every resource needs a title between 3 and 200 characters.");
      return;
    }
    locked.current = true;
    setBusy(true);
    setNotice("");
    let succeeded = 0;
    let failed = 0;
    try {
      for (const row of pending) {
        let mediaId = row.mediaId;
        try {
          if (mediaId) {
            // A previous save may have succeeded even if its response was lost.
            // Reconcile before retrying to avoid a second resource for the same upload.
            update(row.key, { state: "saving", error: undefined });
            const existing = await request("/api/admin/resources");
            if (!Array.isArray(existing)) throw new Error("Unable to check existing resources before retrying.");
            const match = existing.find(item => Number(item.primary_media_id) === mediaId);
            if (match) {
              update(row.key, { state: "done", resourceId: positiveId(Number(match.id)) });
              succeeded++;
              continue;
            }
          } else {
            update(row.key, { state: "uploading", error: undefined });
            const body = new FormData();
            const pdf = row.file.type === "application/pdf" ? row.file :
              new File([row.file], row.file.name, { type: "application/pdf", lastModified: row.file.lastModified });
            body.set("file", pdf);
            const uploaded = await request("/api/admin/upload", { method: "POST", body });
            mediaId = positiveId(uploaded.id);
            update(row.key, { mediaId, state: "saving" });
          }
          const saved = await request("/api/admin/resources", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...settings, title: row.title.trim(), id: 0, mediaId,
              thumbnailId: 0, url: "", featured: false,
            }),
          });
          update(row.key, { state: "done", resourceId: positiveId(saved.id), error: undefined });
          succeeded++;
        } catch (error) {
          update(row.key, {
            state: "error", mediaId,
            error: error instanceof Error ? error.message : "Unexpected error",
          });
          failed++;
        }
      }
      setNotice(succeeded + " resource(s) saved; " + failed + " failed." +
        (failed ? " Correct any errors and retry the remaining files." : ""));
      await onRefresh();
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <>
    <h2>Bulk PDF upload</h2>
    <p>Select several worksheets or teaching resources at once. Each PDF becomes a separate resource with its own title and download link. Choose shared classifications and publishing status below. Uploads are processed one at a time; keep this page open until the batch finishes.</p>
    <form className="admin-panel admin-form" onSubmit={submit}>
      <label className="field-label">Select PDFs (up to 20 MB each)
        <input type="file" accept=".pdf,application/pdf" multiple disabled={busy} onChange={event => {
          addFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }}/>
      </label>
      {selectionNotice && <p className="admin-message" role="status">{selectionNotice}</p>}
      <h3>Shared resource details</h3>
      {([["subjects", "subjectId", "Subject"], ["types", "typeId", "Resource type"],
        ["categories", "categoryId", "Category / topic"]] as const).map(([kind, key, label]) =>
        <label className="field-label" key={key}>{label}
          <select disabled={busy} value={settings[key]} onChange={event =>
            setSettings(previous => ({ ...previous, [key]: Number(event.target.value) }))}>
            <option value={0}>Not assigned</option>
            {terms[kind].filter(term => term.enabled).map(term =>
              <option value={term.id} key={term.id}>{term.name}</option>)}
          </select>
        </label>)}
      {([["stages", "stageIds", "Key stages"], ["years", "yearIds", "Year groups"]] as const).map(([kind, key, label]) =>
        <fieldset className="admin-stages" key={key} disabled={busy}>
          <legend>{label}</legend>
          {terms[kind].filter(term => term.enabled).map(term => <label key={term.id}>
            <input type="checkbox" checked={settings[key].includes(term.id)} onChange={event => {
              const checked = event.target.checked;
              setSettings(previous => ({ ...previous, [key]: checked
                ? [...previous[key], term.id] : previous[key].filter(id => id !== term.id) }));
            }}/>{term.name}
          </label>)}
        </fieldset>)}
      <label className="field-label">Shared description (optional)
        <textarea maxLength={5000} disabled={busy} value={settings.description}
          onChange={event => setSettings(previous => ({ ...previous, description: event.target.value }))}/>
      </label>
      <label className="field-label">Publishing status
        <select disabled={busy} value={settings.status}
          onChange={event => setSettings(previous => ({ ...previous, status: event.target.value }))}>
          <option value="draft">Draft</option><option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <h3>Selected PDFs ({queue.length})</h3>
      <p role="status" aria-live="polite">{completed} saved · {pending.length} remaining</p>
      {!queue.length && <p>No PDFs selected yet.</p>}
      {queue.map(row => <div key={row.key} className="admin-panel">
        <p><strong>{row.file.name}</strong> ({(row.file.size / 1024 / 1024).toFixed(2)} MB)</p>
        <label className="field-label">Resource title
          <input required minLength={3} maxLength={200} value={row.title}
            disabled={busy || row.state === "done"} onChange={event => update(row.key, { title: event.target.value })}/>
        </label>
        <p role="status">{row.state === "done" ? "Saved" : row.state === "uploading" ? "Uploading PDF…" :
          row.state === "saving" ? "Saving resource…" : row.state === "error" ? "Failed: " + row.error : "Ready"}</p>
        {row.state === "done" && row.mediaId && <a href={"/api/media/" + row.mediaId} target="_blank" rel="noreferrer">Preview PDF</a>}
        {!busy && row.state !== "done" && <button className="button button-outline" type="button"
          onClick={() => setQueue(current => current.filter(item => item.key !== row.key))}>Remove from batch</button>}
      </div>)}
      <button className="button button-primary" disabled={busy || !pending.length}>
        {busy ? "Processing PDFs…" : "Upload and save " + pending.length + " PDF" + (pending.length === 1 ? "" : "s")}
      </button>
      {completed > 0 && <button type="button" className="button button-outline" disabled={busy}
        onClick={() => { setQueue(current => current.filter(item => item.state !== "done")); setNotice(""); }}>
        Clear saved PDFs from this list
      </button>}
      {notice && <p className="admin-message" role="status" aria-live="polite">{notice}</p>}
    </form>
    <p>To change the details or add a card image for an individual resource after saving, use Resources &amp; uploads.</p>
  </>;
}
