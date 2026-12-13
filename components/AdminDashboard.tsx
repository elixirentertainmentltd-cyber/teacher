"use client";
import BulkPdfUpload from "@/components/BulkPdfUpload";
import CalmCrittersAdmin from "@/components/CalmCrittersAdmin";
import WordDetectiveAdmin from "@/components/WordDetectiveAdmin";
import { useEffect,useState,type FormEvent } from "react";
type Term={id:number;name:string;slug:string;enabled:number;sort_order:number};
type Kind="subjects"|"types"|"stages"|"years"|"categories";
type PdfAttachment={mediaId:number;label:string};
function pdfLabel(name:string){return name.replace(/\.pdf$/i,"").replace(/[_-]+/g," ").trim().slice(0,200)||"PDF";}
type Item={id:number;title:string;description:string;status:string;subject_id:number|null;resource_type_id:number|null;category_id:number|null;primary_media_id:number|null;primary_media_name?:string|null;primary_media_type?:string|null;attachments?:PdfAttachment[];thumbnail_media_id:number|null;external_url:string|null;featured:boolean;stage_ids?:number[];year_ids?:number[]};
const kinds:Kind[]=["subjects","types","stages","years","categories"];
const titles:Record<Kind,string>={subjects:"Subjects",types:"Resource types",stages:"Key stages",years:"Year groups",categories:"Categories & topics"};
const blank={id:0,title:"",description:"",subjectId:0,typeId:0,categoryId:0,mediaId:0,mainName:"",mainType:"",attachments:[] as PdfAttachment[],thumbnailId:0,url:"",status:"draft",featured:false,stageIds:[] as number[],yearIds:[] as number[]};
export default function AdminDashboard({authenticated}:{authenticated:boolean}){
 const [pdfFiles,setPdfFiles]=useState<File[]>([]),[pdfMessage,setPdfMessage]=useState(""),[pdfBusy,setPdfBusy]=useState(false);
 const [imageSavingId,setImageSavingId]=useState<number|null>(null),[imageRowMessage,setImageRowMessage]=useState<Record<number,string>>({});const [thumbnailFile,setThumbnailFile]=useState<File|null>(null),[thumbnailMessage,setThumbnailMessage]=useState(""),[thumbnailBusy,setThumbnailBusy]=useState(false);const [uploadMessage,setUploadMessage]=useState(""),[uploadBusy,setUploadBusy]=useState(false);const [logged,setLogged]=useState(authenticated),[password,setPassword]=useState(""),[tab,setTab]=useState("overview"),[terms,setTerms]=useState<Record<Kind,Term[]>>({subjects:[],types:[],stages:[],years:[],categories:[]}),[items,setItems]=useState<Item[]>([]),[form,setForm]=useState(blank),[name,setName]=useState(""),[file,setFile]=useState<File|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[database,setDatabase]=useState<{configured:boolean;host:string|null;database:string|null;port:string}|null>(null);
 async function api(url:string,method="GET",body?:unknown){const r=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Request failed");return data;}
 async function load(){try{const [t,r,d]=await Promise.allSettled([api("/api/admin/terms"),api("/api/admin/resources"),api("/api/admin/database")]);if(t.status==="fulfilled")setTerms(t.value);if(r.status==="fulfilled")setItems(r.value);if(d.status==="fulfilled")setDatabase(d.value);if(t.status==="rejected")setMessage(t.reason.message);}catch{}}
 useEffect(()=>{if(logged)void load()},[logged]);
 async function run(fn:()=>Promise<void>){setBusy(true);setMessage("");try{await fn()}catch(e){setMessage(e instanceof Error?e.message:"Something went wrong")}finally{setBusy(false)}}
 async function login(e:FormEvent){e.preventDefault();await run(async()=>{await api("/api/admin/login","POST",{password});setPassword("");setLogged(true)})}
 async function logout(){await api("/api/admin/logout","POST");setLogged(false)}
 async function createTerm(e:FormEvent){e.preventDefault();await run(async()=>{await api("/api/admin/terms","POST",{kind:tab,name});setName("");await load();setMessage("Added successfully.")})}
 async function changeTerm(kind:Kind,t:Term){const next=prompt("Edit name",t.name);if(next===null)return;await run(async()=>{await api("/api/admin/terms","PATCH",{kind,id:t.id,name:next,enabled:!!t.enabled,sort_order:t.sort_order});await load();setMessage("Updated.")})}
 async function deleteTerm(kind:Kind,t:Term){if(!confirm("Delete "+t.name+"? Resources may lose this classification."))return;await run(async()=>{await api("/api/admin/terms","DELETE",{kind,id:t.id});await load()})}
 async function upload(){
  if(!file){setUploadMessage("Choose a PDF or image before uploading.");return;}
  setUploadBusy(true);setUploadMessage("Uploading "+file.name+"…");
  try{
   const body=new FormData();body.set("file",file);
   const r=await fetch("/api/admin/upload",{method:"POST",body});
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(d.error||"Upload failed (HTTP "+r.status+").");
   setForm(f=>({...f,mediaId:d.id,mainName:file.name,mainType:file.type||(/\.pdf$/i.test(file.name)?"application/pdf":"")}));
   setFile(null);setUploadMessage("Upload complete. File attached. You can now save the resource.");
  }catch(e){setUploadMessage("Upload failed: "+(e instanceof Error?e.message:"Unexpected error"))}
  finally{setUploadBusy(false)}
 }
 async function attachPdfs(){
  if(pdfBusy||busy||uploadBusy||thumbnailBusy||!pdfFiles.length)return;
  const batch=pdfFiles;
  if(form.attachments.length+batch.length>100){setPdfMessage("Choose at most 100 named PDFs per lesson.");return;}
  setPdfBusy(true);
  const failed:File[]=[];
  const errors:string[]=[];
  let saved=0;
  try{
   for(const [index,pdf] of batch.entries()){
    setPdfMessage("Uploading "+(index+1)+" of "+batch.length+": "+pdf.name);
    try{
     if(!/\.pdf$/i.test(pdf.name)||pdf.size<1||pdf.size>20*1024*1024)throw Error("Choose a PDF no larger than 20 MB.");
     const body=new FormData();
     body.set("file",pdf.type==="application/pdf"?pdf:new File([pdf],pdf.name,{type:"application/pdf",lastModified:pdf.lastModified}));
     const response=await fetch("/api/admin/upload",{method:"POST",body});
     const data=await response.json().catch(()=>({}));
     if(!response.ok)throw Error(data.error||"Upload failed (HTTP "+response.status+").");
     if(!Number.isSafeInteger(data.id)||data.id<1)throw Error("Invalid file ID");
     setForm(previous=>({...previous,attachments:[...previous.attachments,{mediaId:data.id,label:pdfLabel(pdf.name)}]}));
     saved++;
    }catch(error){failed.push(pdf);errors.push(pdf.name+": "+(error instanceof Error?error.message:"Upload failed"));}
   }
   setPdfFiles(failed);
   setPdfMessage(saved+" PDF(s) attached. "+(failed.length?failed.length+" failed; retry or clear them. "+errors.join("; ")+" ":"")+"Save the resource to keep the attachments.");
  }finally{setPdfBusy(false)}
 }
 async function uploadThumbnail(){if(!thumbnailFile)return;setThumbnailBusy(true);setThumbnailMessage('Uploading preview image…');try{const body=new FormData();body.set('file',thumbnailFile);const r=await fetch('/api/admin/upload',{method:'POST',body});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Upload failed');setForm(f=>({...f,thumbnailId:d.id}));setThumbnailFile(null);setThumbnailMessage('Preview image attached. Save the resource to publish it.')}catch(e){setThumbnailMessage(e instanceof Error?e.message:'Upload failed')}finally{setThumbnailBusy(false)}}
 async function updateResourceImage(resourceId:number,selected:File|null){
  setImageSavingId(resourceId);setImageRowMessage(old=>({...old,[resourceId]:selected?"Uploading resource image…":"Removing image…"}));
  try{
   let thumbnailId:number|null=null;
   if(selected){
    if(!["image/png","image/jpeg","image/webp"].includes(selected.type))throw Error("Choose PNG, JPEG or WebP.");
    const body=new FormData();body.set("file",selected);
    const uploadResponse=await fetch("/api/admin/upload",{method:"POST",body});
    const uploaded=await uploadResponse.json().catch(()=>({}));
    if(!uploadResponse.ok)throw Error(uploaded.error||"Image upload failed");
    thumbnailId=Number(uploaded.id);
    if(!Number.isSafeInteger(thumbnailId)||thumbnailId<1)throw Error("Upload returned an invalid image ID");
   }
   await api("/api/admin/resources","PATCH",{id:resourceId,thumbnailId});
   setItems(old=>old.map(item=>item.id===resourceId?{...item,thumbnail_media_id:thumbnailId}:item));
   setForm(old=>old.id===resourceId?{...old,thumbnailId:thumbnailId||0}:old);
   setImageRowMessage(old=>({...old,[resourceId]:selected?"Image saved.":"Image removed."}));
  }catch(e){setImageRowMessage(old=>({...old,[resourceId]:e instanceof Error?e.message:"Unable to save image"}))}
  finally{setImageSavingId(null)}
 }
 async function saveResource(e:FormEvent){e.preventDefault();if(pdfBusy||uploadBusy||thumbnailBusy||pdfFiles.length)return;await run(async()=>{await api("/api/admin/resources","POST",form);setForm(blank);setPdfFiles([]);setPdfMessage("");await load();setMessage("Resource saved.")})}
 async function deleteResource(id:number){if(!confirm("Delete this resource permanently?"))return;await run(async()=>{await api("/api/admin/resources","DELETE",{id});await load()})}
 function editResource(r:Item){if(pdfBusy||uploadBusy||thumbnailBusy||busy)return;setPdfFiles([]);setPdfMessage("");setFile(null);setUploadMessage("");setThumbnailFile(null);setThumbnailMessage("");setForm({id:r.id,title:r.title,description:r.description||"",subjectId:r.subject_id||0,typeId:r.resource_type_id||0,categoryId:r.category_id||0,mediaId:r.primary_media_id||0,mainName:r.primary_media_name||"",mainType:r.primary_media_type||"",attachments:r.attachments||[],thumbnailId:r.thumbnail_media_id||0,url:r.external_url||"",status:r.status,featured:!!r.featured,stageIds:r.stage_ids||[],yearIds:r.year_ids||[]});setTab("resources");window.scrollTo({top:0,behavior:"smooth"})}
 return <section className={logged?"section staff":"section staff login"}><div className="container"><div className="section-kicker">TEACH ME A LESSON · STAFF ONLY</div><h1>Admin dashboard</h1><p>Manage subjects, teaching resources, files and publishing.</p>{message&&<p className="admin-message" role="status">{message}</p>}
 {!logged?<form className="admin-panel" onSubmit={login}><h2>Admin login</h2><label className="field-label">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="button button-primary" disabled={busy}>Sign in</button></form>:<div className="tml-cms">
 <nav className="tml-cms-nav" aria-label="Admin sections"><strong>Manage website</strong>{[["overview","Overview"],["resources","Resources & uploads"],["bulk-pdfs","Bulk PDF upload"],...kinds.map(k=>[k,titles[k]]),["critters","Calm Critters studio"],["word-detective","Word Detective studio"],["settings","Database settings"]].map(([id,label])=><button type="button" key={id} className={tab===id?"active":""} disabled={pdfBusy||uploadBusy||thumbnailBusy||busy} onClick={()=>{setTab(id);setMessage("")}}>{label}</button>)}<a href="https://buymeacoffee.com/weareelixir" target="_blank" rel="noopener noreferrer" className="button button-outline">Buy the Teacher a Coffee</a><button disabled={pdfBusy||uploadBusy||thumbnailBusy||busy} onClick={logout}>Sign out</button></nav>
 <div className="tml-cms-main">
 <div hidden={tab!=="bulk-pdfs"}><BulkPdfUpload terms={terms} onRefresh={load}/></div>
 {tab==="critters"&&<CalmCrittersAdmin/>}
 {tab==="word-detective"&&<WordDetectiveAdmin/>}
 {tab==="overview"&&<><h2>Overview</h2><div className="tml-stats"><div><strong>{items.length}</strong><span>Total resources</span></div><div><strong>{items.filter(i=>i.status==="published").length}</strong><span>Published</span></div><div><strong>{items.filter(i=>i.status==="draft").length}</strong><span>Drafts</span></div><div><strong>{terms.subjects.length}</strong><span>Subjects</span></div></div><div className="admin-panel">
   <h2>Prepare a lesson</h2>
   <p>Keep pupil sheets and teacher notes together on one resource, or upload separate lessons in bulk.</p>
   <div className="desk-actions">
     <button className="button button-primary" onClick={()=>setTab("resources")}>{form.id?"Continue editing":"Add a resource"}</button>
     <button className="button button-outline" onClick={()=>setTab("bulk-pdfs")}>Upload PDFs in bulk</button>
   </div>
 </div>
 <div className="admin-panel">
   <h2>Classroom activities</h2>
   <div className="desk-actions">
     <button className="button button-outline" onClick={()=>setTab("word-detective")}>Manage word banks</button>
     <button className="button button-outline" onClick={()=>setTab("critters")}>Manage critter worlds</button>
   </div>
 </div></>}
 {kinds.includes(tab as Kind)&&<><h2>{titles[tab as Kind]}</h2><form className="admin-panel" onSubmit={createTerm}><label className="field-label">New {titles[tab as Kind].toLowerCase()} name<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label><button className="button button-primary" disabled={busy}>Add new</button></form><div className="admin-panel">{terms[tab as Kind].map(t=><div className="admin-list-item" key={t.id}><strong>{t.name}</strong><span><button className="button button-outline" onClick={()=>changeTerm(tab as Kind,t)}>Edit</button> <button className="button button-outline" onClick={()=>deleteTerm(tab as Kind,t)}>Delete</button></span></div>)}{!terms[tab as Kind].length&&<p>No entries yet.</p>}</div></>}
 {tab==="resources"&&<><h2>{form.id?"Edit resource":"Add a resource"}</h2><form className="admin-panel admin-form" onSubmit={saveResource}><label className="field-label">Title<input required minLength={3} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label className="field-label">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>{([["subjects","subjectId","Subject"],["types","typeId","Resource type"],["categories","categoryId","Category / topic"]] as const).map(([kind,key,label])=><label className="field-label" key={key}>{label}<select value={form[key]} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}><option value={0}>Not assigned</option>{terms[kind].map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label>)}{(["stages","years"] as const).map(kind=><fieldset className="admin-stages" key={kind}><legend>{titles[kind]}</legend>{terms[kind].map(t=><label key={t.id}><input type="checkbox" checked={form[kind==="stages"?"stageIds":"yearIds"].includes(t.id)} onChange={e=>{const key=kind==="stages"?"stageIds":"yearIds";setForm({...form,[key]:e.target.checked?[...form[key],t.id]:form[key].filter(v=>v!==t.id)})}}/>{t.name}</label>)}</fieldset>)}<label className="field-label">Main file (optional PDF or image)<input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={e=>{setFile(e.target.files?.[0]||null);setUploadMessage("");}}/></label><button type="button" className="button button-outline" disabled={!file||busy||uploadBusy||pdfBusy||thumbnailBusy} onClick={upload}>{uploadBusy?"Uploading…":"Upload selected file"}</button>{uploadMessage&&<p className="admin-message" role="status" aria-live="polite">{uploadMessage}</p>}{form.mediaId>0&&<p>Main file: <a href={"/api/media/"+form.mediaId} target="_blank" rel="noreferrer">{form.mainName||"Preview file #"+form.mediaId}</a> <button type="button" className="button button-outline" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy} onClick={()=>setForm(f=>({...f,mediaId:0,mainName:"",mainType:""}))}>Remove main file</button>{form.mainType==="application/pdf"&&<button type="button" className="button button-outline" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy||form.attachments.length>=100} onClick={()=>setForm(f=>({...f,mediaId:0,mainName:"",mainType:"",attachments:f.attachments.some(a=>a.mediaId===f.mediaId)?f.attachments:[{mediaId:f.mediaId,label:pdfLabel(f.mainName||"Main PDF")},...f.attachments]}))}>Move into named PDFs</button>}</p>}<fieldset className="resource-attachments-editor" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy}>
 <legend>Lesson PDFs and attachments</legend>
 <p>Select several PDFs for this one lesson. Each gets its own link and editable display name. Maximum 20 MB per file and 100 named PDFs per lesson.</p>
 <label className="field-label">Select multiple PDFs<input type="file" accept=".pdf,application/pdf" multiple onChange={e=>{setPdfFiles(Array.from(e.currentTarget.files||[]));setPdfMessage("");e.currentTarget.value="";}}/></label>
 {pdfFiles.length>0&&<><p>{pdfFiles.length} PDF(s) selected: {pdfFiles.map(f=>f.name).join(", ")}</p><button className="button button-outline" type="button" onClick={()=>void attachPdfs()}>Upload selected PDFs to this lesson</button> <button className="button button-outline" type="button" onClick={()=>{setPdfFiles([]);setPdfMessage("");}}>Clear selection</button></>}
 {form.attachments.map((attachment,index)=><div key={attachment.mediaId} className="attachment-edit-row">
 <label className="field-label">PDF {index+1} display name<input required maxLength={200} value={attachment.label} onChange={e=>{const label=e.target.value;setForm(f=>({...f,attachments:f.attachments.map(a=>a.mediaId===attachment.mediaId?{...a,label}:a)}));}}/></label>
 <div><a className="button button-outline" href={"/api/media/"+attachment.mediaId} target="_blank" rel="noreferrer">Preview PDF</a> <button type="button" className="button button-outline" onClick={()=>setForm(f=>({...f,attachments:f.attachments.filter(a=>a.mediaId!==attachment.mediaId)}))}>Remove PDF</button></div>
 </div>)}
 </fieldset>{pdfMessage&&<p className="admin-message" role="status" aria-live="polite">{pdfMessage}</p>}
 <label className="field-label">Resource card image (PNG, JPEG or WebP)<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={e=>{setThumbnailFile(e.target.files?.[0]||null);setThumbnailMessage("");}}/></label><button type="button" className="button button-outline" disabled={!thumbnailFile||busy||thumbnailBusy||pdfBusy||uploadBusy} onClick={uploadThumbnail}>{thumbnailBusy?"Uploading…":"Upload resource image"}</button>{thumbnailMessage&&<p className="admin-message" role="status">{thumbnailMessage}</p>}{form.thumbnailId>0&&<div><img src={"/api/media/"+form.thumbnailId} alt="Resource preview" style={{width:180,maxWidth:"100%",borderRadius:12}}/><p><button type="button" className="button button-outline" onClick={()=>setForm({...form,thumbnailId:0})}>Remove image</button></p></div> }<label className="field-label">External resource link (optional when a file is attached)<input type="url" value={form.url} onChange={e=>setForm({...form,url:e.target.value})}/></label><label className="field-label">Publishing status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label><label className="admin-publish"><input type="checkbox" checked={form.featured} onChange={e=>setForm({...form,featured:e.target.checked})}/> Featured resource</label><button className="button button-primary" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy||pdfFiles.length>0||(!form.mediaId&&!form.url&&!form.attachments.length)}>{form.id?"Update resource":"Save resource"}</button>{form.id>0&&<button type="button" className="button button-outline" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy} onClick={()=>{setForm(blank);setPdfFiles([]);setPdfMessage("");setFile(null);setThumbnailFile(null);}}>Cancel editing</button>}</form><div className="admin-panel"><h2>Saved resources ({items.length})</h2><p>Add or change the image shown on each public resource card. Images save automatically when selected, without changing the resource file or its publishing status.</p>{items.map(r=><div className="admin-list-item" key={r.id}><div><strong>{r.title}</strong><span>{r.status}{r.attachments?.length?" · "+r.attachments.length+" named PDFs":""}</span></div><div><div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:8}}>{r.thumbnail_media_id?<img src={"/api/media/"+r.thumbnail_media_id} alt={r.title+" thumbnail"} width={90} height={65} style={{objectFit:"cover",borderRadius:8}}/>:<span style={{fontSize:12}}>No card image</span>}<label className="button button-outline" style={{cursor:imageSavingId===r.id?"wait":"pointer"}}>{imageSavingId===r.id?"Saving…":r.thumbnail_media_id?"Replace image":"Set image"}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={imageSavingId!==null} style={{position:"absolute",width:1,height:1,opacity:0}} onChange={e=>{const selected=e.target.files?.[0];if(selected)void updateResourceImage(r.id,selected);e.target.value="";}}/></label>{r.thumbnail_media_id&&<button type="button" className="button button-outline" disabled={imageSavingId!==null} onClick={()=>void updateResourceImage(r.id,null)}>Remove image</button>}</div>{imageRowMessage[r.id]&&<p role="status" className="admin-message">{imageRowMessage[r.id]}</p>}<button type="button" className="button button-outline" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy} onClick={()=>editResource(r)}>Edit</button> <button type="button" className="button button-outline" disabled={busy||pdfBusy||uploadBusy||thumbnailBusy} onClick={()=>deleteResource(r.id)}>Delete</button></div></div>)}</div></>}
 {tab==="settings"&&<><h2>Hostinger MySQL</h2><div className="admin-panel"><p>Connection details are configured securely in the Hostinger application environment, not in a public web form.</p><p><strong>Host:</strong> {database?.host||"Not configured"}</p><p><strong>Database:</strong> {database?.database||"Not configured"}</p><p><strong>Port:</strong> {database?.port||"3306"}</p><p>Set TML_DB_HOST, TML_DB_PORT, TML_DB_NAME, TML_DB_USER and TML_DB_PASSWORD in Hostinger. Never put the password in GitHub or this page.</p><button className="button button-primary" disabled={busy} onClick={()=>run(async()=>{await api("/api/admin/database","POST",{});setMessage("MySQL connection successful.")})}>Test connection</button><p>Direct uploads also require a persistent absolute TML_UPLOAD_DIR on the Hostinger server. Run the migration in database/001_tml_cms.sql before using the CMS.</p></div></>}
 </div></div>}</div></section>
}
