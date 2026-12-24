const NAVL = require("./navlinks.js");
// Erzeugt statische, von Google lesbare Einzelseiten für jede Briefvorlage aus index.html – in 12 Sprachen:
//   /vorlage/<slug>.html, /<lang>/vorlage/<slug>.html   (eine Seite pro Vorlage und Sprache)
//   /vorlagen.html,       /<lang>/vorlagen.html         (Übersicht aller Vorlagen nach Behörde)
// Der Musterbrief selbst bleibt immer Deutsch (so wird er an das Amt geschickt); Titel, Erklärung,
// Schritte und FAQ sind übersetzt (Titel/Erklärung/Feldnamen aus der App, Seitentexte aus src/vorlagen-i18n.json).
// Trägt alle Seiten in sitemap.xml ein und schreibt tools/vorlagen-urls.txt (für IndexNow/Search Console).
// Aufruf im Repo-Wurzelordner: node tools/vorlagen.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, "..");
const SITE = "https://amtsbriefe.de";
const STAND = new Date().toISOString().slice(0, 10);
const STAND_DE = STAND.split("-").reverse().join(".");
const I = require("./src/vorlagen-i18n.json");
const X = require("./src/vorlagen-extra.json"); // seitenspezifische Hinweise + FAQ (de/tr/en)
const LANGS = Object.keys(I).filter(l => l !== "ku"); // Kurdisch am 18.12.2026 entfernt
const pre = lg => (lg === "de" ? "" : "/" + lg);
// Suchmaschinen-Titel für einzelne Seiten (aus Search-Console-Suchanfragen abgeleitet, max. 60 Zeichen)
const TITLE_OVR = {"uk/bafoeg-amt-bafoeg-antrag-monat-sichern": "BAföG-Amt: як подати заяву на BAföG – зразок листа", "de/krankenkasse-sonderkuendigung-wegen-zusatzbeitrag": "Sonderkündigung Krankenkasse wegen Zusatzbeitrag – Muster", "de/verkehrsunternehmen-deutschlandticket-kuendigen": "Deutschlandticket kündigen: Muster & Frist (10. des Monats)", "tr/krankenkasse-sonderkuendigung-wegen-zusatzbeitrag": "Krankenkasse ek prim artışı: özel fesih – örnek mektup", "tr/verkehrsunternehmen-deutschlandticket-kuendigen": "Deutschlandticket nasıl iptal edilir? Örnek mektup ve süre", "ro/finanzamt-steuerklasse-wechseln": "Schimbarea clasei de impozitare în Germania – cerere model", "bg/agentur-fuer-arbeit-widerspruch-gegen-eine-sperrzeit": "Възражение срещу Sperrzeit – образец и шаблон", "tr/rathaus-vermieter-gibt-keine-wohnungsgeberbestaetigung": "Ev sahibi Wohnungsgeberbestätigung vermiyor – örnek dilekçe", "pl/rathaus-abmeldung-bei-umzug-ins-ausland": "Wymeldowanie z Niemiec (Abmeldung) – wzór pisma i termin", "pl/finanzamt-steuerklasse-wechseln": "Zmiana klasy podatkowej w Niemczech – wniosek i wzór", "en/jobcenter-veraenderungsmitteilung": "Jobcenter Veränderungsmitteilung in English – template", "uk/finanzamt-steuerklasse-wechseln": "Як змінити податковий клас у Німеччині – зразок заяви", "de/jobcenter-widerspruch-gegen-einen-bescheid": "Widerspruch beim Jobcenter: Muster & Frist (kostenlos)", "de/bafoeg-amt-widerspruch-gegen-bafoeg-bescheid": "BAföG-Bescheid Widerspruch: Muster & Frist (1 Monat)", "en/jobcenter-widerspruch-gegen-einen-bescheid": "Bürgergeld appeal letter (Widerspruch) – free sample", "de/rathaus-vermieter-gibt-keine-wohnungsgeberbestaetigung": "Vermieter gibt keine Wohnungsgeberbestätigung – was tun?", "de/bamf-zulassung-zum-integrationskurs": "Antrag auf Zulassung zum Integrationskurs – Muster 2026", "de/bamf-befreiung-vom-kostenbeitrag": "Integrationskurs: Befreiung vom Kostenbeitrag – Antrag", "fr/rathaus-meldebescheinigung-beantragen": "Attestation de domicile en allemand : Meldebescheinigung", "de/jobcenter-veraenderungsmitteilung": "Veränderungsmitteilung Jobcenter – Muster & Vorlage", "de/finanzamt-steuerklasse-wechseln": "Steuerklasse wechseln: Antrag, Frist & Muster-Brief", "de/krankenkasse-familienversicherung-beantragen": "Familienversicherung beantragen: Muster & Grenze 2027", "en/auslaenderbehoerde-arbeitserlaubnis-beantragen": "Work permit Germany: application letter to Ausländerbehörde", "en/auslaenderbehoerde-aufenthaltstitel-verlaengern": "Extend residence permit in Germany – free sample letter", "en/bamf-befreiung-vom-kostenbeitrag": "Free integration course: fee exemption letter (BAMF)", "uk/bamf-befreiung-vom-kostenbeitrag": "Безкоштовний інтеграційний курс: заява на звільнення, BAMF", "uk/bamf-zulassung-zum-integrationskurs": "Інтеграційний курс: заява на допуск до BAMF – зразок", "ro/bamf-zulassung-zum-integrationskurs": "Curs de integrare Germania: cerere de admitere BAMF – model", "ar/jobcenter-veraenderungsmitteilung": "إبلاغ Jobcenter عن تغيير (Veränderungsmitteilung) – نموذج"};
const DESC_OVR = {"de/krankenkasse-sonderkuendigung-wegen-zusatzbeitrag": "Zusatzbeitrag erhöht? Sonderkündigungsrecht nach § 175 SGB V: kündigen bis Ende des Monats der Erhöhung – kostenloses Muster, in 12 Sprachen erklärt.", "de/verkehrsunternehmen-deutschlandticket-kuendigen": "Deutschlandticket kündigen: in Textform bis zum 10. des Monats zum Monatsende. Kostenloses Muster – ab Januar 2027 kostet das Ticket 66,80 €.", "uk/finanzamt-steuerklasse-wechseln": "Податковий клас для подружжя: заява до Finanzamt або онлайн через ELSTER, на поточний рік – до 30 листопада. Безкоштовний зразок, 12 мов.", "pl/finanzamt-steuerklasse-wechseln": "Zmiana klasy podatkowej dla małżonków: wniosek do Finanzamt lub przez ELSTER, na bieżący rok do 30 listopada. Bezpłatny wzór, 12 języków.", "de/jobcenter-widerspruch-gegen-einen-bescheid": "Änderungsbescheid oder Bewilligungsbescheid vom Jobcenter falsch? Widerspruch innerhalb eines Monats – kostenloses Muster, in 12 Sprachen erklärt.", "de/bafoeg-amt-widerspruch-gegen-bafoeg-bescheid": "BAföG-Bescheid zu niedrig oder abgelehnt? Widerspruch innerhalb eines Monats nach Bekanntgabe – kostenloses Muster zum Ausfüllen, in 12 Sprachen.", "de/bamf-zulassung-zum-integrationskurs": "Antrag auf Zulassung zum Integrationskurs: kostenloses Muster, wer 2026 zugelassen wird und wie Sie das BAMF-Formular 630.007 einreichen.", "en/jobcenter-widerspruch-gegen-einen-bescheid": "Free Bürgergeld appeal letter sample (Widerspruch): German letter to copy, explained in English. Deadline usually 1 month – calculator included.", "de/jobcenter-veraenderungsmitteilung": "Änderung beim Jobcenter melden: kostenloses Muster für Umzug, Einkommen oder neue Person im Haushalt – und was bei einem Änderungsbescheid gilt.", "de/finanzamt-steuerklasse-wechseln": "Steuerklasse nach der Heirat wechseln: III/V, IV/IV oder Faktor. Antrag bis 30. November, per ELSTER oder Brief – kostenloses Muster.", "de/krankenkasse-familienversicherung-beantragen": "Ehepartner und Kinder kostenlos mitversichern: Einkommensgrenze 565 € (2027: 590 €), Altersgrenzen, Unterlagen – mit kostenlosem Musterbrief.", "en/auslaenderbehoerde-arbeitserlaubnis-beantragen": "Work only allowed with permission? Free German letter to the Ausländerbehörde, explained in English: form, employer documents, waiting time.", "en/auslaenderbehoerde-aufenthaltstitel-verlaengern": "Residence permit expiring? Apply before the expiry date and it stays valid until a decision. Free German letter, explained in English.", "en/bamf-befreiung-vom-kostenbeitrag": "Low income or benefits? You can take the integration course for free. Who qualifies, pay limit 2026, and a free German letter to BAMF.", "uk/bamf-befreiung-vom-kostenbeitrag": "Отримуєте допомогу або мало заробляєте? Інтеграційний курс може бути безкоштовним. Хто має право, межа доходу 2026 і зразок листа.", "uk/bamf-zulassung-zum-integrationskurs": "Як подати заяву на інтеграційний курс до BAMF: хто має право, документи, онлайн-подання. Безкоштовний зразок листа німецькою.", "ro/bamf-zulassung-zum-integrationskurs": "Cum ceri admiterea la cursul de integrare la BAMF: cine poate, ce acte, cerere online. Model gratuit de scrisoare în germană.", "ro/finanzamt-steuerklasse-wechseln": "Schimbați clasa de impozitare după căsătorie: cerere la Finanzamt sau prin ELSTER, până la 30 noiembrie. Model gratuit de scrisoare.", "pl/rathaus-abmeldung-bei-umzug-ins-ausland": "Wyjazd z Niemiec: wymelduj się najwcześniej tydzień przed i najpóźniej 2 tygodnie po wyprowadzce. Bezpłatny wzór pisma po niemiecku."};
// Passende Seiten je Vorlage (Hilfeseite = "p:<datei>", andere Vorlage = "v:<id>"), aus Search-Console-Daten 22.11.2026.
// Inhalte der zugehörigen FAQ (vorlagen-extra.json) geprüft am 22.11.2026: § 44 Abs. 4 AufenthG, verwaltung.bund.de (Zulassung zum
// Integrationskurs, Stand 14.08.2026), § 48 SGB X, § 84 SGG, § 3 Abs. 1 Nr. 12, § 17, § 19 Abs. 6 BMG, § 39 Abs. 6 EStG;
// r5/bf2/b2: § 19 Abs. 2–4, § 54 BMG, § 70 VwGO, § 68 SGB I, § 44 SGB X, § 4a AufenthG, § 36 Abs. 2 BeschV, arbeitsagentur.de-Formular.
const REL = {"k7": ["p:krankenkasse", "p:aenderungen-2027"], "v1": ["p:aenderungen-2027"], "bm1": ["p:integrationskurs"], "j1": ["p:jobcenter-briefe"], "j2": ["v:j1", "p:jobcenter-briefe"], "r4": ["p:wegzug-ausland"], "r5": ["p:erste-30-tage"], "bf2": ["f:"], "b2": ["p:zustaendige-stelle", "v:b1"], "b1": ["p:aufenthalt-laeuft-ab", "p:zustaendige-stelle"], "k1": ["p:krankenkasse"], "bm2": ["p:integrationskurs", "v:bm1"]};
const REL_H = {"de": "Passende Seiten", "tr": "İlgili sayfalar", "bg": "Свързани страници", "ar": "صفحات ذات صلة", "uk": "Пов'язані сторінки", "pl": "Powiązane strony", "en": "Related pages", "el": "Σχετικές σελίδες", "fr": "Pages liées", "nl": "Passende pagina's", "ro": "Pagini potrivite", "es": "Páginas relacionadas", "ku": "Rûpelên têkildar"};
const ABOUT_NAV = {"de": "Über uns", "tr": "Hakkımızda", "bg": "За нас", "ar": "من نحن", "uk": "Про нас", "pl": "O nas", "en": "About us", "el": "Σχετικά με εμάς", "fr": "À propos", "nl": "Over ons", "ro": "Despre noi", "es": "Sobre nosotros", "ku": "Derbarê me de"};
const KI_T = {"de": "Brief vom Amt übersetzen", "tr": "Resmî mektubu çevir", "bg": "Преведи писмо от институция", "ar": "ترجمة رسالة الدائرة", "uk": "Перекласти лист установи", "pl": "Przetłumacz pismo z urzędu", "en": "Translate a letter from an office", "el": "Μετάφραση επιστολής από υπηρεσία", "fr": "Traduire une lettre d'une administration", "nl": "Een brief van een instantie vertalen", "ro": "Traduceți o scrisoare de la o instituție", "es": "Traducir una carta de una oficina", "ku": "Nameya saziyê wergerîne"};
const KI_TXT = {"de": "Brief vom Amt bekommen und nicht verstanden? Foto hochladen – kostenlos übersetzen, Frist und Dringlichkeit sehen.", "tr": "Kurumdan mektup geldi ve anlamadın mı? Fotoğrafını yükle – ücretsiz çeviri, son tarih ve aciliyet.", "bg": "Получихте писмо от институция и не го разбирате? Качете снимка – безплатен превод, срок и спешност.", "ar": "وصلتك رسالة من دائرة ولم تفهمها؟ ارفع صورة – ترجمة مجانية مع المهلة ومدى الاستعجال.", "uk": "Отримали лист від установи й не розумієте його? Завантажте фото – безкоштовний переклад, строк і терміновість.", "pl": "Dostałeś pismo z urzędu i go nie rozumiesz? Wgraj zdjęcie – darmowe tłumaczenie, termin i pilność.", "en": "Got a letter from an office and don't understand it? Upload a photo – free translation, deadline and urgency.", "el": "Λάβατε επιστολή από υπηρεσία και δεν την καταλαβαίνετε; Ανεβάστε μια φωτογραφία – δωρεάν μετάφραση, προθεσμία και βαθμός επείγοντος.", "fr": "Vous avez reçu une lettre d'une administration et ne la comprenez pas ? Chargez une photo – traduction gratuite, délai et urgence.", "nl": "Een brief van een instantie gekregen en snap je hem niet? Upload een foto – gratis vertaling, termijn en urgentie.", "ro": "Ai primit o scrisoare de la o instituție și n-o înțelegi? Încarcă o fotografie – traducere gratuită, termen și urgență.", "es": "¿Recibiste una carta de una oficina y no la entiendes? Sube una foto: traducción gratuita, plazo y urgencia.", "ku": "Nameyek ji saziyê hat û tu jê fam nakî? Wêneyekî bar bike – wergera belaş, roja dawî û lezgînî."};

// --- Daten aus der App in index.html lesen (gleiche Quelle wie die App, nichts doppelt pflegen) ---
const idx = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const js = [...idx.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].filter(m => !m[1].includes('location.protocol=="http:"'))[2][1];
const ctx = {}; vm.createContext(ctx);
vm.runInContext(js.slice(0, js.indexOf("const landOf")) + ";globalThis.__={L,OFF,TT,FL};", ctx);
const { L, OFF, TT, FL } = ctx.__;
const T = (o, lg) => (o && (o[lg] || o.de)) || "";

// --- Stil, Icon und Logo von einer bestehenden statischen Seite übernehmen ---
const ref = fs.readFileSync(path.join(ROOT, "alltag-briefvorlagen.html"), "utf8");
const STYLE = ref.match(/<style>[\s\S]*?<\/style>/)[0].replace("</style>",
  ".cta{display:inline-block;background:var(--brand);color:#fff;font-weight:700;padding:12px 18px;border-radius:12px;text-decoration:none;margin:6px 8px 6px 0;border:0;font-size:16px;cursor:pointer}" +
  ".cta.ghost{background:transparent;color:var(--brand);border:2px solid var(--brand)}" +
  "pre.brief{white-space:pre-wrap;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;font:16px/1.6 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;direction:ltr;text-align:left}" +
  ".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;padding:0;list-style:none}" +
  ".grid a{display:block;height:100%;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;text-decoration:none;color:var(--ink);font-weight:600}" +
  ".grid a small{display:block;color:var(--muted);font-weight:400}.de{color:var(--muted);font-size:.9em}" +
  "details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:8px 0}summary{font-weight:600;cursor:pointer}" +
  "footer{border-top:1px solid var(--line);margin-top:40px;padding:20px 0;font-size:15px}footer .wrap{display:flex;flex-wrap:wrap;gap:14px}" +
  ".note{color:var(--muted);font-size:15px}@media print{header,footer,.cta,.noprint{display:none}}</style>");
const ICON = ref.match(/<link rel="icon"[^>]*>/)[0];
const LOGO = ref.match(/<a class="logo"[\s\S]*?<\/a>/)[0].replace('href="./"', 'href="/"');

// Titel der bestehenden Hilfeseiten je Sprache (aus deren <h1>)
const HELP = ["aufenthalt-laeuft-ab", "abschiebung-hilfe", "sozialleistungen-antrag", "alltag-briefvorlagen", "familie-schule", "auto-gewerbe-gesundheit"];
const helpTitle = (lg, p) => {
  const f = path.join(ROOT, lg === "de" ? "" : lg, p + ".html");
  if (!fs.existsSync(f)) return null;
  const m = fs.readFileSync(f, "utf8").match(/<h1>([\s\S]*?)<\/h1>/);
  return m ? m[1].replace(/<[^>]+>/g, "").trim() : null;
};

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = s => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ph = s => s.replace(/\{\{(\w+)\}\}/g, (m, k) => "[" + T(FL[k], "de") + "]");
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));

const items = L.map(l => {
  const tObj = l.tt ? TT[l.tt].t : l.t, wObj = l.tt ? TT[l.tt].w : l.w, o = OFF[l.a].n.split(" / ")[0];
  return { l, tObj, wObj, o, oFull: OFF[l.a].n, slug: slug(o + "-" + tObj.de) };
});

function letterText(l) {
  const lines = ["[" + T(FL.name, "de") + "]", "[" + T(FL.street, "de") + "]", "[" + T(FL.city, "de") + "]", "",
    OFF[l.a].to || OFF[l.a].n, "[Anschrift der Behörde]", "", "[Ort], [Datum]", "",
    l.ref + ": [" + l.ref + "]", "", "Betreff: " + ph(l.s), "", "Sehr geehrte Damen und Herren,", ""];
  for (const p of l.b(() => true)) lines.push(ph(p), "");
  lines.push("Mit freundlichen Grüßen", "", "[Unterschrift]", "[" + T(FL.name, "de") + "]");
  return lines.join("\n");
}

// SEO: Welche Vorlagen/Sprachen Google indexieren darf, steht in tools/idx.js (24.12.2026).
const { isOpen, isOpenUrl } = require("./idx.js");
const altLangs = rel => LANGS.filter(x => isOpen(x, rel));
function page({ lg, rel, title, desc, h1, crumbs, body, ld }) {
  const S = I[lg], dir = lg === "ar" ? "rtl" : "ltr", url = pre(lg) + rel;
  const noidx = !isOpen(lg, rel);
  const alts = noidx ? '<meta name="robots" content="noindex,follow">' : altLangs(rel).map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${pre(x)}${rel}">`).join("\n") +
    (isOpen("de", rel) ? `\n<link rel="alternate" hreflang="x-default" href="${SITE}${rel}">` : "");
  const nav = LANGS.map(x => `<a href="${pre(x)}${rel}" hreflang="${x}"${x === lg ? ' aria-current="page"' : ""}>${esc(I[x].name)}</a>`).join("");
  return `<!doctype html>
<html lang="${lg}" dir="${dir}">
<head>
<meta charset="utf-8">
<script>if(location.protocol=="http:"&&location.hostname.slice(-13)=="amtsbriefe.de")location.replace("https:"+location.href.slice(5))</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
${alts}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(h1)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:site_name" content="Amtsbriefe"><meta property="og:locale" content="${lg}">
<meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1F4E8C">
${ICON}
${STYLE}
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n")}
<script data-goatcounter="https://amtsbriefede.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<header><div class="wrap">${LOGO}
<nav class="langs" aria-label="Sprache">${nav}</nav></div></header>
<main class="wrap">
<nav class="crumb">${crumbs.map(([n, u]) => u ? `<a href="${u}">${esc(n)}</a>` : esc(n)).join(" › ")}</nav>
<h1>${esc(h1)}</h1>
${body}
<p class="note noprint">${esc(KI_TXT[lg] || KI_TXT.de)}</p><a class="cta noprint" href="/ki-hilfe.html">${esc(KI_T[lg] || KI_T.de)} →</a>
<p class="note">${esc(S.disc)} ${esc(S.stand)}: ${STAND_DE}</p>
</main>
<footer><div class="wrap"><a href="/">Amtsbriefe</a>${NAVL(lg)}<a href="${pre(lg)}/vorlagen.html">${esc(S.ft[0])}</a><a href="/ki-hilfe.html">${esc(KI_T[lg] || KI_T.de)}</a><a href="/frist-rechner.html">${esc(S.ft[1])}</a><a href="/woerterbuch.html">${esc(S.ft[2])}</a><a href="${pre(lg)}/ueber-uns.html">${ABOUT_NAV[lg]}</a><a href="/impressum.html">Impressum</a><a href="/datenschutz.html">Datenschutz</a></div></footer>
<script>document.querySelectorAll("[data-copy]").forEach(function(b){b.onclick=function(){var t=document.getElementById(b.dataset.copy).textContent,o=b.textContent,d=function(){b.textContent=${JSON.stringify(S.copied)};setTimeout(function(){b.textContent=o},1800)};try{navigator.clipboard.writeText(t).then(d,d)}catch(e){d()}}});
document.querySelectorAll("[data-lang]").forEach(function(a){a.addEventListener("click",function(){try{localStorage.setItem("bb-lang",a.dataset.lang)}catch(e){}})});</script>
</body>
</html>
`;
}

const crumbLD = list => ({ "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: list.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: SITE + u })) });

const urls = [], LASTMOD = {};
// Datum (Stand, dateModified, sitemap lastmod) nur ändern, wenn sich der Inhalt wirklich geändert hat.
// Sonst bekäme Google bei jedem Lauf für alle Seiten ein neues lastmod – das macht lastmod wertlos
// und verschwendet Crawl-Budget (Search Console 23.11.2026: 280 Seiten „Keşfedildi – dizine eklenmemiş“).
const OLD_LM = {};
for (const m of (fs.existsSync(path.join(ROOT, "sitemap.xml")) ? fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8") : "").matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) OLD_LM[m[1]] = m[2];
function writeIfChanged(file, html, url) {
  const norm = (x, isoD) => isoD ? x.split(isoD).join("D").split(isoD.split("-").reverse().join(".")).join("D") : x;
  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file, "utf8"), m = old.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/) || old.match(/(\d{2})\.(\d{2})\.(\d{4})<\/p>\s*<\/main>/);
    const oldD = m ? (m.length === 4 ? `${m[3]}-${m[2]}-${m[1]}` : m[1]) : null;
    if (oldD && norm(old, oldD) === norm(html, STAND)) { LASTMOD[url] = oldD; return; }
    // Nur noindex/hreflang geändert: schreiben, aber altes Datum behalten.
    const bare = x => x.replace(/<link rel="alternate"[^>]*>\n?|<meta name="robots"[^>]*>\n?/g, "");
    if (oldD && norm(bare(old), oldD) === norm(bare(html), STAND)) {
      fs.writeFileSync(file, html.split(STAND).join(oldD).split(STAND_DE).join(oldD.split("-").reverse().join("."))); LASTMOD[url] = oldD; return;
    }
    if (old === html) { LASTMOD[url] = OLD_LM[url] || STAND; return; }
  }
  fs.writeFileSync(file, html); LASTMOD[url] = STAND;
}
for (const lg of LANGS) {
  const S = I[lg], P = pre(lg);
  fs.mkdirSync(path.join(ROOT, lg === "de" ? "" : lg, "vorlage"), { recursive: true });

  for (const it of items) {
    const { l, o } = it, t = T(it.tObj, lg), when = T(it.wObj, lg);
    const rel = `/vorlage/${it.slug}.html`;
    const h1 = `${o}: ${t} – ${S.mv}`;
    // Suchmaschinen-Titel: Google kürzt ab ca. 60 Zeichen. Erste Variante nehmen, die passt,
    // damit "Muster/Vorlage" (Suchbegriff) nicht abgeschnitten wird.
    const title0 = `${o}: ${t} – ${S.mv}`;
    // Gibt es denselben Vorlagentitel bei mehreren Ämtern (z. B. „Termin anfragen“), nur Varianten mit Amt – sonst doppelte <title>.
    const shared = items.filter(x => T(x.tObj, lg) === t).length > 1;
    const title = TITLE_OVR[`${lg}/${it.slug}`] || [`${title0} | Amtsbriefe`, title0, `${o}: ${t} – ${S.sample}`, ...(shared ? [] : [`${t} – ${S.mv}`, `${t} – ${S.sample}`]), `${o}: ${t}`, ...(shared ? [] : [t])]
      .find(x => x.length <= 60) || title0;
    // Google zeigt ca. 155 Zeichen: Erklärung kürzen (Satz- bzw. Wortgrenze), Schlusssatz (kostenlose Vorlage) immer behalten.
    const desc = DESC_OVR[`${lg}/${it.slug}`] || (() => {
      const tail = S.descTail, room = 155 - tail.length - 1;
      if (when.length <= room) return `${when} ${tail}`;
      const sents = when.match(/[^.!?。]+[.!?。]+/g) || [];
      let lead = "";
      for (const x of sents) { if ((lead + x).trim().length <= room) lead += x; else break; }
      lead = lead.trim();
      // Kein abgeschnittener Satz mit „…“ (12.12.2026: 221 Seiten betroffen, schlechte Klickrate):
      // erster Satz allein, wenn er passt – sonst vollständiger Kurzsatz aus Amt + Vorlage + Schlusssatz.
      if (!lead) {
        const first = (sents[0] || when).trim();
        if (first.length <= 155) return first;
        return `${o}: ${t} – ${S.mv}. ${tail}`.length <= 155 ? `${o}: ${t} – ${S.mv}. ${tail}` : `${t}: ${tail}`.slice(0, 155);
      }
      return `${lead} ${tail}`;
    })();
    const fields = [...new Set(["name", "street", "city", ...l.f])]
      .map(k => esc(T(FL[k], lg)) + (lg !== "de" ? ` <span class="de">(${esc(T(FL[k], "de"))})</span>` : "")).concat([esc(l.ref)]);
    const others = items.filter(x => x.l.a === l.a && x !== it);
    const xt = X[l.id] && X[l.id][lg];
    // Nur die erste allgemeine FAQ (Versand): die beiden anderen standen wortgleich auf allen Vorlagen (24.12.2026 entfernt).
    const faq = (xt && xt.faq ? xt.faq.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []) : []).concat(S.faqs.slice(0, 1).map(([q, a]) => [fmt(q, { o }), a]));
    const relLinks = (REL[l.id] || []).map(r => {
      if (r === "f:") return ["/frist-rechner.html", S.frist];
      if (r.startsWith("p:")) { const n = helpTitle(lg, r.slice(2)); return n ? [`${P}/${r.slice(2)}.html`, n] : null; }
      const x = items.find(y => y.l.id === r.slice(2)); return x ? [`${P}/vorlage/${x.slug}.html`, T(x.tObj, lg)] : null;
    }).filter(Boolean);
    const body = `<p class="intro">${esc(when)}</p>
<p><a class="cta" href="/#brief=${l.id}" data-lang="${lg}">${esc(S.fill)}</a><a class="cta ghost" href="/frist-rechner.html">${esc(S.frist)}</a></p>
<h2>${esc(S.sample)}: ${esc(t)}</h2>
${S.de_note ? `<p>${esc(S.de_note)}</p>` : ""}
<pre class="brief" id="brief" lang="de">${esc(letterText(l))}</pre>
<p class="noprint"><button class="cta ghost" type="button" data-copy="brief">${esc(S.copy)}</button></p>
<h2>${esc(S.need)}</h2>
<ul>${fields.map(f => `<li>${f}</li>`).join("")}</ul>
<h2>${esc(S.howto)}</h2>
<ol class="steps">${S.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
${xt ? `<h2>${esc(X._h[lg])}</h2>\n<ul class="tips">${xt.tips.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
<h2>${esc(S.faq)}</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
${relLinks.length ? `<h2>${esc(REL_H[lg])}</h2><ul class="grid">${relLinks.map(([u, n]) => `<li><a href="${u}">${esc(n)}</a></li>`).join("")}</ul>\n` : ""}${others.length ? `<h2>${esc(fmt(S.more, { o: it.oFull }))}</h2><ul class="grid">${others.map(x => `<li><a href="${P}/vorlage/${x.slug}.html">${esc(T(x.tObj, lg))}</a></li>`).join("")}</ul>` : ""}
<p><a href="${P}/vorlagen.html">${esc(fmt(S.all, { n: items.length }))}</a></p>`;
    const crumbs = [["Amtsbriefe", "/"], [S.tmpl, `${P}/vorlagen.html`], [t, null]];
    const ld = [crumbLD([["Amtsbriefe", "/"], [S.tmpl, `${P}/vorlagen.html`], [t, P + rel]]),
      { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lg, mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@context": "https://schema.org", "@type": "Article", headline: h1, inLanguage: lg, dateModified: STAND, publisher: { "@type": "Organization", name: "Amtsbriefe", url: SITE + "/" } }];
    writeIfChanged(path.join(ROOT, lg === "de" ? "" : lg, "vorlage", it.slug + ".html"), page({ lg, rel, title, desc, h1, crumbs, body, ld }), SITE + P + rel);
    urls.push(SITE + P + rel);
  }

  // Übersicht
  const groups = {};
  for (const it of items) (groups[it.oFull] = groups[it.oFull] || []).push(it);
  const help = HELP.map(p => [p, helpTitle(lg, p)]).filter(x => x[1]);
  const hubBody = `<p class="intro">${esc(fmt(S.hubIntro, { n: items.length }))}</p>
${Object.entries(groups).map(([o, list]) => `<h2>${esc(o)}</h2><ul class="grid">${list.map(x => { const w = T(x.wObj, lg); return `<li><a href="${P}/vorlage/${x.slug}.html">${esc(T(x.tObj, lg))}<small>${esc(w.slice(0, 90))}${w.length > 90 ? "…" : ""}</small></a></li>`; }).join("")}</ul>`).join("\n")}
${help.length ? `<h2>${esc(S.help)}</h2><ul class="grid">${help.map(([p, n]) => `<li><a href="${P}/${p}.html">${esc(n)}</a></li>`).join("")}</ul>` : ""}`;
  writeIfChanged(path.join(ROOT, lg === "de" ? "" : lg, "vorlagen.html"), page({ lg, rel: "/vorlagen.html",
    title: `${S.hubTitle} | Amtsbriefe`.length <= 60 ? `${S.hubTitle} | Amtsbriefe` : S.hubTitle, desc: fmt(S.hubDesc || S.hubIntro, { n: items.length }),
    h1: S.hubH1, crumbs: [["Amtsbriefe", "/"], [S.tmpl, null]], body: hubBody,
    ld: [crumbLD([["Amtsbriefe", "/"], [S.tmpl, `${P}/vorlagen.html`]]),
      { "@context": "https://schema.org", "@type": "ItemList", itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}${P}/vorlage/${x.slug}.html`, name: T(x.tObj, lg) })) }] }), SITE + P + "/vorlagen.html");
  urls.push(SITE + P + "/vorlagen.html");
}

// --- Sitemap (alte Vorlagen-Einträge aller Sprachen ersetzen) ---
const smPath = path.join(ROOT, "sitemap.xml");
let sm = fs.readFileSync(smPath, "utf8").replace(/<url><loc>https:\/\/amtsbriefe\.de\/(?:[a-z]{2}\/)?(?:vorlage\/[^<]+|vorlagen\.html)<\/loc>[\s\S]*?<\/url>\n?/g, "");
const alt = u => { const rel = u.slice(SITE.length).replace(/^\/[a-z]{2}(?=\/)/, "");
  return altLangs(rel).map(x => `<xhtml:link rel="alternate" hreflang="${x}" href="${SITE}${pre(x)}${rel}"/>`).join("") +
    (isOpen("de", rel) ? `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${rel}"/>` : ""); };
const idxUrls = urls.filter(isOpenUrl);
sm = sm.replace("</urlset>", idxUrls.map(u => `<url><loc>${u}</loc><lastmod>${LASTMOD[u] || STAND}</lastmod>${alt(u)}</url>`).join("\n") + "\n</urlset>");
fs.writeFileSync(smPath, sm);
fs.writeFileSync(path.join(__dirname, "vorlagen-urls.txt"), idxUrls.join("\n") + "\n");
console.log(`${items.length} Vorlagen × ${LANGS.length} Sprachen + Übersichten = ${urls.length} Seiten (davon ${idxUrls.length} indexierbar)`);
