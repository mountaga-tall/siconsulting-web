import { assertSameOrigin, checkRateLimit, createSessionToken, getClientIp, getJsonBody, sendJson, setSessionCookie, verifyAdminPassword } from "../../lib/server.js";
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  if (!assertSameOrigin(req)) return sendJson(res,403,{error:"Origine de connexion non autorisée."});
  const body = getJsonBody(req), username = String(body.username || "").slice(0,80), password = String(body.password || "");
  if (!username || !password || password.length > 256) return sendJson(res,400,{error:"Identifiants manquants."});
  if (!(await checkRateLimit("admin-login",getClientIp(req),8,15*60*1000))) return sendJson(res,429,{error:"Trop de tentatives. Réessayez dans 15 minutes."});
  if (username !== (process.env.ADMIN_USERNAME || "admin") || !(await verifyAdminPassword(password))) return sendJson(res,401,{error:"Identifiants incorrects."});
  setSessionCookie(res,createSessionToken(username));
  return sendJson(res,200,{ok:true,message:"Connexion administrateur réussie."});
}