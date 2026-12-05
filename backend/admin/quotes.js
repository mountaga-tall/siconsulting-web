import { getJsonBody, newId, readPrivateJson, requireAdmin, sendJson, writeAuditEvent, writePrivateJson } from "../../lib/server.js";

const STORE_PATH = "cms/quotes.json";
const STATUSES = new Set(["draft","sent","accepted","rejected","expired"]);
const CURRENCIES = new Set(["XOF","EUR","USD"]);
const clean = (value,max=500) => String(value ?? "").trim().slice(0,max);

export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  const quotes = await readPrivateJson(STORE_PATH,[]);
  if (req.method === "GET") return sendJson(res,200,{quotes});
  if (req.method === "POST") {
    const body = getJsonBody(req);
    const year = new Date().getUTCFullYear();
    const quotePrefix = "SI-"+year+"-";
    const nextSequence = quotes.reduce((max,item)=>{
      const value=String(item.quoteNumber||"");
      if(!value.startsWith(quotePrefix))return max;
      const number=Number(value.slice(quotePrefix.length));
      return Number.isSafeInteger(number)?Math.max(max,number):max;
    },0)+1;
    const quote = {
      id:newId(),
      quoteNumber:quotePrefix+String(nextSequence).padStart(4,"0"),
      createdAt:new Date().toISOString(),
      status:"draft",
      leadStoragePath:clean(body.leadStoragePath,240),
      clientName:clean(body.clientName,160),
      company:clean(body.company,180),
      email:clean(body.email,180).toLowerCase(),
      subject:clean(body.subject,180),
      product:clean(body.product,180),
      reference:clean(body.reference,120),
      description:clean(body.description,500),
      quantity:Number(body.quantity),
      unit:clean(body.unit,40),
      unitPrice:Number(body.unitPrice),
      currency:CURRENCIES.has(body.currency)?body.currency:"XOF",
      packaging:clean(body.packaging,120),
      destination:clean(body.destination,180),
      validity:clean(body.validity,20),
      paymentTerms:clean(body.paymentTerms,500),
      deliveryTerms:clean(body.deliveryTerms,500),
      notes:clean(body.notes,1200)
    };
    if (!quote.clientName || !quote.company || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quote.email) ||
        !quote.subject || !quote.product || !quote.description || !quote.unit ||
        !Number.isFinite(quote.quantity) || quote.quantity<=0 ||
        !Number.isFinite(quote.unitPrice) || quote.unitPrice<0 ||
        !quote.packaging || !quote.destination || !/^\d{4}-\d{2}-\d{2}$/.test(quote.validity) || !Number.isFinite(Date.parse(quote.validity+"T00:00:00Z"))) {
      return sendJson(res,400,{error:"Complétez le client, le produit, la quantité, le prix, le conditionnement, la destination et la validité du devis."});
    }
    quote.total = Math.round(quote.quantity*quote.unitPrice*100)/100;
    quotes.unshift(quote);
    await writePrivateJson(STORE_PATH,quotes.slice(0,500));
    await writeAuditEvent("create","quote",quote.id,"Devis "+quote.quoteNumber+" créé pour "+quote.company);
    return sendJson(res,201,{ok:true,quote});
  }
  if (req.method === "PATCH") {
    const body=getJsonBody(req);
    const quote=quotes.find(item=>item.id===body.id);
    if(!quote)return sendJson(res,404,{error:"Devis introuvable."});
    if(!STATUSES.has(body.status))return sendJson(res,400,{error:"Statut de devis invalide."});
    quote.status=body.status;
    quote.updatedAt=new Date().toISOString();
    await writePrivateJson(STORE_PATH,quotes);
    await writeAuditEvent("update","quote",quote.id,"Statut du devis "+quote.quoteNumber+" : "+quote.status);
    return sendJson(res,200,{ok:true,quote});
  }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}
