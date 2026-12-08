import "server-only";
import { db } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";

export type Attachment = { mediaId: number; label: string };
export const MAX_ATTACHMENTS = 100;
const SCHEMA = `CREATE TABLE IF NOT EXISTS tml_resource_attachments (
 resource_id BIGINT UNSIGNED NOT NULL,
 media_id BIGINT UNSIGNED NOT NULL,
 label VARCHAR(200) NOT NULL,
 sort_order INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY (resource_id,media_id),
 INDEX idx_attachment_media (media_id),
 FOREIGN KEY (resource_id) REFERENCES tml_resources(id) ON DELETE CASCADE,
 FOREIGN KEY (media_id) REFERENCES tml_media(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;
export function missingAttachmentTable(error: unknown) {
  return (error as { code?: string })?.code === "ER_NO_SUCH_TABLE";
}
export function parseAttachments(value: unknown): Attachment[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > MAX_ATTACHMENTS) throw Error("Choose at most 100 PDF attachments per resource.");
  const seen = new Set<number>();
  return value.map(item => {
    if (!item || !Number.isSafeInteger(item.mediaId) || item.mediaId < 1 ||
        typeof item.label !== "string" || !item.label.trim() || item.label.trim().length > 200 ||
        seen.has(item.mediaId)) throw Error("Each attachment must have a unique file and a label of 1 to 200 characters.");
    seen.add(item.mediaId);
    return { mediaId: item.mediaId, label: item.label.trim() };
  });
}
export async function ensureAttachmentTable() {
  try { await db().query("SELECT 1 FROM tml_resource_attachments LIMIT 0"); }
  catch (error) {
    if (!missingAttachmentTable(error)) throw error;
    await db().query(SCHEMA);
  }
}
export async function readAttachments(publishedOnly = false): Promise<Map<number, Attachment[]>> {
  const result = new Map<number, Attachment[]>();
  try {
    const [rows] = await db().query<RowDataPacket[]>(
      "SELECT a.resource_id,a.media_id,a.label FROM tml_resource_attachments a " +
      (publishedOnly ? "JOIN tml_resources r ON r.id=a.resource_id AND r.status='published' " : "") +
      "JOIN tml_media m ON m.id=a.media_id AND m.mime_type='application/pdf' ORDER BY a.resource_id,a.sort_order,a.media_id");
    for (const row of rows) {
      const id = Number(row.resource_id);
      const list = result.get(id) ?? [];
      list.push({ mediaId: Number(row.media_id), label: String(row.label) });
      result.set(id, list);
    }
  } catch (error) { if (!missingAttachmentTable(error)) throw error; }
  return result;
}
export async function replaceAttachments(connection: PoolConnection, resourceId: number, attachments: Attachment[]) {
  // Verify every ID is an existing PDF before changing any associations.
  if (attachments.length) {
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT id FROM tml_media WHERE mime_type='application/pdf' AND id IN (" + attachments.map(() => "?").join(",") + ")",
      attachments.map(item => item.mediaId));
    if (rows.length !== attachments.length) throw Object.assign(Error("An attached PDF is missing or is not a PDF."), { code: "TML_INVALID_ATTACHMENT" });
  }
  try { await connection.execute("DELETE FROM tml_resource_attachments WHERE resource_id=?", [resourceId]); }
  catch (error) {
    if (!attachments.length && missingAttachmentTable(error)) return;
    throw error;
  }
  for (const [index, attachment] of attachments.entries()) {
    await connection.execute("INSERT INTO tml_resource_attachments (resource_id,media_id,label,sort_order) VALUES (?,?,?,?)",
      [resourceId, attachment.mediaId, attachment.label, index]);
  }
}
export async function publishedAttachmentMedia(id: string): Promise<boolean> {
  try {
    const [rows] = await db().execute<RowDataPacket[]>(
      "SELECT 1 FROM tml_resource_attachments a JOIN tml_resources r ON r.id=a.resource_id WHERE a.media_id=? AND r.status='published' LIMIT 1", [id]);
    return rows.length > 0;
  } catch (error) { if (missingAttachmentTable(error)) return false; throw error; }
}
