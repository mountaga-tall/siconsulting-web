import { getJsonBody, requireAdmin, readPrivateJson, sendJson, writeAuditEvent, writePrivateJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  const pathname = String(getJsonBody(req).pathname || "");
  if (!/^backups\/\d{4}-\d{2}-\d{2}\.json$/.test(pathname)) return sendJson(res,400,{error:"Sauvegarde invalide."});
  const snapshot = await readPrivateJson(pathname,null);
  if (!snapshot) return sendJson(res,404,{error:"Sauvegarde introuvable."});
  if (snapshot.content) await writePrivateJson("cms/site-content.json",snapshot.content);
  if (Array.isArray(snapshot.documents)) await writePrivateJson("cms/documents.json",snapshot.documents);
  if (Array.isArray(snapshot.quotes)) await writePrivateJson("cms/quotes.json",snapshot.quotes);
  if (Array.isArray(snapshot.audit)) await writePrivateJson("cms/audit-log.json",snapshot.audit);
  // Merges existing records and never deletes current leads.
  if (Array.isArray(snapshot.leads)) {
    for (const lead of snapshot.leads) {
      if (!lead.storagePath || !/^leads\/\d{4}\/\d{2}\/[\w.-]+\.json$/.test(lead.storagePath)) continue;
      const existing = await readPrivateJson(lead.storagePath,null);
      if (!existing) { const copy = {...lead}; delete copy.storagePath; await writePrivateJson(lead.storagePath,copy); }
    }
  }
  await writeAuditEvent("restore","backup",pathname,"Sauvegarde restaurée.");
  return sendJson(res,200,{ok:true,restored:pathname});
}