import { put } from "@vercel/blob";
import { allowedFileType, assertSameOrigin, checkRateLimit, getClientIp, readRawBody, safeBasename, sendJson } from "../lib/server.js";
export const config = {api:{bodyParser:false}};
export default async function handler(req,res) {
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  if (!assertSameOrigin(req)) return sendJson(res,403,{error:"Origine de téléversement non autorisée."});
  if (!(await checkRateLimit("lead-file",getClientIp(req),5,60*60*1000))) return sendJson(res,429,{error:"Trop de pièces jointes depuis cette connexion."});
  try {
    const buffer = await readRawBody(req,3*1024*1024);
    const contentType = String(req.headers["x-file-type"] || "").toLowerCase();
    let decodedFilename;
    try {
      decodedFilename = decodeURIComponent(String(req.headers["x-file-name"] || "document"));
    } catch {
      return sendJson(res, 400, { error: "Nom de fichier invalide." });
    }
    const filename = safeBasename(decodedFilename);
    if (!allowedFileType("attachment",contentType,buffer)) return sendJson(res,415,{error:"Formats autorisés : PDF, DOCX et XLSX."});
    const blob = await put("incoming/"+Date.now()+"-"+filename,buffer,{access:"private",addRandomSuffix:true,contentType,cacheControlMaxAge:60});
    return sendJson(res,201,{ok:true,pathname:blob.pathname,filename,size:buffer.length});
  } catch (error) {
    console.error("lead attachment error",error);
    return sendJson(res,error.statusCode || 500,{error:error.statusCode===413?error.message:"Impossible de téléverser la pièce jointe."});
  }
}