import { put } from "@vercel/blob";
import { allowedFileType, readRawBody, requireAdmin, safeBasename, sendJson } from "../../lib/server.js";
export const config = {api:{bodyParser:false}};
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  try {
    const kind = String(req.query?.kind || "document");
    if (!["media","document"].includes(kind)) return sendJson(res,400,{error:"Type de fichier invalide."});
    const buffer = await readRawBody(req,4*1024*1024);
    const contentType = String(req.headers["x-file-type"] || "").toLowerCase();
    let decodedFilename;
    try {
      decodedFilename = decodeURIComponent(String(req.headers["x-file-name"] || "fichier"));
    } catch {
      return sendJson(res,400,{error:"Nom de fichier invalide."});
    }
    const filename = safeBasename(decodedFilename);
    if (!allowedFileType(kind,contentType,buffer)) return sendJson(res,415,{error:kind==="media"?"Formats autorisés : JPG, PNG et WebP.":"Formats autorisés : PDF, DOCX et XLSX."});
    const prefix = kind==="media"?"media/public":"documents";
    const blob = await put(prefix+"/"+Date.now()+"-"+filename,buffer,{access:"private",addRandomSuffix:true,contentType,cacheControlMaxAge:kind==="media"?86400:60});
    return sendJson(res,201,{ok:true,pathname:blob.pathname,filename,contentType,url:kind==="media"?"/api/media?pathname="+encodeURIComponent(blob.pathname):null});
  } catch (error) {
    console.error("admin upload error",error);
    return sendJson(res,error.statusCode || 500,{error:error.statusCode===413?error.message:"Impossible de téléverser ce fichier."});
  }
}