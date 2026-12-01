import { assertSameOrigin, checkRateLimit, getClientIp, getJsonBody, newId, sendJson, writePrivateJson } from "../lib/server.js";
const clean=(value,max=500)=>String(value ?? "").trim().slice(0,max);
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "POST") return sendJson(res,405,{error:"Méthode non autorisée."});
  if (!assertSameOrigin(req)) return sendJson(res,403,{error:"Origine de la demande non autorisée."});
  const body = getJsonBody(req);
  if (clean(body.website,200)) return sendJson(res,200,{ok:true});
  if (!(await checkRateLimit("public-lead",getClientIp(req),8,60*60*1000))) return sendJson(res,429,{error:"Trop de demandes depuis cette connexion. Réessayez plus tard."});
  const lead = {
    id:newId(),createdAt:new Date().toISOString(),status:"new",
    requestType:String(body.requestType || ""),
    subject:clean(body.subject,180),
    name:clean(body.name,120),company:clean(body.company,160),position:clean(body.position,120),
    email:clean(body.email,180).toLowerCase(),phone:clean(body.phone,50),country:clean(body.country,100),
    product:clean(body.product,180),reference:clean(body.reference,120),
    incineratorSector:clean(body.incineratorSector,160),incineratorProcess:clean(body.incineratorProcess,700),
    incineratorVolume:clean(body.incineratorVolume,120),incineratorSite:clean(body.incineratorSite,180),
    incineratorCapacity:clean(body.incineratorCapacity,120),incineratorSupport:clean(body.incineratorSupport,160),
    quantity:clean(body.quantity,40),unit:clean(body.unit,30),packaging:clean(body.packaging,80),destination:clean(body.destination,160),
    desiredDate:clean(body.desiredDate,80),application:clean(body.application,500),message:clean(body.message,3000),
    privacyConsent:body.privacyConsent === true,attachmentPathname:clean(body.attachmentPathname,240)
  };
  if (!["contact","quote","order","datasheet"].includes(lead.requestType)) return sendJson(res,400,{error:"Type de demande invalide."});
  if (!lead.name || !lead.company || !lead.subject || !lead.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) || !lead.phone || !lead.country || !lead.product) return sendJson(res,400,{error:"Vérifiez les champs obligatoires du formulaire."});
  if (!lead.privacyConsent) return sendJson(res,400,{error:"Votre consentement au traitement de la demande est obligatoire."});
  const isIncineratorRequest = lead.product.toLowerCase().includes("incinérateur");
  if (["order","quote"].includes(lead.requestType) && !isIncineratorRequest) {
    const quantity = Number(lead.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0 || !["kg","tonnes","sacs","big bags"].includes(lead.unit) || !["Big bag 550 kg","Sac 25 kg","À préciser"].includes(lead.packaging) || !lead.destination) return sendJson(res,400,{error:"Pour un devis ou une commande de produit, indiquez une quantité valide, une unité, un conditionnement et une destination."});
  }
  if (lead.requestType === "datasheet" && !lead.reference) return sendJson(res,400,{error:"Pour une fiche technique, indiquez la référence précise souhaitée."});
  if (lead.attachmentPathname && (!/^incoming\/[A-Za-z0-9._-]{1,220}$/.test(lead.attachmentPathname) || lead.attachmentPathname.includes(".."))) return sendJson(res,400,{error:"Pièce jointe non autorisée."});
  const date = new Date();
  const pathname = "leads/"+date.getUTCFullYear()+"/"+String(date.getUTCMonth()+1).padStart(2,"0")+"/"+Date.now()+"-"+lead.id+".json";
  await writePrivateJson(pathname,lead);
  return sendJson(res,201,{ok:true,id:lead.id,message:"Votre demande a été enregistrée. Elle est disponible dans l’espace de gestion SI Consulting.",whatsapp:process.env.CONTACT_WHATSAPP || "22377198080"});
}