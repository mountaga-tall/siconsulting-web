import { getJsonBody, readAllJsonBlobs, readPrivateJson, requireAdmin, sendJson, writeAuditEvent, writePrivateJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method === "GET") {
    const leads = await readAllJsonBlobs("leads/",1000);
    leads.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
    return sendJson(res,200,{leads:leads.slice(0,300)});
  }
  if (req.method === "PATCH") {
    const body = getJsonBody(req), path = String(body.storagePath || "");
    if (!/^leads\/\d{4}\/\d{2}\/[\w.-]+\.json$/.test(path)) return sendJson(res,400,{error:"Référence de demande invalide."});
    const statuses = new Set(["new","qualified","in_progress","quote_sent","won","lost","closed"]);
    if (body.status !== undefined && !statuses.has(body.status)) return sendJson(res,400,{error:"Étape commerciale invalide."});
    const lead = await readPrivateJson(path,null);
    if (!lead) return sendJson(res,404,{error:"Demande introuvable."});
    const changed = [];
    if (body.status !== undefined) { lead.status = body.status; changed.push("status"); }
    if (body.notes !== undefined) {
      if (typeof body.notes !== "string" || body.notes.length > 5000) return sendJson(res,400,{error:"La note interne est trop longue."});
      lead.notes = body.notes.trim(); changed.push("notes");
    }
    if (body.assignedTo !== undefined) {
      if (typeof body.assignedTo !== "string" || body.assignedTo.length > 120) return sendJson(res,400,{error:"Responsable invalide."});
      lead.assignedTo = body.assignedTo.trim(); changed.push("assignedTo");
    }
    if (body.nextFollowUp !== undefined) {
      const value = String(body.nextFollowUp || "");
      if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value + "T00:00:00Z")))) return sendJson(res,400,{error:"Date de relance invalide."});
      lead.nextFollowUp = value; changed.push("nextFollowUp");
    }
    if (!changed.length) return sendJson(res,400,{error:"Aucune modification fournie."});
    lead.updatedAt = new Date().toISOString();
    await writePrivateJson(path,lead);
    await writeAuditEvent("update","lead",lead.id || path,"Suivi CRM modifié : "+changed.join(", "));
    return sendJson(res,200,{ok:true,lead:{status:lead.status,notes:lead.notes || "",assignedTo:lead.assignedTo || "",nextFollowUp:lead.nextFollowUp || "",updatedAt:lead.updatedAt}});
  }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}