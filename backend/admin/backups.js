import { list } from "@vercel/blob";
import { requireAdmin, sendJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  const result = await list({prefix:"backups/",limit:1000});
  const backups = (result.blobs || []).map(item=>({pathname:item.pathname,uploadedAt:item.uploadedAt,size:item.size})).sort((a,b)=>String(b.pathname).localeCompare(String(a.pathname)));
  return sendJson(res,200,{backups});
}