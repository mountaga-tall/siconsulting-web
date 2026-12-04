import { getSiteContent, getWhatsAppNumber, sendJson } from "../lib/server.js";
export default async function handler(req,res) {
  if (req.method !== "GET") return sendJson(res,405,{error:"Méthode non autorisée."});
  try {
    const content = await getSiteContent();
    const settings = {...(content.settings || {})};
    settings.whatsapp = getWhatsAppNumber(settings);
    res.setHeader("Cache-Control","public, s-maxage=60, stale-while-revalidate=300");
    return sendJson(res,200,{settings,home:content.home || {},pages:content.pages || {},pageTranslations:content.pageTranslations || {},products:content.products || {},services:content.services || [],news:(Array.isArray(content.news)?content.news:[]).filter(item=>item && item.published === true)});
  } catch (error) { console.error("site-content error",error); return sendJson(res,503,{error:"Contenu dynamique temporairement indisponible."}); }
}