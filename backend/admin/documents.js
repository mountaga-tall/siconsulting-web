import { getJsonBody, readPrivateJson, requireAdmin, sendJson, writeAuditEvent, writePrivateJson } from "../../lib/server.js";
const META_PATH = "cms/documents.json";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  const docs = await readPrivateJson(META_PATH,[]);
  if (req.method === "GET") return sendJson(res,200,{documents:docs});
  if (req.method === "POST") {
    const body = getJsonBody(req), pathname = String(body.pathname || "");
    if (!pathname.startsWith("documents/") || pathname.includes("..")) return sendJson(res,400,{error:"Fichier de documentation invalide."});
    const entry = {id:String(body.id || Date.now()).slice(0,80),pathname,title:String(body.title || "").slice(0,180),product:String(body.product || "").slice(0,100),reference:String(body.reference || "").slice(0,100),version:String(body.version || "").slice(0,60),uploadedAt:new Date().toISOString(),active:true};
    if (!entry.title || !entry.product || !entry.reference || !entry.version) return sendJson(res,400,{error:"Renseignez le titre, le produit, la référence et la version du document."});
    docs.unshift(entry);
    await writePrivateJson(META_PATH,docs.slice(0,500));
    await writeAuditEvent("create","document",entry.id,"Fiche fabricant ajoutée : "+entry.title+" / "+entry.reference);
    return sendJson(res,201,{ok:true,document:entry});
  }
  if (req.method === "PATCH" || req.method === "DELETE") {
    const body = getJsonBody(req), entry = docs.find(item=>item.id===body.id);
    if (!entry) return sendJson(res,404,{error:"Document introuvable."});
    entry.active = req.method==="PATCH" ? body.active===true : false;
    entry.updatedAt = new Date().toISOString();
    if (req.method==="DELETE") entry.archivedAt = new Date().toISOString();
    await writePrivateJson(META_PATH,docs);
    await writeAuditEvent(req.method==="DELETE"?"archive":"update","document",entry.id,"Fiche documentaire modifiée : "+entry.title);
    return sendJson(res,200,{ok:true,archived:req.method==="DELETE"});
  }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}