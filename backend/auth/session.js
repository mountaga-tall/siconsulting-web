import { clearSessionCookie, requireAdmin, sendJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (req.method === "GET") {
    if (!(await requireAdmin(req,res))) return;
    return sendJson(res,200,{authenticated:true,username:process.env.ADMIN_USERNAME || "admin"});
  }
  if (req.method === "POST") { clearSessionCookie(res); return sendJson(res,200,{authenticated:false}); }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}