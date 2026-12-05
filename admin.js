const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
let state = {content:null,leads:[],documents:[],backups:[],quotes:[],audit:[]};

const PAGE_EDITORS = {
  home: {path:"accueil.html",fields:[
    ["home.hero.title1","Titre principal — première ligne"],["home.hero.title2","Titre principal — seconde ligne"],["home.hero.lead","Présentation principale"],
    ["home.solutions.lead","Introduction des solutions"],["home.gold.title","Titre — charbon actif"],["home.gold.lead","Texte — charbon actif"],
    ["home.water.title","Titre — traitement de l’eau"],["home.water.lead","Texte — traitement de l’eau"],["home.carbon.lead","Introduction ALCARBON®"],
    ["home.global.title","Titre — accompagnement"],["home.global.lead","Texte — accompagnement"],["home.news.title1","Actualités — première partie"],
    ["home.news.title2","Actualités — seconde partie"],["home.news.lead","Introduction des actualités"]
  ]},
  products: {path:"produits.html",fields:[
    ["solutions.hero.lead","Introduction de la page"],["solutions.carbon.title","Titre ALCARBON®"],["solutions.water.title","Titre HYDRAFFIN®"],
    ["solutions.air.title","Titre air et gaz"],["solutions.food.title","Titre alimentaire et chimie"],
    ["solutions.supply.title","Titre approvisionnement"],["solutions.cta.title","Titre de conclusion"]
  ]},
  incinerator: {path:"incinerateur.html",fields:[["solutions.incinerator.title","Titre — incinérateur sur demande"]]},
  documentation: {path:"documentation.html",fields:[
    ["technology.hero.lead","Introduction de la page"],["technology.carbon.title","Titre charbon actif minier"],["technology.carbon.lead","Texte charbon actif minier"],
    ["technology.water.title","Titre traitement de l’eau"],["technology.water.lead","Texte traitement de l’eau"],
    ["technology.incinerator.title","Titre — incinérateur sur demande"],["technology.incinerator.lead","Texte — incinérateur sur demande"],
    ["technology.air.title","Titre air et gaz"],["technology.air.lead","Texte air et gaz"],
    ["technology.food.title","Titre agroalimentaire et chimie"],["technology.food.lead","Texte agroalimentaire et chimie"],
    ["technology.disclaimer","Mention technique"]
  ]},
  enterprise: {path:"entreprise.html",fields:[
    ["expertise.hero.lead","Introduction de la page"],["expertise.statement.title","Titre — notre approche"],["expertise.statement.text1","Présentation — paragraphe 1"],
    ["expertise.statement.text2","Présentation — paragraphe 2"],["expertise.approach.lead","Introduction de l’accompagnement"],
    ["expertise.local.title","Titre — présence régionale"],["expertise.local.lead","Texte — présence régionale"],
    ["expertise.region.title","Titre — échanges et coordination"],["expertise.region.lead","Texte — échanges et coordination"]
  ]},
  news: {path:"actualites.html",fields:[
    ["news.hero.title1","Titre — première partie"],["news.hero.title2","Titre — seconde partie"],["news.hero.lead","Introduction des actualités"],
    ["news.gallery.title","Titre de la galerie"],["news.gallery.lead","Introduction de la galerie"],["news.gallery.rights","Note relative aux photographies"],
    ["news.contact.title","Titre — contact"]
  ]},
  coordinates: {path:"coordonnees.html",fields:[
    ["contact.hero.lead","Introduction de la page"],["contact.aside.title","Titre du bloc contact"],["contact.aside.lead","Texte du bloc contact"],
    ["contact.form.title","Titre du formulaire"],["contact.form.lead","Introduction du formulaire"]
  ]}
};


async function api(url, options={}) {
  const response = await fetch(url,{credentials:"same-origin",...options,headers:{...(options.headers||{})}});
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) throw new Error(payload?.error || "La requête a échoué.");
  return payload;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function setStatus(id,message,error=false) {
  const el=$("#"+id);
  if(el){el.textContent=message||"";el.classList.toggle("error",!!error);}
}
function switchTab(name) {
  $$("[data-tab]").forEach(btn=>btn.classList.toggle("active",btn.dataset.tab===name));
  $$("[data-section]").forEach(section=>section.classList.toggle("active",section.dataset.section===name));
}
async function refreshState() {
  const results = await Promise.all([
    api("/api/admin/content"),api("/api/admin/leads"),api("/api/admin/documents"),api("/api/admin/backups"),api("/api/admin/quotes"),api("/api/admin/audit")
  ]);
  state={content:results[0].content,leads:results[1].leads||[],documents:results[2].documents||[],backups:results[3].backups||[],quotes:results[4].quotes||[],audit:results[5].events||[]};
  state.content.pages=state.content.pages||{};populateContent();renderPageEditor();renderNews();renderLeads();renderDocuments();renderBackups();renderQuotes();populateQuoteLeadSelect();renderAudit();renderOverview();
}
function populateContent() {
  const settings=state.content.settings||{}, home=state.content.home||{};
  const whatsapp=String(settings.whatsapp||"").replace(/\D/g,"");
  const maliPhone=String(settings.phone||"").replace(/\D/g,"");
  const officialWhatsapp=whatsapp && whatsapp!==maliPhone ? whatsapp : (String(settings.phoneInternational||"").replace(/\D/g,"") || "4917662176721");
  const values={
    settingEmail:settings.email,settingManagerEmail:settings.managerEmail,settingPhone:settings.phone,
    settingPhoneInternational:settings.phoneInternational,settingWhatsapp:officialWhatsapp,
    settingCompany:settings.companyName,settingAddress:settings.address,
    settingManufacturerAddress:settings.manufacturerAddress,settingCoverage:(settings.coverage||[]).join(", "),
    homeHeadline:home.headline,homeLead:home.lead,homePriority:home.priority,
    productCarbonSummary:state.content.products?.carbon?.publicSummary,
    productWaterSummary:state.content.products?.water?.publicSummary,
    productAirSummary:state.content.products?.air?.publicSummary,
    productFoodSummary:state.content.products?.food?.publicSummary,
    mediaHero:settings.images?.hero,mediaCarbon:settings.images?.carbon,mediaWater:settings.images?.water,
    mediaAir:settings.images?.air,mediaFood:settings.images?.food,mediaBrand:settings.images?.brand,mediaEvent:settings.images?.event
  };
  Object.entries(values).forEach(([id,value])=>{const el=$("#"+id);if(el)el.value=value||"";});
}
async function renderPageEditor() {
  const pageId=$("#pageEditorSelect")?.value || "home";
  const language=$("#pageEditorLanguage")?.value || "fr";
  const schema=PAGE_EDITORS[pageId];
  const host=$("#pageFieldsList");
  if(!schema||!host)return;
  host.innerHTML='<p class="admin-muted">Chargement des textes…</p>';
  const defaults={};
  if(language==="fr") {
    try {
      const response=await fetch(schema.path,{credentials:"same-origin",cache:"no-store"});
      if(response.ok) {
        const source=await response.text();
        const page=new DOMParser().parseFromString(source,"text/html");
        page.querySelectorAll("[data-cms-field]").forEach(element=>{
          defaults[element.dataset.cmsField]=element.textContent.trim();
        });
      }
    } catch(error) { console.warn("Could not load source page copy",error); }
  }
  if($("#pageEditorSelect")?.value!==pageId || ($("#pageEditorLanguage")?.value || "fr")!==language)return;
  host.innerHTML=schema.fields.map(([key,label],index)=>
    '<div class="admin-page-field"><label for="pageCopy_'+index+'">'+escapeHtml(label)+'</label><textarea id="pageCopy_'+index+'" data-page-field="'+escapeHtml(key)+'" rows="3" maxlength="3000"></textarea></div>'
  ).join("");
  const localeValues=state.content?.pageTranslations?.[language] || {};
  schema.fields.forEach(([key],index)=>{
    const field=$("#pageCopy_"+index);
    if(field)field.value=localeValues[key] ?? (language==="fr" ? (state.content?.pages?.[key] ?? defaults[key] ?? "") : "");
  });
}

async function loadDashboard() {
  await refreshState();
  $("#loginPanel").hidden=true;$("#dashboardPanel").hidden=false;$("#logoutButton").hidden=false;
}
function renderOverview() {
  const active = state.leads.filter(x=>!["won","lost","closed"].includes(x.status));
  const today = new Date().toISOString().slice(0,10);
  const due = active.filter(x=>x.nextFollowUp && x.nextFollowUp<=today);
  $("#statLeads").textContent=state.leads.length;
  $("#statOpen").textContent=active.length;
  $("#statNews").textContent=(state.content.news||[]).filter(x=>x.published).length;
  $("#statDocs").textContent=state.documents.filter(x=>x.active).length;
  const followUpStat=$("#statFollowUps");
  if(followUpStat)followUpStat.textContent=due.length;
  $("#recentLeads").innerHTML=state.leads.slice(0,5).map(lead=>
    '<div class="admin-list-row"><div><strong>'+escapeHtml(lead.name)+'</strong><small>'+escapeHtml(lead.company||lead.product)+' · '+escapeHtml(new Date(lead.createdAt).toLocaleString("fr-FR"))+'</small></div><span class="admin-pill '+escapeHtml(lead.status)+'">'+statusLabel(lead.status)+'</span></div>'
  ).join("") || '<p class="admin-muted">Aucune demande reçue pour le moment.</p>';
}
function statusLabel(status) {
  return ({new:"Nouvelle",qualified:"Qualifiée",in_progress:"En cours",quote_sent:"Devis transmis",won:"Gagnée",lost:"Perdue",closed:"Clôturée"})[status] || "À qualifier";
}
function resetNewsForm() {
  $("#newsId").value="";$("#newsTitle").value="";$("#newsDate").value="";
  $("#newsSummary").value="";
  ["newsTitleEn","newsDateEn","newsSummaryEn","newsTitlePt","newsDatePt","newsSummaryPt"].forEach(id=>{const field=$("#"+id);if(field)field.value="";});
  $("#newsImage").value="";$("#newsImageFile").value="";
  $("#newsPublished").checked=true;$("#newsFormHeading").textContent="Ajouter une actualité";
  setStatus("newsStatus","");
}
function renderNews() {
  const news=state.content.news||[];
  $("#newsCount").textContent=news.length;
  $("#newsList").innerHTML=news.map(item=>
    '<article class="admin-record"><div class="admin-record-heading"><div><strong>'+escapeHtml(item.title)+'</strong><small>'+escapeHtml(item.date)+' · '+(item.published?"Publiée":"Brouillon")+'</small></div><span class="admin-pill '+(item.published?"published":"draft")+'">'+(item.published?"En ligne":"Brouillon")+'</span></div><p>'+escapeHtml(item.summary)+'</p><div class="admin-inline-actions"><button class="btn btn-glass btn-small" data-edit-news="'+escapeHtml(item.id)+'">Modifier</button><button class="btn btn-glass btn-small" data-toggle-news="'+escapeHtml(item.id)+'">'+(item.published?"Dépublier":"Publier")+'</button><button class="btn btn-danger-ghost btn-small" data-delete-news="'+escapeHtml(item.id)+'">Supprimer</button></div></article>'
  ).join("") || '<p class="admin-muted">Aucune actualité enregistrée.</p>';
}
function renderLeads() {
  const filter=$("#leadFilter").value;
  const today=new Date().toISOString().slice(0,10);
  const stages=[["new","Nouvelle"],["qualified","Qualifiée"],["in_progress","En cours"],["quote_sent","Devis transmis"],["won","Gagnée"],["lost","Perdue"],["closed","Clôturée"]];
  const leads=state.leads.filter(item=>filter==="all"||(filter==="follow_up"?(item.nextFollowUp&&item.nextFollowUp<=today&&!["won","lost","closed"].includes(item.status)):item.status===filter));
  $("#leadList").innerHTML=leads.map(lead=>{
    const options=stages.map(([value,label])=>'<option value="'+value+'" '+(lead.status===value?"selected":"")+'>'+label+'</option>').join("");
    const overdue=lead.nextFollowUp&&lead.nextFollowUp<=today&&!["won","lost","closed"].includes(lead.status);
    return '<article class="admin-lead-card" data-lead-card="'+escapeHtml(lead.storagePath)+'"><div class="admin-lead-top"><div><span class="admin-pill '+escapeHtml(lead.status)+'">'+statusLabel(lead.status)+'</span><small>'+escapeHtml(new Date(lead.createdAt).toLocaleString("fr-FR"))+' · '+escapeHtml(lead.requestType)+'</small></div><strong>'+escapeHtml(lead.name)+'</strong></div>'+
    '<div class="admin-lead-grid"><span><b>Objet</b>'+escapeHtml(lead.subject||"—")+'</span><span><b>Société</b>'+escapeHtml(lead.company||"—")+'</span><span><b>Fonction</b>'+escapeHtml(lead.position||"—")+'</span><span><b>E-mail</b><a href="mailto:'+encodeURIComponent(lead.email)+'">'+escapeHtml(lead.email)+'</a></span><span><b>Téléphone</b><a href="tel:'+escapeHtml(lead.phone)+'">'+escapeHtml(lead.phone)+'</a></span><span><b>Pays</b>'+escapeHtml(lead.country)+'</span><span><b>Produit / référence</b>'+escapeHtml(lead.product)+' · '+escapeHtml(lead.reference||"—")+'</span><span><b>Quantité</b>'+escapeHtml([lead.quantity,lead.unit].filter(Boolean).join(" ")||"—")+'</span><span><b>Conditionnement</b>'+escapeHtml(lead.packaging||"—")+'</span><span><b>Destination</b>'+escapeHtml(lead.destination||"—")+'</span><span><b>Délai souhaité</b>'+escapeHtml(lead.desiredDate||"—")+'</span>'+
    (lead.incineratorSector||lead.incineratorProcess||lead.incineratorVolume||lead.incineratorSite||lead.incineratorCapacity||lead.incineratorSupport?'<span><b>Secteur / activité</b>'+escapeHtml(lead.incineratorSector||"—")+'</span><span><b>Procédé / charbon usagé</b>'+escapeHtml(lead.incineratorProcess||"—")+'</span><span><b>Volume à traiter</b>'+escapeHtml(lead.incineratorVolume||"—")+'</span><span><b>Site d’installation</b>'+escapeHtml(lead.incineratorSite||"—")+'</span><span><b>Capacité souhaitée</b>'+escapeHtml(lead.incineratorCapacity||"—")+'</span><span><b>Accompagnement</b>'+escapeHtml(lead.incineratorSupport||"—")+'</span>':'')+'</div>'+
    '<p class="admin-lead-message">'+escapeHtml(lead.application||"")+' '+escapeHtml(lead.message||"")+'</p>'+
    '<div class="admin-lead-followup"><label class="admin-status-select">Étape commerciale<select data-lead-status="'+escapeHtml(lead.storagePath)+'">'+options+'</select></label><label>Responsable<input type="text" maxlength="120" data-lead-assignee="'+escapeHtml(lead.storagePath)+'" value="'+escapeHtml(lead.assignedTo||"")+'" placeholder="Nom du responsable"></label><label class="'+(overdue?"admin-followup-overdue":"")+'">Prochaine relance<input type="date" data-lead-followup="'+escapeHtml(lead.storagePath)+'" value="'+escapeHtml(lead.nextFollowUp||"")+'"></label></div>'+
    '<label class="admin-lead-notes-label">Notes internes / historique de suivi<textarea rows="2" maxlength="5000" data-lead-notes="'+escapeHtml(lead.storagePath)+'" placeholder="Compte rendu d’appel, besoin à confirmer, prochaine action…">'+escapeHtml(lead.notes||"")+'</textarea></label>'+
    '<div class="admin-inline-actions">'+(lead.attachmentPathname?'<a class="btn btn-glass btn-small" href="/api/admin/attachment?pathname='+encodeURIComponent(lead.attachmentPathname)+'">Télécharger la pièce jointe ↓</a>':"")+'<button type="button" class="btn btn-glass btn-small" data-save-lead-notes="'+escapeHtml(lead.storagePath)+'">Enregistrer le suivi</button></div></article>';
  }).join("") || '<p class="admin-muted">Aucune demande dans cette catégorie.</p>';
}
function renderDocuments() {
  const docs=state.documents||[];
  $("#documentCount").textContent=docs.filter(x=>x.active).length;
  $("#documentList").innerHTML=docs.map(doc=>
    '<article class="admin-record"><div class="admin-record-heading"><div><strong>'+escapeHtml(doc.title)+'</strong><small>'+escapeHtml(doc.product)+' · '+escapeHtml(doc.reference)+' · '+escapeHtml(doc.version)+'</small></div><span class="admin-pill '+(doc.active?"published":"draft")+'">'+(doc.active?"Actif":"Archivé")+'</span></div><div class="admin-inline-actions"><a class="btn btn-glass btn-small" href="/api/admin/document?pathname='+encodeURIComponent(doc.pathname)+'">Télécharger (privé) ↓</a>'+(doc.active?'<button class="btn btn-glass btn-small" data-share-doc="'+escapeHtml(doc.id)+'">Créer un lien client (48 h)</button>':"")+(doc.active?'<button class="btn btn-danger-ghost btn-small" data-archive-doc="'+escapeHtml(doc.id)+'">Archiver</button>':"")+'</div></article>'
  ).join("") || '<p class="admin-muted">Aucune fiche technique chargée. Les fichiers restent privés jusqu’à leur transmission individuelle.</p>';
}
function populateQuoteLeadSelect() {
  const select=$("#quoteLeadSelect");
  if(!select)return;
  const current=select.value;
  select.innerHTML='<option value="">Créer un devis sans demande liée</option>'+state.leads.map(lead=>
    '<option value="'+escapeHtml(lead.storagePath)+'">'+escapeHtml(lead.company||lead.name)+' · '+escapeHtml(lead.product)+' · '+escapeHtml(new Date(lead.createdAt).toLocaleDateString("fr-FR"))+'</option>'
  ).join("");
  if(current && state.leads.some(lead=>lead.storagePath===current))select.value=current;
}
function fillQuoteFromLead() {
  const path=$("#quoteLeadSelect")?.value;
  const lead=state.leads.find(item=>item.storagePath===path);
  if(!lead)return;
  $("#quoteClientName").value=lead.name||"";
  $("#quoteCompany").value=lead.company||"";
  $("#quoteEmail").value=lead.email||"";
  $("#quoteSubject").value=lead.subject||("Proposition commerciale – "+(lead.product||""));
  $("#quoteProduct").value=lead.product||"";
  $("#quoteReference").value=lead.reference||"";
  $("#quoteDescription").value=lead.application||lead.message||"";
  $("#quoteQuantity").value=lead.quantity||"";
  $("#quoteUnit").value=lead.unit||"kg";
  $("#quotePackaging").value=lead.packaging||"";
  $("#quoteDestination").value=lead.destination||"";
}
function formatQuoteMoney(value,currency) {
  try { return new Intl.NumberFormat("fr-FR",{style:"currency",currency}).format(Number(value)||0); }
  catch { return (Number(value)||0).toLocaleString("fr-FR")+" "+currency; }
}
function renderQuotePrintHtml(quote) {
  const safe=escapeHtml;
  const lineTotal=formatQuoteMoney(quote.total,quote.currency);
  const unitPrice=formatQuoteMoney(quote.unitPrice,quote.currency);
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(quote.quoteNumber)+' – SI Consulting</title><style>'+
  'body{font:14px/1.55 Arial,sans-serif;color:#182333;margin:0;padding:42px}header{display:flex;justify-content:space-between;gap:24px;border-bottom:3px solid #c8a45d;padding-bottom:24px}h1{font-size:26px;margin:0 0 8px}h2{font-size:16px;margin:26px 0 10px}.muted{color:#596879}.brand{font-weight:800;letter-spacing:.08em;font-size:18px}.meta{text-align:right}section{margin-top:26px}.client{background:#f2f4f7;padding:18px;border-radius:10px}table{width:100%;border-collapse:collapse;margin-top:22px}th,td{padding:12px;border-bottom:1px solid #d9dfe7;text-align:left}th{background:#f2f4f7}.right{text-align:right}.total{font-size:20px;font-weight:800;text-align:right;margin-top:18px}.terms{margin-top:28px;white-space:pre-line}.signature{margin-top:54px;border-top:1px solid #ccd3dc;padding-top:14px}.actions{margin-top:28px}@media print{body{padding:15mm}.actions{display:none}}@media(max-width:640px){body{padding:20px}header{display:block}.meta{text-align:left;margin-top:18px}}'+
  '</style></head><body><header><div><div class="brand">SI CONSULTING SARL</div><p class="muted">Votre interlocuteur commercial en Afrique de l’Ouest</p><p>Kalabancoura, Rue 571, Porte 987<br>Bamako, Mali<br>+223 77 19 80 80<br>WhatsApp : +49 176 621 76 721<br>ibrahim.sangare@siconsulting.com</p></div><div class="meta"><h1>PROPOSITION COMMERCIALE</h1><strong>'+safe(quote.quoteNumber)+'</strong><p>Date : '+safe(new Date(quote.createdAt).toLocaleDateString("fr-FR"))+'<br>Valable jusqu’au : '+safe(quote.validity)+'</p></div></header>'+
  '<section><h2>DESTINATAIRE</h2><div class="client"><strong>'+safe(quote.company)+'</strong><br>'+safe(quote.clientName)+'<br>'+safe(quote.email)+'<br>Destination : '+safe(quote.destination)+'</div></section>'+
  '<section><h2>OBJET : '+safe(quote.subject)+'</h2><p>'+safe(quote.product)+(quote.reference?' · Référence : '+safe(quote.reference):'')+'</p><table><thead><tr><th>Désignation</th><th>Quantité</th><th>Conditionnement</th><th class="right">Prix unitaire</th><th class="right">Total</th></tr></thead><tbody><tr><td>'+safe(quote.description)+'</td><td>'+safe(quote.quantity)+' '+safe(quote.unit)+'</td><td>'+safe(quote.packaging)+'</td><td class="right">'+safe(unitPrice)+'</td><td class="right">'+safe(lineTotal)+'</td></tr></tbody></table><div class="total">TOTAL INDICATIF : '+safe(lineTotal)+'</div></section>'+
  '<section class="terms"><h2>CONDITIONS COMMERCIALES</h2><strong>Livraison / transport</strong><br>'+safe(quote.deliveryTerms||"À confirmer dans l’offre définitive")+'<br><br><strong>Conditions de paiement</strong><br>'+safe(quote.paymentTerms||"À convenir et confirmer par écrit")+'<br><br><strong>Notes et réserves</strong><br>'+safe(quote.notes||"Les références, la disponibilité, l’origine, les caractéristiques techniques, les délais et les conditions finales restent soumis à confirmation écrite de SI Consulting et du fabricant, selon le produit concerné.")+'</section>'+
  '<div class="signature"><strong>SI Consulting SARL</strong><br><span class="muted">Cette proposition est indicative et ne vaut commande qu’après confirmation écrite.</span></div><div class="actions"><button onclick="window.print()">Imprimer / Enregistrer en PDF</button></div></body></html>';
}
function openQuoteForPrint(quote) {
  const printWindow=window.open("","_blank");
  if(!printWindow){setStatus("dashboardStatus","Autorisez les fenêtres contextuelles pour imprimer le devis.");return;}
  printWindow.document.open();
  printWindow.document.write(renderQuotePrintHtml(quote));
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}
function renderQuotes() {
  const host=$("#quoteList");
  if(!host)return;
  const quotes=state.quotes||[];
  $("#quoteCount").textContent=quotes.length;
  const statuses={draft:"Brouillon",sent:"Transmis",accepted:"Accepté",rejected:"Refusé",expired:"Expiré"};
  host.innerHTML=quotes.map(quote=>
    '<article class="admin-record"><div class="admin-record-heading"><div><strong>'+escapeHtml(quote.quoteNumber)+'</strong><small>'+escapeHtml(quote.company)+' · '+escapeHtml(quote.product)+' · '+escapeHtml(formatQuoteMoney(quote.total,quote.currency))+'</small></div><span class="admin-pill '+escapeHtml(quote.status)+'">'+(statuses[quote.status]||"Brouillon")+'</span></div><p>'+escapeHtml(quote.subject)+' · Valide jusqu’au '+escapeHtml(quote.validity)+'</p><div class="admin-inline-actions"><button type="button" class="btn btn-glass btn-small" data-print-quote="'+escapeHtml(quote.id)+'">Imprimer / PDF</button><label class="admin-status-select">Statut<select data-quote-status="'+escapeHtml(quote.id)+'">'+Object.entries(statuses).map(([value,label])=>'<option value="'+value+'" '+(quote.status===value?"selected":"")+'>'+label+'</option>').join("")+'</select></label></div></article>'
  ).join("")||'<p class="admin-muted">Aucun devis enregistré.</p>';
}

function renderAudit() {
  const host=$("#auditList");
  if(!host)return;
  const labels={update:"Modification",create:"Création",archive:"Archivage",restore:"Restauration",security:"Sécurité"};
  host.innerHTML=(state.audit||[]).slice(0,100).map(item=>
    '<div class="admin-list-row"><div><strong>'+escapeHtml(labels[item.action]||item.action)+' · '+escapeHtml(item.entity)+'</strong><small>'+escapeHtml(item.summary)+' · '+escapeHtml(item.actor)+' · '+escapeHtml(new Date(item.at).toLocaleString("fr-FR"))+'</small></div></div>'
  ).join("")||'<p class="admin-muted">Aucune action enregistrée pour le moment.</p>';
}
function renderBackups() {
  $("#backupList").innerHTML=state.backups.map(item=>
    '<div class="admin-list-row"><div><strong>'+escapeHtml(item.pathname.replace("backups/",""))+'</strong><small>'+escapeHtml(item.size||0)+' octets</small></div><button class="btn btn-glass btn-small" data-restore="'+escapeHtml(item.pathname)+'">Restaurer</button></div>'
  ).join("") || '<p class="admin-muted">La première sauvegarde sera créée par la tâche quotidienne Vercel.</p>';
}
async function uploadFile(file,kind) {
  const response=await fetch("/api/admin/upload?kind="+encodeURIComponent(kind),{
    method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/octet-stream","X-File-Name":encodeURIComponent(file.name),"X-File-Type":file.type},body:file
  });
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error||"Téléversement impossible.");
  return payload;
}

$("#loginForm").addEventListener("submit",async event=>{
  event.preventDefault();setStatus("loginStatus","Vérification des identifiants…");
  try {
    await api("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:$("#adminUsername").value,password:$("#adminPassword").value})});
    $("#adminPassword").value="";await loadDashboard();
  } catch(error){setStatus("loginStatus",error.message,true);}
});
$("#logoutButton").addEventListener("click",async()=>{
  await api("/api/auth/session",{method:"POST"});
  $("#dashboardPanel").hidden=true;$("#logoutButton").hidden=true;$("#loginPanel").hidden=false;
});
$$("[data-tab]").forEach(button=>button.addEventListener("click",()=>switchTab(button.dataset.tab)));
$$("[data-go-tab]").forEach(button=>button.addEventListener("click",()=>switchTab(button.dataset.goTab)));

$("#contentForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const content=state.content;
  content.settings={
    ...content.settings,companyName:$("#settingCompany").value.trim(),email:$("#settingEmail").value.trim(),
    managerEmail:$("#settingManagerEmail").value.trim(),phone:$("#settingPhone").value.trim(),
    phoneInternational:$("#settingPhoneInternational").value.trim(),whatsapp:$("#settingWhatsapp").value.replace(/\D/g,""),
    address:$("#settingAddress").value.trim(),manufacturerAddress:$("#settingManufacturerAddress").value.trim(),
    coverage:$("#settingCoverage").value.split(",").map(x=>x.trim()).filter(Boolean)
  };
  content.home={...content.home,headline:$("#homeHeadline").value.trim(),lead:$("#homeLead").value.trim(),priority:$("#homePriority").value.trim()};
  content.products=content.products||{};
  [["carbon","productCarbonSummary"],["water","productWaterSummary"],["air","productAirSummary"],["food","productFoodSummary"]].forEach(([key,id])=>{
    content.products[key]=content.products[key]||{};
    content.products[key].publicSummary=$("#"+id).value.trim();
  });
  content.settings.images={...(content.settings.images||{}),hero:$("#mediaHero").value.trim(),carbon:$("#mediaCarbon").value.trim(),water:$("#mediaWater").value.trim(),air:$("#mediaAir").value.trim(),food:$("#mediaFood").value.trim(),brand:$("#mediaBrand").value.trim(),event:$("#mediaEvent").value.trim()};
  try {await api("/api/admin/content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({content})});setStatus("contentStatus","Coordonnées, textes et images enregistrés.");}
  catch(error){setStatus("contentStatus",error.message,true);}
});

$("#pageEditorSelect").addEventListener("change",()=>{renderPageEditor();});
$("#pageEditorLanguage").addEventListener("change",()=>{renderPageEditor();});
$("#savePageFieldsButton").addEventListener("click",async()=>{
  if(!state.content)return;
  const language=$("#pageEditorLanguage").value || "fr";
  const pages={...(state.content.pages||{})};
  const pageTranslations={...(state.content.pageTranslations||{})};
  pageTranslations[language]={...(pageTranslations[language]||{})};
  $("#pageFieldsList [data-page-field]").forEach(field=>{
    const key=field.dataset.pageField;
    const value=field.value.trim();
    pageTranslations[language][key]=value;
    if(language==="fr")pages[key]=value;
  });
  const content={...state.content,pages,pageTranslations};
  try {
    setStatus("pageEditorStatus","Enregistrement en cours…");
    await api("/api/admin/content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({content})});
    state.content=content;
    setStatus("pageEditorStatus","Les textes de cette page ("+language.toUpperCase()+") ont été enregistrés.");
  } catch(error) {setStatus("pageEditorStatus",error.message,true);}
});

$("#newNewsButton").addEventListener("click",resetNewsForm);
$("#uploadSitePhotoButton").addEventListener("click",async()=>{
  const file=$("#sitePhotoFile").files[0];
  const target=$("#photoTarget").value;
  if(!file){setStatus("sitePhotoStatus","Choisissez d’abord une photo.");return;}
  try{
    setStatus("sitePhotoStatus","Téléversement…");
    const uploaded=await uploadFile(file,"media");
    const fieldMap={hero:"mediaHero",carbon:"mediaCarbon",water:"mediaWater",air:"mediaAir",food:"mediaFood",brand:"mediaBrand",event:"mediaEvent"};
    $("#"+fieldMap[target]).value=uploaded.url;
    setStatus("sitePhotoStatus","Photo affectée. Cliquez sur Enregistrer les changements pour la publier.");
  }catch(error){setStatus("sitePhotoStatus",error.message,true);}
});
$("#uploadNewsImageButton").addEventListener("click",async()=>{
  const file=$("#newsImageFile").files[0];
  if(!file){setStatus("newsUploadStatus","Choisissez d’abord une image.");return;}
  try {setStatus("newsUploadStatus","Téléversement…");const uploaded=await uploadFile(file,"media");$("#newsImage").value=uploaded.url;setStatus("newsUploadStatus","Photo téléversée. L’actualité pourra ensuite être publiée.");}
  catch(error){setStatus("newsUploadStatus",error.message,true);}
});
$("#newsForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const fr={title:$("#newsTitle").value.trim(),date:$("#newsDate").value.trim(),summary:$("#newsSummary").value.trim()};
  const translations={
    fr,
    en:{title:$("#newsTitleEn").value.trim(),date:$("#newsDateEn").value.trim(),summary:$("#newsSummaryEn").value.trim()},
    pt:{title:$("#newsTitlePt").value.trim(),date:$("#newsDatePt").value.trim(),summary:$("#newsSummaryPt").value.trim()}
  };
  const item={id:$("#newsId").value||("news-"+crypto.randomUUID()),title:fr.title,date:fr.date,summary:fr.summary,translations,image:$("#newsImage").value.trim(),published:$("#newsPublished").checked};
  if(!item.title||!item.date||!item.summary){setStatus("newsStatus","Titre, date et résumé en français requis.",true);return;}
  const list=state.content.news||[],index=list.findIndex(x=>x.id===item.id);
  if(index>=0)list[index]=item;else list.unshift(item);
  try {await api("/api/admin/content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:state.content})});renderNews();renderOverview();resetNewsForm();setStatus("dashboardStatus","Actualité enregistrée.");}
  catch(error){setStatus("newsStatus",error.message,true);}
});
$("#newsList").addEventListener("click",async event=>{
  const edit=event.target.closest("[data-edit-news]"),toggle=event.target.closest("[data-toggle-news]"),remove=event.target.closest("[data-delete-news]");
  const id=edit?.dataset.editNews||toggle?.dataset.toggleNews||remove?.dataset.deleteNews;
  if(!id)return;
  const item=(state.content.news||[]).find(x=>x.id===id);if(!item)return;
  if(edit){
    const translations=item.translations||{};
    const fr=translations.fr||item,en=translations.en||{},pt=translations.pt||{};
    $("#newsId").value=item.id;$("#newsTitle").value=fr.title||item.title||"";$("#newsDate").value=fr.date||item.date||"";$("#newsSummary").value=fr.summary||item.summary||"";
    $("#newsTitleEn").value=en.title||"";$("#newsDateEn").value=en.date||"";$("#newsSummaryEn").value=en.summary||"";
    $("#newsTitlePt").value=pt.title||"";$("#newsDatePt").value=pt.date||"";$("#newsSummaryPt").value=pt.summary||"";
    $("#newsImage").value=item.image||"";$("#newsPublished").checked=item.published;$("#newsFormHeading").textContent="Modifier une actualité";switchTab("news");window.scrollTo({top:0,behavior:"smooth"});return;
  }
  if(toggle)item.published=!item.published;
  if(remove){if(!confirm("Supprimer cette actualité de la liste publiée ?"))return;state.content.news=state.content.news.filter(x=>x.id!==id);}
  try {await api("/api/admin/content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:state.content})});renderNews();renderOverview();}
  catch(error){setStatus("dashboardStatus",error.message,true);}
});

$("#refreshLeadsButton").addEventListener("click",async()=>{try{state.leads=(await api("/api/admin/leads")).leads||[];renderLeads();renderOverview();}catch(error){setStatus("dashboardStatus",error.message,true);}});
$("#leadFilter").addEventListener("change",renderLeads);
async function patchLead(storagePath,updates) {
  await api("/api/admin/leads",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storagePath,...updates})});
  const lead=state.leads.find(x=>x.storagePath===storagePath);
  if(lead)Object.assign(lead,updates,{updatedAt:new Date().toISOString()});
  renderLeads();renderOverview();
}
$("#leadList").addEventListener("change",async event=>{
  const status=event.target.closest("[data-lead-status]");
  const followup=event.target.closest("[data-lead-followup]");
  const assignee=event.target.closest("[data-lead-assignee]");
  try {
    if(status) {await patchLead(status.dataset.leadStatus,{status:status.value});return;}
    if(followup) {await patchLead(followup.dataset.leadFollowup,{nextFollowUp:followup.value});return;}
    if(assignee) {await patchLead(assignee.dataset.leadAssignee,{assignedTo:assignee.value});return;}
  } catch(error){setStatus("dashboardStatus",error.message,true);}
});
$("#leadList").addEventListener("click",async event=>{
  const button=event.target.closest("[data-save-lead-notes]");if(!button)return;
  const card=button.closest("[data-lead-card]");if(!card)return;
  const path=button.dataset.saveLeadNotes;
  try {
    await patchLead(path,{
      notes:card.querySelector("[data-lead-notes]")?.value||"",
      assignedTo:card.querySelector("[data-lead-assignee]")?.value||"",
      nextFollowUp:card.querySelector("[data-lead-followup]")?.value||""
    });
    setStatus("dashboardStatus","Notes et relance enregistrées.");
  } catch(error){setStatus("dashboardStatus",error.message,true);}
});

$("#quoteLeadSelect").addEventListener("change",fillQuoteFromLead);
$("#quoteForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const form=$("#quoteForm");
  if(!form.reportValidity())return;
  const printWindow=window.open("","_blank");
  const selectedLead=state.leads.find(item=>item.storagePath===$("#quoteLeadSelect").value);
  const body={
    leadStoragePath:selectedLead?.storagePath||"",
    clientName:$("#quoteClientName").value.trim(),company:$("#quoteCompany").value.trim(),email:$("#quoteEmail").value.trim(),
    subject:$("#quoteSubject").value.trim(),product:$("#quoteProduct").value.trim(),reference:$("#quoteReference").value.trim(),
    description:$("#quoteDescription").value.trim(),quantity:$("#quoteQuantity").value,unit:$("#quoteUnit").value,
    unitPrice:$("#quoteUnitPrice").value,currency:$("#quoteCurrency").value,packaging:$("#quotePackaging").value.trim(),
    destination:$("#quoteDestination").value.trim(),validity:$("#quoteValidity").value,paymentTerms:$("#quotePaymentTerms").value.trim(),
    deliveryTerms:$("#quoteDeliveryTerms").value.trim(),notes:$("#quoteNotes").value.trim()
  };
  try {
    setStatus("quoteStatus","Enregistrement du devis privé…");
    const result=await api("/api/admin/quotes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    state.quotes.unshift(result.quote);
    renderQuotes();renderOverview();
    if(printWindow) {
      printWindow.document.open();
      printWindow.document.write(renderQuotePrintHtml(result.quote));
      printWindow.document.close();printWindow.focus();printWindow.print();
      setStatus("quoteStatus","Devis enregistré. La fenêtre d’impression permet l’enregistrement au format PDF.");
    } else {
      setStatus("quoteStatus","Devis enregistré. Autorisez les fenêtres contextuelles ou utilisez le bouton Imprimer / PDF dans l’historique.");
    }
    form.reset();populateQuoteLeadSelect();
  } catch(error) {
    if(printWindow)printWindow.close();
    setStatus("quoteStatus",error.message,true);
  }
});
$("#quoteList").addEventListener("click",event=>{
  const button=event.target.closest("[data-print-quote]");if(!button)return;
  const quote=state.quotes.find(item=>item.id===button.dataset.printQuote);
  if(quote)openQuoteForPrint(quote);
});
$("#quoteList").addEventListener("change",async event=>{
  const select=event.target.closest("[data-quote-status]");if(!select)return;
  try {
    const result=await api("/api/admin/quotes",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:select.dataset.quoteStatus,status:select.value})});
    const quote=state.quotes.find(item=>item.id===select.dataset.quoteStatus);if(quote)quote.status=result.quote.status;
    renderQuotes();
  } catch(error){setStatus("dashboardStatus",error.message,true);}
});

$("#documentForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const file=$("#documentFile").files[0];if(!file){setStatus("documentStatus","Sélectionnez un document.",true);return;}
  try {
    setStatus("documentStatus","Téléversement privé en cours…");
    const uploaded=await uploadFile(file,"document");
    await api("/api/admin/documents",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pathname:uploaded.pathname,title:$("#documentTitle").value.trim(),product:$("#documentProduct").value,reference:$("#documentReference").value.trim(),version:$("#documentVersion").value.trim()})});
    state.documents=(await api("/api/admin/documents")).documents||[];
    renderDocuments();renderOverview();$("#documentForm").reset();setStatus("documentStatus","Document privé enregistré avec sa version.");
  } catch(error){setStatus("documentStatus",error.message,true);}
});
$("#documentList").addEventListener("click",async event=>{
  const share=event.target.closest("[data-share-doc]");
  if(share) {
    try {
      const result=await api("/api/admin/document-link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:share.dataset.shareDoc,expiryHours:48})});
      if(navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.url);
        alert("Lien temporaire copié. Expiration : "+new Date(result.expiresAt).toLocaleString("fr-FR")+". Le destinataire pourra télécharger le document jusqu’à 3 fois.");
      } else {
        window.prompt("Copiez ce lien temporaire (48 h, 3 téléchargements maximum) :",result.url);
      }
    } catch(error){setStatus("dashboardStatus",error.message,true);}
    return;
  }
  const button=event.target.closest("[data-archive-doc]");if(!button)return;
  try {
    await api("/api/admin/documents",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:button.dataset.archiveDoc})});
    state.documents=(await api("/api/admin/documents")).documents||[];renderDocuments();renderOverview();
  } catch(error){setStatus("dashboardStatus",error.message,true);}
});

$("#refreshAuditButton").addEventListener("click",async()=>{
  try { state.audit=(await api("/api/admin/audit")).events||[];renderAudit(); }
  catch(error){setStatus("dashboardStatus",error.message,true);}
});
$("#passwordForm").addEventListener("submit",async event=>{
  event.preventDefault();const password=$("#newAdminPassword").value;
  if(password!==$("#confirmAdminPassword").value){setStatus("passwordStatus","Les deux mots de passe sont différents.",true);return;}
  try {
    await api("/api/admin/password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
    $("#passwordForm").reset();setStatus("passwordStatus","Mot de passe modifié. Déconnectez-vous puis reconnectez-vous.");
  } catch(error){setStatus("passwordStatus",error.message,true);}
});
$("#refreshBackupsButton").addEventListener("click",async()=>{try{state.backups=(await api("/api/admin/backups")).backups||[];renderBackups();}catch(error){setStatus("dashboardStatus",error.message,true);}});
$("#backupList").addEventListener("click",async event=>{
  const button=event.target.closest("[data-restore]");if(!button)return;
  if(!confirm("Restaurer cette sauvegarde ? Les demandes plus récentes ne seront pas supprimées."))return;
  try {await api("/api/admin/restore",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pathname:button.dataset.restore})});await refreshState();setStatus("dashboardStatus","Sauvegarde restaurée.");}
  catch(error){setStatus("dashboardStatus",error.message,true);}
});
(async()=>{
  try {const session=await api("/api/auth/session");if(session.authenticated)await loadDashboard();}
  catch { /* non connecté : formulaire de connexion affiché */ }
})();