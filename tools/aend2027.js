const NAVL = require("./navlinks.js");
// "Was ändert sich 2027?" page (10 cards with status) in 12 languages (content: src/a2027/<lang>.json). Called from build.js.
// Geprüft 13.12.2026: MiLoV5 § 1; Bundesregierung (Minijob 633 €, Einkommensteuerreform 2027 – Kindergeld 267 € geplant, Kindergeld ohne Antrag,
// Führerschein-Umtausch 2002–2004 bis 19.01.2027); § 10, § 175 Abs. 4 SGB V; BMG Zusatzbeitrag 2027 2,9 %; StMB Bayern/VMK 30.09.2026 (Deutschlandticket 66,80 €);
// Tarifbestimmungen Deutschlandticket (Kündigung bis 10. zum Monatsende); DHL Group 20.10.2026 (Standardbrief 1,15 €, Vorbehalt BNetzA).
// 24.12.2026: Kindergeld – Bundestag hat Reform 2026 nicht beschlossen, Januar weiter 259 €; Porto 1,15 € am 18.12.2026 vorläufig genehmigt (BNetzA).
const fs = require("fs");
const path = require("path");
module.exports = function ({ CSS, LOGO, LANGS, SITE, VORL, ABOUT_NAV, esc, root, out }) {
  const SLUG = "aenderungen-2027", STAND = "24.12.2026";
  const G = "https://www.gesetze-im-internet.de/";
  // per card: [source label, url], help link [type, target]
  const META = [
    [["MiLoV5 § 1", G + "milov5/BJNR10C0A0025.html"], ["p", "ihre-rechte"]],
    [["Bundesregierung: Mindestlohn", "https://www.bundesregierung.de/breg-de/aktuelles/mindestlohn-steigt-2391010"], ["v", "jobcenter-veraenderungsmitteilung"]],
    [["§ 10 SGB V", G + "sgb_5/__10.html"], ["v", "krankenkasse-familienversicherung-beantragen"]],
    [["Bundesregierung: Einkommensteuerreform 2027", "https://www.bundesregierung.de/breg-de/aktuelles/einkommensteuerreform-2027-2451192"], ["p", "sozialleistungen-antrag"]],
    [["Bundesregierung: Kindergeld ohne Antrag", "https://www.bundesregierung.de/breg-de/aktuelles/kindergeld-ohne-antrag-2412916"], ["p", "familie-schule"]],
    [["Verkehrsministerkonferenz (StMB Bayern)", "https://www.stmb.bayern.de/med/pressemitteilungen/pressearchiv/2026/115/index.php"], ["v", "verkehrsunternehmen-deutschlandticket-kuendigen"]],
    [["Bundesnetzagentur: Porto 2027", "https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261218_Porto.html"], ["p", "vorlagen"]],
    [["§ 175 SGB V", G + "sgb_5/__175.html"], ["v", "krankenkasse-sonderkuendigung-wegen-zusatzbeitrag"]],
    [["§ 20 SGB II", G + "sgb_2/__20.html"], ["p", "grundsicherungsgeld"]],
    [["Bundesregierung: Führerschein-Umtausch", "https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/faq-fuehrerschein-umtausch-1842574"], ["v", "fuehrerscheinstelle-termin-anfragen"]]];
  const F = Object.fromEntries(LANGS.map(([l]) => [l, JSON.parse(fs.readFileSync(path.join(__dirname, "src", "a2027", l + ".json"), "utf8"))]));
  const pre = l => (l === "de" ? "" : "/" + l);
  const url = l => `${SITE}/${l === "de" ? "" : l + "/"}${SLUG}.html`;
  const rel = (from, l) => (from === "de" ? "" : "../") + (l === "de" ? "" : l + "/") + SLUG + ".html";
  const extra = `.rc{display:grid;gap:.8rem;margin:1rem 0}.rc article{border:1px solid #d6dde8;border-radius:12px;padding:.9rem 1rem;background:#fff}
.rc h2{font-size:1.1rem;margin:0 0 .4rem}.rc h2 span{display:inline-grid;place-items:center;width:1.7rem;height:1.7rem;border-radius:50%;background:#1F4E8C;color:#fff;font-size:.9rem;margin-inline-end:.5rem}
.rc p{margin:.3rem 0}.rc .src{font-size:.9rem;color:#445}.note{background:#fff8e1;border-radius:10px;padding:.7rem .9rem}.st{display:inline-block;font-size:.8rem;font-weight:700;border-radius:999px;padding:.1rem .55rem;margin-inline-start:.4rem;vertical-align:middle}.st-ok{background:#e3f4e8;color:#1b5e20}.st-plan{background:#fff3cd;color:#7a4b00}.st-ann{background:#e8eefc;color:#1F4E8C}`;
  for (const [lang] of LANGS) {
    const f = F[lang], L = f.lab, dir = lang === "ar" ? "rtl" : "ltr";
    const help = m => { if (!m) return ""; const [t, x] = m; const h = t === "v" ? `${pre(lang)}/vorlage/${x}.html` : t === "r" ? `${root(lang)}${x}.html` : t === "x" ? x : `${pre(lang)}/${x}.html`; return ` · <a href="${h}"${t === "x" ? ' rel="noopener"' : ""}>${esc(L.go)} →</a>`; };
    const ld = [{ "@context": "https://schema.org", "@type": "ItemList", dateModified: STAND.split(".").reverse().join("-"), inLanguage: lang, name: f.h1, url: url(lang),
      itemListElement: f.cards.map(([h], i) => ({ "@type": "ListItem", position: i + 1, name: h, url: `${url(lang)}#r${i + 1}` })) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Amtsbriefe", item: `${SITE}/${lang === "de" ? "" : lang + "/"}` }, { "@type": "ListItem", position: 2, name: f.nav, item: url(lang) }] }];
    const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<script>if(location.protocol=="http:"&&location.hostname.slice(-13)=="amtsbriefe.de")location.replace("https:"+location.href.slice(5))</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(f.title)}</title>
<meta name="description" content="${esc(f.desc)}">
<link rel="canonical" href="${url(lang)}">
${LANGS.map(([l]) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${url("de")}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(f.h1)}"><meta property="og:description" content="${esc(f.desc)}"><meta property="og:url" content="${url(lang)}"><meta property="og:image" content="https://amtsbriefe.de/og-image.png">
<meta name="theme-color" content="#1F4E8C">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(LOGO.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))}">
<style>${CSS}${extra}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script data-goatcounter="https://amtsbriefede.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<header><div class="wrap"><a class="logo" href="${root(lang)}">${LOGO}Amtsbriefe</a>
<nav class="langs" aria-label="Sprache">${LANGS.map(([l, n]) => `<a href="${rel(lang, l)}" hreflang="${l}"${l === lang ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav></div></header>
<main class="wrap">
<nav class="crumb"><a href="${root(lang)}">Amtsbriefe</a> › ${esc(f.nav)}</nav>
<h1>${esc(f.h1)}</h1>
<p class="intro">${esc(f.intro)}</p>
<div class="rc">
${f.cards.map(([h, t], i) => `<article id="r${i + 1}"><h2><span>${i + 1}</span>${esc(h)} <em class="st st-${f.st[i]}">${esc(L.st[f.st[i]])}</em></h2><p>${esc(t)}</p><p class="src">${esc(L.src)}: <a href="${META[i][0][1]}" rel="noopener">${esc(META[i][0][0])}</a>${help(META[i][1])}</p></article>`).join("\n")}
</div>
<p class="note">${esc(L.note)}</p>
<p><small>${esc(L.stand)}: ${STAND}</small></p>
</main>
<footer><div class="wrap"><a href="${root(lang)}">Amtsbriefe</a>${NAVL(lang)}<a href="${pre(lang)}/vorlagen.html">${VORL[lang] || VORL.de}</a><a href="${pre(lang)}/ueber-uns.html">${ABOUT_NAV[lang]}</a><a href="${root(lang)}impressum.html">Impressum</a><a href="${root(lang)}datenschutz.html">Datenschutz</a></div></footer>
</body>
</html>
`;
    const d = lang === "de" ? out : path.join(out, lang);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, SLUG + ".html"), html);
  }
  console.log("built", LANGS.length, "aenderungen-2027 pages");
};
