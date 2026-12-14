import { readAllJsonBlobs, readPrivateJson, requireAdmin, sendJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  const leads = await readAllJsonBlobs("leads/",2000);
  const payload = {exportedAt:new Date().toISOString(),note:"Les fichiers privés restent dans Vercel Blob. Cet export contient les données structurées et les chemins de stockage.",content:await readPrivateJson("cms/site-content.json",null),documents:await readPrivateJson("cms/documents.json",[]),quotes:await readPrivateJson("cms/quotes.json",[]),audit:await readPrivateJson("cms/audit-log.json",[]),leads};
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Content-Disposition",'attachment; filename="si-consulting-backup-'+new Date().toISOString().slice(0,10)+'.json"');
  return res.status(200).send(JSON.stringify(payload,null,2));
}