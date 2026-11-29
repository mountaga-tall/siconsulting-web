import { getJsonBody, readAllJsonBlobs, readPrivateJson, requireAdmin, sendJson, writePrivateJson } from "../../lib/server.js";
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
    if (!["new","in_progress","closed"].includes(body.status)) return sendJson(res,400,{error:"Statut invalide."});
    const lead = await readPrivateJson(path,null);
    if (!lead) return sendJson(res,404,{error:"Demande introuvable."});
    lead.status = body.status; lead.updatedAt = new Date().toISOString();
    await writePrivateJson(path,lead);
    return sendJson(res,200,{ok:true});
  }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}