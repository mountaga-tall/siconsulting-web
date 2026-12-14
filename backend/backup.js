import { del, list, put } from "@vercel/blob";
import { readAllJsonBlobs, readPrivateJson, sendJson } from "../lib/server.js";
export default async function handler(req,res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== "Bearer "+secret) return sendJson(res,401,{error:"Non autorisé."});
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  try {
    const snapshot = {
      createdAt:new Date().toISOString(),
      content:await readPrivateJson("cms/site-content.json",null),
      documents:await readPrivateJson("cms/documents.json",[]),
      quotes:await readPrivateJson("cms/quotes.json",[]),
      audit:await readPrivateJson("cms/audit-log.json",[]),
      auth:await readPrivateJson("cms/admin-auth.json",null),
      leads:await readAllJsonBlobs("leads/",5000)
    };
    const date = new Date().toISOString().slice(0,10);
    await put("backups/"+date+".json",JSON.stringify(snapshot),{access:"private",contentType:"application/json",allowOverwrite:true,addRandomSuffix:false});
    const old = await list({prefix:"backups/",limit:1000});
    const entries = (old.blobs || []).sort((a,b)=>a.pathname.localeCompare(b.pathname));
    for (const item of entries.slice(0,Math.max(0,entries.length-30))) await del(item.pathname);
    return sendJson(res,200,{ok:true,backup:"backups/"+date+".json",leads:snapshot.leads.length,documents:snapshot.documents.length});
  } catch (error) { console.error("backup error",error); return sendJson(res,500,{error:"La sauvegarde automatique a échoué."}); }
}