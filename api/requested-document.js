import { createHmac, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";
import { readPrivateJson, sendJson } from "../lib/server.js";

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="GET")return sendJson(res,405,{error:"Méthode non autorisée."});
  const token=String(req.query?.token||"");
  const [encoded,signature]=token.split(".");
  if(!encoded||!signature||!process.env.ADMIN_SESSION_SECRET)return sendJson(res,404,{error:"Lien invalide ou expiré."});
  const expected=createHmac("sha256",process.env.ADMIN_SESSION_SECRET).update(encoded).digest();
  const received=Buffer.from(signature,"base64url");
  if(received.length!==expected.length||!timingSafeEqual(received,expected))return sendJson(res,404,{error:"Lien invalide ou expiré."});
  let payload;
  try{payload=JSON.parse(Buffer.from(encoded,"base64url").toString("utf8"));}catch{return sendJson(res,404,{error:"Lien invalide ou expiré."});}
  if(!payload.nonce||Number(payload.exp)<Math.floor(Date.now()/1000))return sendJson(res,410,{error:"Ce lien de transmission a expiré."});
  const recordPath="doc-links/"+String(payload.nonce)+".json";
  const record=await readPrivateJson(recordPath,null);
  if(!record||record.expiresAt!==payload.exp||record.expiresAt<Math.floor(Date.now()/1000))return sendJson(res,410,{error:"Ce lien de transmission a expiré."});
  if(record.uses>=record.maxUses)return sendJson(res,410,{error:"Le nombre de téléchargements autorisés a été atteint."});
  const blob=await get(record.pathname,{access:"private"});
  if(!blob||blob.statusCode!==200||!blob.stream)return sendJson(res,404,{error:"Le document n’est plus disponible."});
  record.uses+=1;
  record.lastUsedAt=new Date().toISOString();
  await put(recordPath,JSON.stringify(record),{access:"private",contentType:"application/json; charset=utf-8",allowOverwrite:true,addRandomSuffix:false});
  const filename=String(record.pathname).split("/").pop().replace(/["\\\r\n]/g,"");
  res.setHeader("Content-Type",blob.blob?.contentType||"application/octet-stream");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Disposition",'attachment; filename="'+filename+'"');
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("Cache-Control","private, no-store");
  return res.status(200).send(Buffer.from(await new Response(blob.stream).arrayBuffer()));
}