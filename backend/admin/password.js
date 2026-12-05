import { getJsonBody, hashAdminPassword, requireAdmin, sendJson, writeAuditEvent, writePrivateJson } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  const password = String(getJsonBody(req).password || "");
  if (password.length < 16 || password.length > 128) return sendJson(res,400,{error:"Utilisez un mot de passe de 16 à 128 caractères."});
  await writePrivateJson("cms/admin-auth.json",{passwordHash:hashAdminPassword(password),updatedAt:new Date().toISOString()});
  await writeAuditEvent("security","admin-auth","admin","Mot de passe administrateur modifié.");
  return sendJson(res,200,{ok:true,message:"Mot de passe modifié. Déconnectez-vous puis reconnectez-vous avec le nouveau mot de passe."});
}