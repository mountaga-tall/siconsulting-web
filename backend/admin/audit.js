import { readPrivateJson, requireAdmin, sendJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  const events=await readPrivateJson("cms/audit-log.json",[]);
  return sendJson(res,200,{events:(Array.isArray(events)?events:[]).slice(0,200)});
}
