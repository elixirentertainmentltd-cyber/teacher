import { validAdminOrigin } from "@/lib/request-origin";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { adminResources,slugify } from "@/lib/cms";
import { ensureAttachmentTable, parseAttachments, replaceAttachments, type Attachment } from "@/lib/resource-attachments";
import type { ResultSetHeader } from "mysql2";
type DbError={code?:string};
function safeSaveError(error:unknown){const code=(error as DbError)?.code;switch(code){case "TML_INVALID_ATTACHMENT":return "An attached PDF is missing or is not a PDF.";case "ER_WRONG_ARGUMENTS":return "Resource save could not be completed because the database query is incorrectly configured. Please report this error.";case "ER_NO_SUCH_TABLE":return "Resource database tables are missing. Run the CMS migration in phpMyAdmin.";case "ER_BAD_FIELD_ERROR":return "Resource table columns do not match the CMS migration.";case "ER_NO_REFERENCED_ROW_2":return "A selected subject, type, category, key stage or year no longer exists.";case "ER_DUP_ENTRY":return "A duplicate resource or classification was detected.";case "ER_DATA_TOO_LONG":return "A resource field exceeds the database length limit.";case "ER_BAD_NULL_ERROR":return "A required database field is missing.";case "ER_CANT_AGGREGATE_2COLLATIONS":return "MySQL collation conflict. Check the database table and connection collations.";case "ER_ACCESS_DENIED_ERROR":return "Database permissions do not allow saving resources.";default:return "Resource save failed. Check the server logs for the MySQL error code.";}}
function deny(){return NextResponse.json({error:"Unauthorised"},{status:401})}
export async function GET(){if(!await isAdmin())return deny();try{return NextResponse.json(await adminResources())}catch{return NextResponse.json({error:"MySQL unavailable or schema not installed"},{status:503})}}
export async function POST(req:Request){if(!await isAdmin())return deny();if(!validAdminOrigin(req))return deny();const b=await req.json().catch(()=>null);if(!b||typeof b.title!=="string"||b.title.trim().length<3||b.title.length>200||typeof b.description!=="string"||b.description.length>5000||!["draft","published","archived"].includes(b.status)||(!b.mediaId&&!b.url&&!(Array.isArray(b.attachments)&&b.attachments.length)))return NextResponse.json({error:"Enter a title, description and file or link"},{status:400});
 let attachments:Attachment[]|undefined;
 try{attachments=parseAttachments(b.attachments)}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Invalid attachments"},{status:400})}
 if(attachments?.length){try{await ensureAttachmentTable()}catch{return NextResponse.json({error:"Unable to initialise PDF attachments. Run database/004_resource_attachments.sql in phpMyAdmin."},{status:503})}}
 const link=typeof b.url==="string"?b.url.trim():"";if(link){try{const u=new URL(link);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)throw Error()}catch{return NextResponse.json({error:"Use a valid HTTPS or HTTP link"},{status:400})}}
 const stageIds=Array.isArray(b.stageIds)?b.stageIds.filter((v:unknown)=>Number.isSafeInteger(v)&&Number(v)>0):[];const yearIds=Array.isArray(b.yearIds)?b.yearIds.filter((v:unknown)=>Number.isSafeInteger(v)&&Number(v)>0):[];
 const id=Number(b.id)||0;const subject=Number(b.subjectId)||null,type=Number(b.typeId)||null,category=Number(b.categoryId)||null,media=Number(b.mediaId)||null;
 const thumbnail=Number(b.thumbnailId)||null;
 const connection=await db().getConnection().catch((error:unknown)=>{console.error("TML resource connection error",{code:(error as DbError)?.code||"UNKNOWN"});return null});
 if(!connection)return NextResponse.json({error:"Unable to connect to the database."},{status:503});
 try{await connection.beginTransaction();if(id){await connection.execute("UPDATE tml_resources SET title=?,summary=?,subject_id=?,resource_type_id=?,category_id=?,primary_media_id=?,thumbnail_media_id=?,external_url=?,status=?,featured=?,published_at=? WHERE id=?",[b.title.trim(),b.description.trim(),subject,type,category,media,thumbnail,link||null,b.status,b.featured===true,b.status==='published'?new Date():null,id]);await connection.execute("DELETE FROM tml_resource_stages WHERE resource_id=?",[id]);await connection.execute("DELETE FROM tml_resource_years WHERE resource_id=?",[id]);for(const sid of stageIds)await connection.execute("INSERT INTO tml_resource_stages (resource_id,stage_id) VALUES (?,?)",[id,sid]);for(const yid of yearIds)await connection.execute("INSERT INTO tml_resource_years (resource_id,year_id) VALUES (?,?)",[id,yid]);if(attachments!==undefined)await replaceAttachments(connection,id,attachments);await connection.commit();return NextResponse.json({id})}
 const slug=slugify(b.title)+"-"+crypto.randomUUID().slice(0,8);
 const [result]=await connection.execute<ResultSetHeader>("INSERT INTO tml_resources (title,slug,summary,subject_id,resource_type_id,category_id,primary_media_id,thumbnail_media_id,external_url,status,featured,published_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",[b.title.trim(),slug,b.description.trim(),subject,type,category,media,thumbnail,link||null,b.status,b.featured===true,b.status==='published'?new Date():null]);for(const sid of stageIds)await connection.execute("INSERT INTO tml_resource_stages (resource_id,stage_id) VALUES (?,?)",[result.insertId,sid]);for(const yid of yearIds)await connection.execute("INSERT INTO tml_resource_years (resource_id,year_id) VALUES (?,?)",[result.insertId,yid]);if(attachments!==undefined)await replaceAttachments(connection,result.insertId,attachments);await connection.commit();return NextResponse.json({id:result.insertId},{status:201})}catch(error){await connection.rollback().catch(()=>{});const code=(error as DbError)?.code;console.error("TML resource save failed",{code:code||"UNKNOWN"});return NextResponse.json({error:safeSaveError(error),code:code||"UNKNOWN"},{status:503})}finally{connection.release()}}
export async function PATCH(req:Request){
 if(!await isAdmin())return deny();
 if(!validAdminOrigin(req))return deny();
 const b=await req.json().catch(()=>null);
 if(!Number.isSafeInteger(b?.id)||b.id<1||!(b.thumbnailId===null||(Number.isSafeInteger(b.thumbnailId)&&b.thumbnailId>0)))return NextResponse.json({error:"Invalid resource or image"},{status:400});
 try{
  if(b.thumbnailId!==null){
   const [media]=await db().query<import("mysql2").RowDataPacket[]>("SELECT id FROM tml_media WHERE id=? AND mime_type LIKE 'image/%' LIMIT 1",[b.thumbnailId]);
   if(!media.length)return NextResponse.json({error:"Selected image does not exist"},{status:400});
  }
  const [result]=await db().execute<ResultSetHeader>("UPDATE tml_resources SET thumbnail_media_id=? WHERE id=?",[b.thumbnailId,b.id]);
  if(!result.affectedRows)return NextResponse.json({error:"Resource not found"},{status:404});
  return NextResponse.json({ok:true,id:b.id,thumbnailId:b.thumbnailId});
 }catch(e){console.error("Resource image update failed",(e as {code?:string})?.code||"UNKNOWN");return NextResponse.json({error:"Unable to save resource image"},{status:503})}
}
export async function DELETE(req:Request){if(!await isAdmin())return deny();if(!validAdminOrigin(req))return deny();const b=await req.json().catch(()=>null);if(!Number.isSafeInteger(b?.id)||b.id<1)return NextResponse.json({error:"Invalid resource"},{status:400});try{await db().execute("DELETE FROM tml_resources WHERE id=?",[b.id]);return NextResponse.json({ok:true})}catch{return NextResponse.json({error:"Unable to delete"},{status:503})}}
