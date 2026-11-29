import { get } from "@vercel/blob";
import { sendJson } from "../lib/server.js";
const allowed = new Set(["image/jpeg","image/png","image/webp"]);
export default async function handler(req,res) {
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  const pathname = String(req.query?.pathname || "");
  if (!pathname.startsWith("media/public/") || pathname.includes("..")) return sendJson(res,404,{error:"Image introuvable."});
  try {
    const result = await get(pathname,{access:"private"});
    if (!result || result.statusCode!==200 || !result.stream) return sendJson(res,404,{error:"Image introuvable."});
    const contentType = result.blob?.contentType || "application/octet-stream";
    if (!allowed.has(contentType)) return sendJson(res,415,{error:"Type d’image non autorisé."});
    res.setHeader("Content-Type",contentType);
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Cache-Control","public, max-age=3600, s-maxage=86400");
    return res.status(200).send(Buffer.from(await new Response(result.stream).arrayBuffer()));
  } catch (error) { console.error("public media error",error); return sendJson(res,404,{error:"Image introuvable."}); }
}