import { sendJson } from "../lib/server.js";
import adminAttachment from "../backend/admin/attachment.js";
import adminAudit from "../backend/admin/audit.js";
import adminQuotes from "../backend/admin/quotes.js";
import adminBackups from "../backend/admin/backups.js";
import adminContent from "../backend/admin/content.js";
import adminDocumentLink from "../backend/admin/document-link.js";
import adminDocument from "../backend/admin/document.js";
import adminDocuments from "../backend/admin/documents.js";
import adminExport from "../backend/admin/export.js";
import adminLeads from "../backend/admin/leads.js";
import adminPassword from "../backend/admin/password.js";
import adminRestore from "../backend/admin/restore.js";
import adminUpload from "../backend/admin/upload.js";
import authLogin from "../backend/auth/login.js";
import authSession from "../backend/auth/session.js";
import backup from "../backend/backup.js";
import leadAttachment from "../backend/lead-attachment.js";
import leads from "../backend/leads.js";
import media from "../backend/media.js";
import requestedDocument from "../backend/requested-document.js";
import siteContent from "../backend/site-content.js";

export const config = { api: { bodyParser: false } };

export const API_ROUTES = {
  "/api/admin/attachment": adminAttachment,
  "/api/admin/audit": adminAudit,
  "/api/admin/quotes": adminQuotes,
  "/api/admin/backups": adminBackups,
  "/api/admin/content": adminContent,
  "/api/admin/document-link": adminDocumentLink,
  "/api/admin/document": adminDocument,
  "/api/admin/documents": adminDocuments,
  "/api/admin/export": adminExport,
  "/api/admin/leads": adminLeads,
  "/api/admin/password": adminPassword,
  "/api/admin/restore": adminRestore,
  "/api/admin/upload": adminUpload,
  "/api/auth/login": authLogin,
  "/api/auth/session": authSession,
  "/api/backup": backup,
  "/api/lead-attachment": leadAttachment,
  "/api/leads": leads,
  "/api/media": media,
  "/api/requested-document": requestedDocument,
  "/api/site-content": siteContent
};

async function parseJsonBody(req, res) {
  if (req.body !== undefined && req.body !== null) return true;
  const contentType = String(req.headers["content-type"] || "");
  if (!/^application\/(?:[a-z0-9.-]+\+)?json(?:\s*;|$)/i.test(contentType)) return true;

  const maxBytes = 512 * 1024;
  const declaredLength = Number(req.headers["content-length"] || 0);
  if (declaredLength > maxBytes) {
    sendJson(res, 413, { error: "La requête dépasse la taille autorisée." });
    return false;
  }

  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) {
        sendJson(res, 413, { error: "La requête dépasse la taille autorisée." });
        return false;
      }
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks, size).toString("utf8");
    if (!raw.trim()) {
      req.body = {};
      return true;
    }
    try {
      req.body = JSON.parse(raw);
      return true;
    } catch {
      sendJson(res, 400, { error: "Corps JSON invalide." });
      return false;
    }
  } catch (error) {
    console.error("API request body error", error);
    sendJson(res, 400, { error: "Impossible de lire la requête." });
    return false;
  }
}

export function resolveRoutePath(req) {
  try {
    const pathname = new URL(String(req.url || "/"), "https://router.invalid").pathname.replace(/\/+$/, "") || "/";
    if (API_ROUTES[pathname]) return pathname;
  } catch { /* use the catch-all route parameter below */ }

  const wildcard = req.query?.path;
  const parts = Array.isArray(wildcard) ? wildcard : (wildcard ? [wildcard] : []);
  const fallback = "/api/" + parts.map(String).join("/");
  return API_ROUTES[fallback] ? fallback : "";
}

export default async function handler(req, res) {
  const routePath = resolveRoutePath(req);
  const routeHandler = API_ROUTES[routePath];
  if (!routeHandler) return sendJson(res, 404, { error: "Route API introuvable." });

  if (!await parseJsonBody(req, res)) return;
  try {
    return await routeHandler(req, res);
  } catch (error) {
    console.error("API route failed", routePath, error);
    if (!res.headersSent) return sendJson(res, 500, { error: "Une erreur serveur est survenue. Réessayez plus tard." });
    return res.end();
  }
}
