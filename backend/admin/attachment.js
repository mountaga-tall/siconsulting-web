import { requireAdmin, sendJson, streamPrivateBlob } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  const pathname = String(req.query?.pathname || "");
  if (!pathname.startsWith("incoming/") || pathname.includes("..")) return sendJson(res,404,{error:"Pièce jointe introuvable."});
  return streamPrivateBlob(res,pathname,{download:true});
}
