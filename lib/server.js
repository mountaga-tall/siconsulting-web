import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";

export const SESSION_COOKIE = "si_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const DEFAULT_CONTENT = {
  settings: {
    companyName: "SI Consulting SARL",
    email: "ibrahim.sangare@siconsulting.com",
    managerEmail: "bilkon.kouyate@siconsulting.com",
    phone: "+223 77 19 80 80",
    phoneInternational: "+49 176 621 76 721",
    whatsapp: "4917662176721",
    address: "Kalabancoura, Rue 571, Porte 987, Bamako, Mali",
    manufacturer: "Donau Carbon GmbH",
    manufacturerAddress: "Gwinnerstraße 27–33, 60388 Frankfurt am Main, Allemagne",
    coverage: ["Mali", "Burkina Faso", "Côte d’Ivoire", "Sénégal", "Niger", "Guinée"],
    images: {hero:"/images/recuperation%20or.webp",carbon:"/images/charbon%20actif.webp",water:"/images/traitement%20eau.webp",air:"/images/filtration.webp",food:"/images/purification%20liquide.webp",brand:"/images/donau-carbon-brand.webp",event:"/images/sirexe_2026_photo_01_max_quality.webp"}
  },
  home: {
    headline: "Des solutions de charbon actif pour les mines et l’industrie en Afrique de l’Ouest",
    lead: "SI Consulting SARL accompagne les entreprises minières et industrielles dans leurs besoins en charbon actif et en solutions de traitement. En collaboration avec Donau Carbon GmbH, fabricant allemand basé à Francfort-sur-le-Main, nous proposons des solutions destinées notamment à la récupération de l’or, au traitement de l’eau et à différentes applications industrielles.",
    priority: "ALCARBON® IC55-AFG"
  },
  pages: {},
  products: {
    carbon: {
      title: "ALCARBON®", priority: "IC55-AFG",
      references: ["IC55-AFG", "IC60", "IC55 Standard", "IC50"],
      sizes: ["6x12", "8x16"], circuits: ["CIP", "CIL", "CIC"],
      benefits: ["Dureté et résistance à l’abrasion", "Faible proportion de plaquettes", "Limitation des fines et de l’attrition", "Niveau d’activation contrôlé", "Bonnes performances générales d’adsorption de l’or"],
      note: "Les références, granulométries proposées et caractéristiques détaillées doivent être confirmées par Donau Carbon GmbH pour chaque offre.",
      publicSummary: "Charbons actifs granulaires ALCARBON® pour les circuits CIP, CIL et CIC. IC55-AFG en priorité ; IC60, IC55 Standard et IC50 selon le besoin et la référence proposée."
    },
    water: {
      title: "HYDRAFFIN®",
      applications: ["Eau potable", "Dépollution des eaux souterraines", "Lixiviats de décharges", "Eaux de process", "Eaux usées"],
      references: ["HYDRAFFIN 30N", "HYDRAFFIN CC 12x40"],
      note: "Les applications exactes de chaque qualité et référence doivent être vérifiées sur la documentation officielle du fabricant.",
      publicSummary: "HYDRAFFIN® : solutions de charbon actif pour eau potable, eaux souterraines, lixiviats, eaux de process et eaux usées, selon la qualité adaptée."
    },
    air: {
      title: "SUPERSORBON® · OXORBON® · DESOREX®",
      forms: ["Charbon actif extrudé cylindrique", "Charbon actif granulaire", "Charbon actif pulvérulent", "Charbon actif imprégné"],
      applications: ["Purification de l’air et des gaz", "Traitement de flux gazeux", "Réduction de certains composés indésirables"],
      methods: ["Filtres à lit fixe", "Dosage direct pour les qualités pulvérulentes"],
      note: "Les applications cimenteries, références et qualités commercialisables dans la zone de SI Consulting restent soumises à confirmation du fabricant.",
      publicSummary: "SUPERSORBON®, OXORBON® et DESOREX® : charbons actifs extrudés, granulaires, pulvérulents ou imprégnés, pour applications de purification de l’air et des gaz validées par le fabricant."
    },
    food: {
      title: "CARBOPAL® · EPIBON®",
      applications: ["Solutions sucrées et glucose", "Huiles et graisses alimentaires", "Glutamate, épices et assaisonnements", "Vin, bière et boissons", "Concentrés de fruits et extraits végétaux", "Produits chimiques et pharmaceutiques"],
      note: "Les applications et qualités appropriées doivent être confirmées par Donau Carbon GmbH avant toute proposition.",
      publicSummary: "CARBOPAL® et EPIBON® : solutions de traitement et purification de liquides pour les secteurs alimentaire, chimique et pharmaceutique, selon les qualités disponibles."
    },
    supply: {
      packaging: ["Big bag de 550 kg", "Sac de 25 kg"],
      sourcing: "Indonésie ou Inde selon la référence et le lot disponible.",
      indicativeLeadTime: "Environ 2 à 3 mois, à confirmer pour chaque commande selon la référence, l’origine, la disponibilité, le transport et la destination."
    }
  },
  services: [
    "Conseil et orientation technique",
    "Accompagnement commercial",
    "Coordination des approvisionnements",
    "Suivi client avant et après commande",
    "Fourniture d’incinérateurs sur demande pour le charbon actif usagé"
  ],
  news: [{
    id: "sirexe-2026", title: "SI Consulting au SIREXE 2026",
    date: "18–22 novembre 2026",
    summary: "Rencontres avec les acteurs miniers, présentation des solutions de charbon actif et échanges autour de nouvelles collaborations en Côte d’Ivoire.",
    image: "/images/sirexe_2026_photo_01_max_quality.webp", published: true
  }]
};

export function sendJson(res, status, payload) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(status).send(JSON.stringify(payload));
}
export function getJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}
export function assertSameOrigin(req) {
  const origin = String(req.headers.origin || "");
  const host = String(req.headers.host || "").toLowerCase();
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) return false;
    return parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}
export function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  return typeof forwarded === "string" ? forwarded.split(",")[0].trim() : (req.socket?.remoteAddress || "unknown");
}
function cookieValue(req, name) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const pieces = part.trim().split("=");
    if (pieces.shift() === name) return decodeURIComponent(pieces.join("="));
  }
  return "";
}
export function createSessionToken(username) {
  if (!process.env.ADMIN_SESSION_SECRET) throw new Error("ADMIN_SESSION_SECRET is missing");
  const payload = Buffer.from(JSON.stringify({sub:username, exp:Math.floor(Date.now()/1000)+SESSION_TTL_SECONDS})).toString("base64url");
  const signature = createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(payload).digest("base64url");
  return payload + "." + signature;
}
export function verifySession(req) {
  const token = cookieValue(req, SESSION_COOKIE);
  if (!token || !process.env.ADMIN_SESSION_SECRET) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(payload).digest();
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return session.sub === (process.env.ADMIN_USERNAME || "admin") && Number(session.exp) > Math.floor(Date.now()/1000);
  } catch { return false; }
}
export function setSessionCookie(res, token, maxAge = SESSION_TTL_SECONDS) {
  res.setHeader("Set-Cookie", SESSION_COOKIE + "=" + encodeURIComponent(token) + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge);
}
export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", SESSION_COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0");
}
function verifyPasswordHash(password, encoded) {
  if (typeof encoded !== "string") return false;
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const n = Number(parts[1]), r = Number(parts[2]), p = Number(parts[3]);
  if (![n,r,p].every(Number.isSafeInteger) || n < 2 || n > 32768 || r < 1 || r > 16 || p < 1 || p > 4) return false;
  const salt = Buffer.from(parts[4], "hex"), expected = Buffer.from(parts[5], "hex");
  if (salt.length < 16 || expected.length < 32 || expected.length > 128) return false;
  try {
    const derived = scryptSync(password, salt, expected.length, {N:n,r,p,maxmem:128*1024*1024});
    return timingSafeEqual(derived, expected);
  } catch { return false; }
}
export async function verifyAdminPassword(password) {
  const config = await readPrivateJson("cms/admin-auth.json", null);
  // The environment hash was rotated on 2026-11-30. Prefer it over any
  // older Blob record, then let a later admin password change take over.
  const envHashUpdatedAt = Date.parse("2026-11-30T18:07:26.793Z");
  const blobUpdatedAt = Date.parse(config?.updatedAt || "");
  const blobIsNewer = Number.isFinite(blobUpdatedAt) && blobUpdatedAt > envHashUpdatedAt;
  const hash = blobIsNewer
    ? config.passwordHash
    : (process.env.ADMIN_PASSWORD_HASH || config?.passwordHash);
  return verifyPasswordHash(password, hash);
}
export function hashAdminPassword(password) {
  const salt = randomBytes(16), n = 16384, r = 8, p = 1, length = 64;
  const derived = scryptSync(password, salt, length, {N:n,r,p,maxmem:128*1024*1024});
  return "scrypt$" + n + "$" + r + "$" + p + "$" + salt.toString("hex") + "$" + derived.toString("hex");
}
export async function requireAdmin(req, res) {
  const method = String(req.method || "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && !assertSameOrigin(req)) {
    sendJson(res, 403, {error:"Origine de modification non autorisée."});
    return false;
  }
  if (!verifySession(req)) { sendJson(res, 401, {error:"Authentification requise."}); return false; }
  return true;
}
export async function readPrivateJson(pathname, fallback = null) {
  try {
    const result = await get(pathname, {access:"private"});
    if (!result || result.statusCode !== 200 || !result.stream) return fallback;
    return await new Response(result.stream).json();
  } catch (error) {
    if (error?.status === 404 || error?.statusCode === 404) return fallback;
    throw error;
  }
}
export async function writePrivateJson(pathname, value) {
  return put(pathname, JSON.stringify(value), {
    access:"private", contentType:"application/json; charset=utf-8",
    allowOverwrite:true, addRandomSuffix:false
  });
}
export async function readPrivateBuffer(pathname) {
  const result = await get(pathname, {access:"private"});
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  return {buffer:Buffer.from(await new Response(result.stream).arrayBuffer()),contentType:result.blob?.contentType || "application/octet-stream",size:result.blob?.size || 0};
}
export async function listPrivateBlobs(prefix, maxItems = 1000) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({prefix,limit:Math.min(1000,maxItems-blobs.length),cursor});
    blobs.push(...(page.blobs || []));
    cursor = page.cursor;
  } while (cursor && blobs.length < maxItems);
  return blobs.slice(0,maxItems);
}
export async function readAllJsonBlobs(prefix, maxItems = 300) {
  const blobs = await listPrivateBlobs(prefix,maxItems);
  const rows = await Promise.all(blobs.map(async blob => {
    try {
      const data = await readPrivateJson(blob.pathname,null);
      return data ? {...data,storagePath:blob.pathname} : null;
    } catch (error) { console.error("Could not read record",blob.pathname,error); return null; }
  }));
  return rows.filter(Boolean);
}
export async function checkRateLimit(namespace, identity, limit, windowMs) {
  const digest = createHash("sha256").update(String(identity)).digest("hex").slice(0,32);
  const pathname = "rate/" + namespace + "-" + digest + ".json";
  const now = Date.now();
  const entry = await readPrivateJson(pathname,{startAt:now,count:0});
  if (now - Number(entry.startAt) > windowMs) { entry.startAt = now; entry.count = 0; }
  if (Number(entry.count) >= limit) return false;
  entry.count = Number(entry.count || 0) + 1;
  await writePrivateJson(pathname,entry);
  return true;
}

export function getWhatsAppNumber(settings = {}) {
  const digits = value => String(value ?? "").replace(/\D/g,"");
  const configured = digits(settings.whatsapp);
  const local = digits(settings.phone);
  const international = digits(settings.phoneInternational);
  const candidates = [
    configured && configured !== local ? configured : "",
    international,
    "4917662176721"
  ];
  return candidates.find(value => /^\d{8,15}$/.test(value)) || "4917662176721";
}

export async function getSiteContent() {
  return readPrivateJson("cms/site-content.json",DEFAULT_CONTENT);
}
export async function saveSiteContent(content) {
  return writePrivateJson("cms/site-content.json",content);
}

export async function writeAuditEvent(action, entity, entityId, summary) {
  try {
    const pathname = "cms/audit-log.json";
    const existing = await readPrivateJson(pathname,[]);
    const entry = {
      id:newId(),
      at:new Date().toISOString(),
      actor:String(process.env.ADMIN_USERNAME || "admin").slice(0,120),
      action:String(action || "update").slice(0,40),
      entity:String(entity || "record").slice(0,60),
      entityId:String(entityId || "").slice(0,180),
      summary:String(summary || "").slice(0,300)
    };
    const rows = Array.isArray(existing) ? existing : [];
    await writePrivateJson(pathname,[entry,...rows].slice(0,1000));
    return entry;
  } catch(error) {
    console.error("Admin audit event could not be stored",error);
    return null;
  }
}

export async function streamPrivateBlob(res, pathname, {download=false} = {}) {
  const result = await get(pathname,{access:"private"});
  if (!result || result.statusCode !== 200 || !result.stream) return sendJson(res,404,{error:"Fichier introuvable."});
  const filename = pathname.split("/").pop().replace(/["\\\r\n]/g,"");
  res.setHeader("Content-Type",result.blob?.contentType || "application/octet-stream");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Cache-Control","private, no-store");
  if (download) res.setHeader("Content-Disposition",'attachment; filename="' + filename + '"');
  return res.status(200).send(Buffer.from(await new Response(result.stream).arrayBuffer()));
}
export function safeBasename(input) {
  const leaf = String(input || "file").split(/[\\/]/).pop();
  const cleaned = leaf.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]+/g,"-").replace(/-+/g,"-").slice(0,90);
  return cleaned || "file";
}
export async function readRawBody(req, maxBytes = MAX_UPLOAD_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) { const error = new Error("Fichier trop volumineux."); error.statusCode = 413; throw error; }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks,size);
}
export function allowedFileType(kind, contentType, buffer) {
  if (kind === "media") {
    if (!["image/jpeg","image/png","image/webp"].includes(contentType)) return false;
    if (contentType === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (contentType === "image/png") return buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    if (contentType === "image/webp") return buffer.toString("ascii",0,4) === "RIFF" && buffer.toString("ascii",8,12) === "WEBP";
  }
  if (kind === "document" || kind === "attachment") {
    if (contentType === "application/pdf") return buffer.toString("ascii",0,5) === "%PDF-";
    if (["application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(contentType)) return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  return false;
}
export function newId() { return randomUUID(); }
export async function deletePrivateBlob(pathname) { return del(pathname); }
