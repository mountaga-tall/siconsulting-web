import { createHmac, randomUUID } from "node:crypto";
import { getJsonBody, readPrivateJson, requireAdmin, sendJson, writePrivateJson } from "../../lib/server.js";

export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  const body=getJsonBody(req);
  const id=String(body.id || "");
  const docs=await readPrivateJson("cms/documents.json",[]);
  const document=docs.find(item=>item.id===id && item.active===true);
  if(!document || !String(document.pathname||"").startsWith("documents/")) return sendJson(res,404,{error:"Fiche active introuvable."});
  const hours=Math.min(72,Math.max(1,Number(body.expiryHours)||48));
  const payload={nonce:randomUUID(),exp:Math.floor(Date.now()/1000)+hours*3600};
  const encoded=Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature=createHmac("sha256",process.env.ADMIN_SESSION_SECRET).update(encoded).digest("base64url");
  await writePrivateJson("doc-links/"+payload.nonce+".json",{
    documentId:document.id,pathname:document.pathname,reference:document.reference,
    version:document.version,expiresAt:payload.exp,uses:0,maxUses:3,createdAt:new Date().toISOString()
  });
  const proto=String(req.headers["x-forwarded-proto"]||"https").split(",")[0].trim();
  const host=String(req.headers.host||"");
  if(!host) return sendJson(res,500,{error:"Impossible de déterminer l’adresse du site."});
  const url=proto+"://"+host+"/api/requested-document?token="+encoded+"."+signature;
  return sendJson(res,200,{ok:true,url,expiresAt:new Date(payload.exp*1000).toISOString(),maxDownloads:3,document:{title:document.title,reference:document.reference,version:document.version}});
}