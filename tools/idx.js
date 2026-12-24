// Welche Seiten Google indexieren darf (24.12.2026, Milens Entscheidung im Chat „Sen yap hepsini“).
// Gesperrte Seiten bleiben für Besucher erreichbar, bekommen aber noindex, kein hreflang und keinen Sitemap-Eintrag.
// Grund: Impressionen seit 13.11.2026 fast 0, 80 indexiert / 685 nicht – vermutlich zu viele fast gleiche Seiten.
// Daten: Search Console 27.10.–22.12.2026, Textähnlichkeit der de-Vorlagen (≥ 55 % gleiche 4-Wort-Folgen).
// Wieder öffnen: Eintrag hier ändern, build.js + vorlagen.js laufen lassen; bei Hilfeseiten Sitemap-Eintrag aus git zurückholen.
const fs = require("fs"), path = require("path");
const SITE = "https://amtsbriefe.de";

// Briefvorlagen: grundsätzlich nur de/tr/en …
const LETTER_LANGS = ["de", "tr", "en"];
// … ohne die fast gleichen Vorlagen …
const THIN = new Set(["fuehrerscheinstelle-termin-anfragen", "rathaus-termin-anfragen", "krankenkasse-termin-anfragen",
  "agentur-fuer-arbeit-termin-anfragen", "bafoeg-amt-termin-anfragen", "finanzamt-termin-anfragen", "auslaenderbehoerde-termin-anfragen",
  "jobcenter-termin-anfragen", "agentur-fuer-arbeit-termin-verschieben", "jobcenter-termin-verschieben", "rathaus-termin-fuer-die-anmeldung",
  "bamf-nachfragen-zum-stand", "auslaenderbehoerde-nachfragen-zum-stand", "bamf-fahrtkostenzuschuss", "krankenkasse-neue-gesundheitskarte",
  "jobcenter-bitte-um-schriftlichen-bescheid", "krankenkasse-widerspruch-gegen-einen-bescheid"]);
// … plus einzelne Seiten mit Nachfrage (Impressionen/Klicks), auch in anderen Sprachen.
const OPEN = new Set(["en/bamf-nachfragen-zum-stand", "en/jobcenter-termin-anfragen", "en/agentur-fuer-arbeit-termin-verschieben",
  "de/rathaus-termin-fuer-die-anmeldung", "en/jobcenter-bitte-um-schriftlichen-bescheid",
  "uk/finanzamt-steuerklasse-wechseln", "pl/finanzamt-steuerklasse-wechseln", "ro/finanzamt-steuerklasse-wechseln",
  "pl/rathaus-abmeldung-bei-umzug-ins-ausland", "ar/jobcenter-veraenderungsmitteilung",
  "uk/bamf-zulassung-zum-integrationskurs", "ro/bamf-zulassung-zum-integrationskurs", "uk/bamf-befreiung-vom-kostenbeitrag"]);
// Hilfeseiten und Übersichten in diesen Sprachen: 2 Impressionen in 2 Monaten.
const CLOSED_LANGS = ["el", "bg", "nl"];

const isOpen = (lg, rel) => {
  const m = rel.match(/^\/vorlage\/(.+)\.html$/);
  if (!m) return !CLOSED_LANGS.includes(lg);
  return OPEN.has(`${lg}/${m[1]}`) || (LETTER_LANGS.includes(lg) && !THIN.has(m[1]));
};
const split = u => { const m = u.slice(SITE.length).match(/^\/([a-z]{2})(\/.*)$/); return m ? [m[1], m[2]] : ["de", u.slice(SITE.length)]; };
const isOpenUrl = u => isOpen(...split(u));

// Nach build.js: Hilfeseiten und Sitemap anpassen (Briefvorlagen macht vorlagen.js selbst).
const NOIDX = '<meta name="robots" content="noindex,follow">';
function apply(root) {
  let closed = 0;
  for (const d of [root, ...fs.readdirSync(root).filter(x => /^[a-z]{2}$/.test(x)).map(x => path.join(root, x))]) {
    const lg = d === root ? "de" : path.basename(d);
    for (const f of fs.readdirSync(d).filter(x => x.endsWith(".html") && x !== "vorlagen.html")) {
      const file = path.join(d, f), old = fs.readFileSync(file, "utf8");
      const alt = /<link rel="alternate" hreflang="[^"]+" href="([^"]+)">\n?/g;
      let h;
      if (isOpen(lg, "/" + f)) h = old.replace(alt, (m, u) => (isOpenUrl(u) ? m : ""));
      else {
        closed++;
        h = old.replace(alt, "");
        if (!h.includes(NOIDX)) h = h.replace(/(<link rel="canonical"[^>]*>\n?)/, (m) => m.trimEnd() + "\n" + NOIDX + "\n");
      }
      if (h !== old) fs.writeFileSync(file, h);
    }
  }
  const sp = path.join(root, "sitemap.xml"), sm = fs.readFileSync(sp, "utf8");
  const s2 = sm.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>\n?/g, (m, u) => isOpenUrl(u)
    ? m.replace(/\s*<xhtml:link [^>]*href="([^"]+)"[^>]*\/>/g, (x, v) => (isOpenUrl(v) ? x : "")) : "");
  if (s2 !== sm) fs.writeFileSync(sp, s2);
  console.log("noindex:", closed, "Hilfeseiten; Sitemap:", (s2.match(/<loc>/g) || []).length, "URLs");
}
module.exports = { isOpen, isOpenUrl, apply };
