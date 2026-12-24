const NAVL = require("./navlinks.js");
// Builds the static help pages (Aufenthalt, Abschiebung, Sozialleistungen, Alltag, Familie & Schule, Auto/Gewerbe/Gesundheit) in 12 languages.
// Usage: node build.js  -> writes into ./out
const fs = require("fs");
const path = require("path");
const { SAMPLE, LABELS, LETTERS, head, foot } = require("./src/letters");
const C = Object.assign({}, require("./src/content-de-en-tr"), require("./src/content-bg-ar-uk"), require("./src/content-pl-ku"));
const SZ = require("./src/content-sozial");
const VORL = Object.fromEntries(Object.entries(require("./src/vorlagen-i18n.json")).map(([k, v]) => [k, v.ft[0]]));
for (const l of Object.keys(SZ)) C[l].sozial = SZ[l].sozial;
const AL = require("./src/content-alltag");
for (const l of Object.keys(AL)) C[l].alltag = AL[l].alltag;
Object.assign(C, require("./src/content-neu.json")); // el, fr, nl, ro, es
delete C.ku; // Kurdisch am 18.12.2026 entfernt
// "Familie & Schule" page: one JSON per language in src/familie/; contact URLs are language-independent.
// Facts checked 05.11.2026: gesetze-im-internet.de (PStG §§ 18-20, 59, 62; SGB VIII §§ 8, 17, 18, 24, 59; BGB §§ 1712, 1713),
// familienportal.de (Beistandschaft kostenlos; Kita-Suche; Anmeldung Standesamt), bra.nrw.de (§ 43 SchulG NRW).
const FAM_URLS = [
  "https://familienportal.de/familienportal/lebenslagen/ausbildung-beruf/kinderbetreuung/wie-finde-ich-einen-kita-platz--155596",
  "https://familienportal.de/familienportal/lebenslagen/schwangerschaft-geburt/anmeldung-standesamt/anmeldung-kind-standesamt--190402",
  "https://familienportal.de/familienportal/lebenslagen/trennung/allein-und-getrennt-erziehende-eltern/wie-kann-ich-unterhalt-und-vaterschaft-mit-einem-beistand-regeln--126098",
  "https://www.115.de/",
];
// "Auto, Gewerbe, Gesundheit" page. Facts checked 05.11.2026 on gesetze-im-internet.de: FeV §§ 28, 29, 31;
// FZV §§ 6, 15, 16, 25; KraftStG § 13; GewO §§ 14, 146; AufenthG § 4a; AO § 138; SGB IX §§ 2, 151, 152; SGG § 84;
// SGB XI §§ 7a, 7b, 15, 18, 18c, 33; bmv.de (i-Kfz), bundesgesundheitsministerium.de (Antrag auch telefonisch).
const AUTO_URLS = [
  "https://www.bmv.de/SharedDocs/DE/Artikel/StV/Strassenverkehr/internetbasierte-fahrzeugzulassung.html",
  "https://www.bundesgesundheitsministerium.de/themen/pflege/online-ratgeber-pflege/pflegebeduerftig-was-nun",
  "https://www.115.de/",
];
// "Integrationskurs" page. Facts checked 19.11.2026 on gesetze-im-internet.de: IntV §§ 4a, 5, 9, 10, 14, 17; AufenthG § 44.
// Zulassungsstopp Feb. 2026 / 6. Änderung IntV zum 01.08.2026 (Vorranggruppen § 5 Abs. 4 IntV): der-paritaetische.de; 2,29 €/UE: haufe.de, BAMF-Merkblatt.
const INTEG_URLS = [
  "https://bamf-navi.bamf.de/de/",
  "https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/integrationskurse-node.html",
  "https://bamf-navi.bamf.de/de/Themen/Migrationsberatung/",
];
// "Grundsicherungsgeld" page. Facts checked 19.11.2026 on gesetze-im-internet.de: SGB II §§ 31, 31a, 31b, 32; SGB X § 24; SGG § 84 (Monatsfrist); arbeitsagentur.de/grundsicherung-loest-buergergeld-ab (Umstellung 01.07.2026, Bescheide gelten weiter).
const GSG_URLS = ["https://www.arbeitsagentur.de/grundsicherung-loest-buergergeld-ab", "https://bamf-navi.bamf.de/de/Themen/Migrationsberatung/", "https://www.115.de/"];
// "Deutschland verlassen" page (/wegzug-ausland.html). Facts checked 19.11.2026 on gesetze-im-internet.de: BMG §§ 17 Abs. 2, 24 Abs. 2, 54;
// AufenthG § 51 Abs. 1 Nr. 6, 7, Abs. 4, 9; EStG § 68 Abs. 1; SGB I § 60; BGB §§ 568, 573c; rundfunkbeitrag.de (Online-Abmeldung, Grund „ins Ausland verzogen“, Beitragsnummer nötig).
const WEGZUG_URLS = ["https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/abmelden", "https://www.arbeitsagentur.de/familie-und-kinder", "https://www.deutsche-rentenversicherung.de/", "https://www.115.de/"];
// "Brief vom Jobcenter" page (/jobcenter-briefe.html). Facts checked 22.11.2026 on gesetze-im-internet.de: SGB X §§ 24, 37 Abs. 2 (4. Tag), 44, 50;
// SGB II §§ 7b (Erreichbarkeit, Zustimmung, i. d. R. max. 3 Wochen), 32, 37 (Antrag wirkt auf den Monatsersten zurück), 39, 41 Abs. 3 (1 Jahr / 6 Monate), 59 mit § 309 SGB III; SGB I § 66 Abs. 3; SGG § 84.
const JCB_URLS = ["https://www.arbeitsagentur.de/grundsicherung", "https://www.arbeitsagentur.de/grundsicherung-loest-buergergeld-ab", "https://bamf-navi.bamf.de/de/Themen/Migrationsberatung/"];
// "Krankenkasse" page (/krankenkasse.html). Facts checked 22.11.2026 on gesetze-im-internet.de: SGB V §§ 5 Abs. 1 Nr. 1, 2, 13; 10 Abs. 1, 2; 62 Abs. 1; 175 Abs. 1–4;
// 12.12.2026: 2027-Werte ergänzt (Bezugsgröße 4.130 € → Familienversicherung 590 €; Minijob 633 € bei Mindestlohn 14,60 €), Quelle: Rechengrößen 2027 (BMAS-Verordnung). SVBezGrV 2026 § 1 (Bezugsgröße 3 955 €/Monat → 1/7 = 565 €); SGB IV § 8 Abs. 1a (Geringfügigkeitsgrenze = Mindestlohn 13,90 € × 130 / 3, aufgerundet = 603 €); SGG § 84.
const KK_URLS = ["https://patientenberatung.de/", "https://www.bundesgesundheitsministerium.de/themen/krankenversicherung", "https://bamf-navi.bamf.de/de/Themen/Migrationsberatung/"];
// "Job verloren" page (/job-verloren.html). Facts checked 23.12.2026 on gesetze-im-internet.de (Chrome): SGB III §§ 38 Abs. 1 und 3, 137, 141 Abs. 1 und 3,
// 142 Abs. 1, 143 Abs. 1 (30 Monate), 147 Abs. 2 (Dauer-Tabelle), 149 (60/67 %), 159 Abs. 1, 3, 4, 6 (Sperrzeiten 12/3-6-12/1 Wochen), 312; BGB § 623; KSchG § 4 (3 Wochen);
// SGB V §§ 5 Abs. 1 Nr. 2, 188 Abs. 4; AufenthG § 82 Abs. 1 (Blaue Karte, 12 Monate) und Abs. 6 (2 Wochen); FreizügG/EU § 2 Abs. 3; SGB II § 37 (geprüft 22.11.);
// arbeitsagentur.de „Ihre Schritte, wenn Sie arbeitslos werden“ (arbeitslos melden spätestens am ersten Tag, online oder persönlich).
const JOBV_URLS = ["https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/arbeitslosengeld/ihre-schritte-wenn-sie-arbeitslos-werden", "https://www.arbeitsagentur.de/grundsicherung", "https://bamf-navi.bamf.de/de/Themen/Migrationsberatung/"];
for (const [dir, key, urls] of [["jobv", "jobv", JOBV_URLS], ["familie", "familie", FAM_URLS], ["auto", "auto", AUTO_URLS], ["integ", "integ", INTEG_URLS], ["gsg", "gsg", GSG_URLS], ["wegzug", "wegzug", WEGZUG_URLS], ["jcb", "jcb", JCB_URLS], ["kk", "kk", KK_URLS]]) for (const l of Object.keys(C)) {
  const f = JSON.parse(fs.readFileSync(path.join(__dirname, "src", dir, l + ".json"), "utf8"));
  f.contacts = f.contacts.map((c, i) => [c[0], c[1], c[2], urls[i]]);
  C[l][key] = f;
}

const ABOUT_NAV = {"de": "Über uns", "tr": "Hakkımızda", "bg": "За нас", "ar": "من نحن", "uk": "Про нас", "pl": "O nas", "en": "About us", "el": "Σχετικά με εμάς", "fr": "À propos", "nl": "Over ons", "ro": "Despre noi", "es": "Sobre nosotros", "ku": "Derbarê me de"};
const SEO = require("./src/seo.json"); // short search titles/descriptions
const SITE = "https://amtsbriefe.de";
// Rechtsstand je Seite. 16.11.2026: Normen der Seiten aufenthalt, abschiebung, sozial (AufenthG §§ 11, 23a, 59, 60a, 81, 84;
// VwGO §§ 58, 75, 81; AsylG § 74; BerHG § 1; WoGG §§ 7, 25; BKGG § 6a; BEEG §§ 7, 13; UVG § 4; SGB XII § 44; SGG § 88)
// auf gesetze-im-internet.de geprüft: Aussagen weiterhin zutreffend. Übrige Seiten zuletzt geprüft am 12.11.2026.
const STAND_BY = { jobv: "23.12.2026", jcb: "22.11.2026", kk: "12.12.2026", wegzug: "19.11.2026", gsg: "19.11.2026", aufenthalt: "16.11.2026", abschiebung: "25.11.2026", sozial: "16.11.2026", integ: "22.11.2026" };
const STAND = "12.11.2026";
const LANGS = [["de","Deutsch"],["tr","Türkçe"],["bg","Български"],["ar","العربية"],["uk","Українська"],["pl","Polski"],["en","English"],["el","Ελληνικά"],["fr","Français"],["nl","Nederlands"],["ro","Română"],["es","Español"]];
const STEP = { de: "Schritt für Schritt", tr: "Adım adım", bg: "Стъпка по стъпка", ar: "خطوة بخطوة", uk: "Крок за кроком", pl: "Krok po kroku", en: "Step by step", el: "Βήμα προς βήμα", fr: "Étape par étape", nl: "Stap voor stap", ro: "Pas cu pas", es: "Paso a paso", ku: "Gav bi gav" };
const PAGES = { aufenthalt: "aufenthalt-laeuft-ab", abschiebung: "abschiebung-hilfe", sozial: "sozialleistungen-antrag", alltag: "alltag-briefvorlagen", familie: "familie-schule", auto: "auto-gewerbe-gesundheit", stelle: "zustaendige-stelle", integ: "integrationskurs", gsg: "grundsicherungsgeld", wegzug: "wegzug-ausland", jcb: "jobcenter-briefe", kk: "krankenkasse", jobv: "job-verloren" };
// "Zuständige Stelle finden" (tools/stelle.js) has its own template; here only its h1 is needed for the cross links.
for (const l of Object.keys(C)) C[l].stelle = { h1: JSON.parse(fs.readFileSync(path.join(__dirname, "src", "stelle", l + ".json"), "utf8")).h1 };
const SRC_SOZ = [["§ 25 WoGG","wogg/__25.html"],["§ 7 WoGG","wogg/__7.html"],["§ 6a BKGG","bkgg_1996/__6a.html"],["§ 7 BEEG","beeg/__7.html"],["§ 13 BEEG","beeg/__13.html"],["§ 4 UVG","uhvorschg/__4.html"],["§ 44 SGB XII","sgb_12/__44.html"],["§ 88 SGG","sgg/__88.html"],["§ 75 VwGO","vwgo/__75.html"]];
const SOURCES = {
  aufenthalt: [["§ 81 AufenthG","aufenthg_2004/__81.html"],["§ 84 AufenthG","aufenthg_2004/__84.html"],["§ 58 VwGO","vwgo/__58.html"],["§ 81 VwGO","vwgo/__81.html"],["§ 29 VwVfG","vwvfg/__29.html"],["§ 1 BerHG","berathig/__1.html"]],
  sozial: SRC_SOZ,
  alltag: [["§ 56 TKG","tkg_2021/__56.html"],["§ 309 BGB","bgb/__309.html"],["§ 312k BGB","bgb/__312k.html"],["§ 11 VVG","vvg_2008/__11.html"],["§ 13a RDG","rdg/__13a.html"],["§ 195 BGB","bgb/__195.html"],["§ 199 BGB","bgb/__199.html"],["§ 692 ZPO","zpo/__692.html"],["§ 536 BGB","bgb/__536.html"],["§ 536c BGB","bgb/__536c.html"],["§ 556 BGB","bgb/__556.html"],["§ 108 GewO","gewo/__108.html"],["§ 109 GewO","gewo/__109.html"]],
  familie: [["§ 18 PStG","pstg/__18.html"],["§ 19 PStG","pstg/__19.html"],["§ 20 PStG","pstg/__20.html"],["§ 59 PStG","pstg/__59.html"],["§ 62 PStG","pstg/__62.html"],["§ 24 SGB VIII","sgb_8/__24.html"],["§ 8 SGB VIII","sgb_8/__8.html"],["§ 17 SGB VIII","sgb_8/__17.html"],["§ 18 SGB VIII","sgb_8/__18.html"],["§ 59 SGB VIII","sgb_8/__59.html"],["§ 1712 BGB","bgb/__1712.html"],["§ 1713 BGB","bgb/__1713.html"]],
  auto: [["§ 29 FeV","fev_2010/__29.html"],["§ 28 FeV","fev_2010/__28.html"],["§ 31 FeV","fev_2010/__31.html"],["Anlage 11 FeV","fev_2010/anlage_11.html"],["§ 6 FZV","fzv_2023/__6.html"],["§ 15 FZV","fzv_2023/__15.html"],["§ 16 FZV","fzv_2023/__16.html"],["§ 13 KraftStG","kraftstg/__13.html"],["§ 14 GewO","gewo/__14.html"],["§ 146 GewO","gewo/__146.html"],["§ 4a AufenthG","aufenthg_2004/__4a.html"],["§ 138 AO","ao_1977/__138.html"],["§ 2 SGB IX","sgb_9_2018/__2.html"],["§ 152 SGB IX","sgb_9_2018/__152.html"],["§ 84 SGG","sgg/__84.html"],["§ 15 SGB XI","sgb_11/__15.html"],["§ 18c SGB XI","sgb_11/__18c.html"],["§ 33 SGB XI","sgb_11/__33.html"],["§ 7a SGB XI","sgb_11/__7a.html"]],
  gsg: [["§ 31 SGB II", "sgb_2/__31.html"], ["§ 31a SGB II", "sgb_2/__31a.html"], ["§ 31b SGB II", "sgb_2/__31b.html"], ["§ 32 SGB II", "sgb_2/__32.html"], ["§ 24 SGB X", "sgb_10/__24.html"], ["§ 44 SGB X", "sgb_10/__44.html"], ["§ 84 SGG", "sgg/__84.html"]],
  integ: [["§ 44 AufenthG","aufenthg_2004/__44.html"],["§ 5 IntV","intv/__5.html"],["§ 9 IntV","intv/__9.html"],["§ 4a IntV","intv/__4a.html"],["§ 10 IntV","intv/__10.html"],["§ 14 IntV","intv/__14.html"],["§ 17 IntV","intv/__17.html"],["§ 70 VwGO","vwgo/__70.html"]],
  wegzug: [["§ 17 BMG","bmg/__17.html"],["§ 24 BMG","bmg/__24.html"],["§ 54 BMG","bmg/__54.html"],["§ 51 AufenthG","aufenthg_2004/__51.html"],["§ 68 EStG","estg/__68.html"],["§ 60 SGB I","sgb_1/__60.html"],["§ 568 BGB","bgb/__568.html"],["§ 573c BGB","bgb/__573c.html"]],
  jcb: [["§ 37 SGB X","sgb_10/__37.html"],["§ 24 SGB X","sgb_10/__24.html"],["§ 50 SGB X","sgb_10/__50.html"],["§ 44 SGB X","sgb_10/__44.html"],["§ 37 SGB II","sgb_2/__37.html"],["§ 39 SGB II","sgb_2/__39.html"],["§ 41 SGB II","sgb_2/__41.html"],["§ 59 SGB II","sgb_2/__59.html"],["§ 7b SGB II","sgb_2/__7b.html"],["§ 32 SGB II","sgb_2/__32.html"],["§ 66 SGB I","sgb_1/__66.html"],["§ 84 SGG","sgg/__84.html"]],
  jobv: [["§ 38 SGB III","sgb_3/__38.html"],["§ 141 SGB III","sgb_3/__141.html"],["§ 137 SGB III","sgb_3/__137.html"],["§ 142 SGB III","sgb_3/__142.html"],["§ 147 SGB III","sgb_3/__147.html"],["§ 149 SGB III","sgb_3/__149.html"],["§ 159 SGB III","sgb_3/__159.html"],["§ 312 SGB III","sgb_3/__312.html"],["§ 623 BGB","bgb/__623.html"],["§ 4 KSchG","kschg/__4.html"],["§ 5 SGB V","sgb_5/__5.html"],["§ 188 SGB V","sgb_5/__188.html"],["§ 82 AufenthG","aufenthg_2004/__82.html"],["§ 2 FreizügG/EU","freiz_gg_eu_2004/__2.html"],["§ 37 SGB II","sgb_2/__37.html"],["§ 84 SGG","sgg/__84.html"]],
  kk: [["§ 5 SGB V","sgb_5/__5.html"],["§ 10 SGB V","sgb_5/__10.html"],["§ 175 SGB V","sgb_5/__175.html"],["§ 62 SGB V","sgb_5/__62.html"],["§ 1 SVBezGrV 2026","svbezgrv_2026/__1.html"],["§ 8 SGB IV","sgb_4/__8.html"],["§ 84 SGG","sgg/__84.html"]],
  abschiebung: [["§ 59 AufenthG","aufenthg_2004/__59.html"],["§ 60a AufenthG","aufenthg_2004/__60a.html"],["§ 23a AufenthG","aufenthg_2004/__23a.html"],["§ 11 AufenthG","aufenthg_2004/__11.html"],["§ 84 AufenthG","aufenthg_2004/__84.html"],["§ 74 AsylG","asylvfg_1992/__74.html"],["§ 1 BerHG","berathig/__1.html"]],
};
const HELP = [
  ["BAMF – Migrationsberatung in Ihrer Nähe finden","https://bamf-navi.bamf.de/"],
  ["UNHCR Deutschland – Wo finde ich Hilfe?","https://help.unhcr.org/germany/de/wo-finde-ich-hilfe/"],
  ["PRO ASYL – Beratung und Informationen","https://www.proasyl.de/"],
];

// Passende Briefvorlagen je Hilfeseite (interne Links auf /vorlage/<slug>.html; Titel aus der App in index.html, wie tools/vorlagen.js)
const REL_TPL = { aufenthalt: ["b1", "b3", "b2", "b4"], abschiebung: ["b3", "b4"], sozial: ["j1", "j6", "j7", "j3", "j2", "k6"],
  alltag: ["fa3", "fa4", "k6", "r1", "r5"], familie: ["k1", "r1", "bf1"], auto: ["fs1", "fs2", "fa3"], integ: ["bm1", "bm2", "bm3", "bm4"], gsg: ["j1", "j4", "j6", "j7", "j3"], wegzug: ["r4", "j2", "k3"], jcb: ["j1", "j2", "j3", "j6", "j7", "j4", "j5"], kk: ["k1", "k3", "k4", "k2", "k6", "k5"], jobv: ["a3", "a4", "a2", "a1", "j5"] };
const REL_H = { de: "Passende Briefvorlagen", tr: "İlgili mektup şablonları", bg: "Подходящи шаблони за писма", ar: "نماذج رسائل مناسبة",
  uk: "Відповідні шаблони листів", pl: "Pasujące wzory pism", en: "Matching letter templates", el: "Σχετικά πρότυπα επιστολών",
  fr: "Modèles de lettres adaptés", nl: "Passende briefsjablonen", ro: "Modele de scrisori potrivite", es: "Plantillas de cartas relacionadas", ku: "Şablonên nameyan ên têkildar" };
const TPL = (() => {
  const vm = require("vm"), idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const js = [...idx.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].filter(m => !m[1].includes('location.protocol=="http:"'))[2][1], ctx = {}; vm.createContext(ctx);
  vm.runInContext(js.slice(0, js.indexOf("const landOf")) + ";globalThis.__={L,OFF,TT};", ctx);
  const { L, OFF, TT } = ctx.__, sl = s => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return Object.fromEntries(L.map(l => { const t = l.tt ? TT[l.tt].t : l.t, o = OFF[l.a].n.split(" / ")[0]; return [l.id, { t, o, slug: sl(o + "-" + t.de) }]; }));
})();
const relTpl = (lang, key) => !REL_TPL[key] ? "" : `<h2>${esc(REL_H[lang] || REL_H.de)}</h2>
<ul class="help">${REL_TPL[key].map(id => TPL[id]).map(x => `<li><a href="${lang === "de" ? "" : "/" + lang}/vorlage/${x.slug}.html">${esc(x.o)}: ${esc(x.t[lang] || x.t.de)}</a></li>`).join("")}</ul>
`;
// Neue Brief-Seiten (18.12.2026, nur tr/uk/ar vorhanden): interne Links von den passenden Hilfeseiten. Titel = <h1> der Zielseite.
const REL_NEW = { jcb: ["jobcenter-anhoerung", "jobcenter-einladung-meldetermin", "mitwirkung-unterlagen", "erstattungsbescheid-rueckforderung"],
  gsg: ["jobcenter-anhoerung", "mitwirkung-unterlagen", "erstattungsbescheid-rueckforderung"], sozial: ["mitwirkung-unterlagen", "erstattungsbescheid-rueckforderung", "kindergeld-familienkasse-brief"],
  alltag: ["mahnung-inkasso", "mahnbescheid-gericht", "rundfunkbeitrag-befreiung"], familie: ["kindergeld-familienkasse-brief"], auto: ["bussgeldbescheid"], aufenthalt: ["fiktionsbescheinigung"] };
const REL_NEW_H = { tr: "Bu konudaki mektuplar: ne yapmalıyım?", uk: "Листи на цю тему: що робити?", ar: "رسائل حول هذا الموضوع: ماذا أفعل؟" };
const relNew = (lang, key) => {
  const items = (REL_NEW[key] || []).map(s => { const f = path.join(__dirname, "..", lang, s + ".html");
    if (!fs.existsSync(f)) return ""; const h = (fs.readFileSync(f, "utf8").match(/<h1>([^<]*)<\/h1>/) || [])[1];
    return h ? `<li><a href="/${lang}/${s}.html">${h}</a></li>` : ""; }).join("");
  return items && REL_NEW_H[lang] ? `<h2>${esc(REL_NEW_H[lang])}</h2>\n<ul class="help">${items}</ul>\n` : "";
};
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const url = (lang, key) => `${SITE}/${lang === "de" ? "" : lang + "/"}${PAGES[key]}.html`;
const rel = (from, lang, key) => (from === "de" ? "" : "../") + (lang === "de" ? "" : lang + "/") + PAGES[key] + ".html";
const root = from => from === "de" ? "./" : "../";

function letterHTML(k, filled) {
  const L = LETTERS[k];
  const full = `${head}\n\nBetreff: ${L.subj}\n\n${L.body}\n\n${foot}`;
  return esc(full).replace(/\{\{(\w+)\}\}/g, (m, f) =>
    filled ? `<span class="v">${esc(Object.assign({}, SAMPLE, L.sample || {})[f]).replace(/\n/g, "\n")}</span>` : `<mark>[${esc(LABELS[f])}]</mark>`);
}
function letterText(k, filled) {
  const L = LETTERS[k];
  return `${head}\n\nBetreff: ${L.subj}\n\n${L.body}\n\n${foot}`.replace(/\{\{(\w+)\}\}/g, (m, f) => filled ? Object.assign({}, SAMPLE, L.sample || {})[f] : `[${LABELS[f]}]`);
}

const CSS = `:root{--ink:#16233a;--muted:#5b6b82;--bg:#f6f8fb;--card:#fff;--line:#dde4ee;--brand:#1F4E8C;--brand2:#2c66b0;--warn:#fff4d6;--warnb:#f0c75e;--mark:#FBE27C;--ok:#1d7a4f}
@media (prefers-color-scheme:dark){:root{--ink:#e8eef7;--muted:#a3b1c6;--bg:#0f1622;--card:#172133;--line:#2a3850;--brand:#7fb0f0;--brand2:#9cc3f5;--warn:#3a2f12;--warnb:#8a6d1e;--mark:#6b5a12;--ok:#5fd19b}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Arabic",sans-serif}
a{color:var(--brand)}h1,h2,h3,p,li,summary{overflow-wrap:break-word;hyphens:auto}.wrap{max-width:860px;margin:0 auto;padding:0 16px}
header{background:var(--card);border-bottom:1px solid var(--line)}header .wrap{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 16px}
.logo{display:flex;gap:10px;align-items:center;font-weight:800;font-size:20px;color:var(--ink);text-decoration:none}.logo svg{width:34px;height:34px}
.langs{display:flex;flex-wrap:wrap;gap:6px}.langs a{font-size:14px;padding:4px 9px;border:1px solid var(--line);border-radius:99px;text-decoration:none;color:var(--ink)}.langs a[aria-current]{background:var(--brand);border-color:var(--brand);color:#fff}
nav.crumb{font-size:14px;color:var(--muted);margin:18px 0 0}h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:10px 0 14px}
h2{font-size:23px;margin:34px 0 12px}.intro{background:var(--warn);border:1px solid var(--warnb);border-radius:14px;padding:14px 16px;font-weight:600}
table{width:100%;table-layout:fixed;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}td{padding:10px 12px;overflow-wrap:anywhere;hyphens:auto;border-top:1px solid var(--line);vertical-align:top}tr:first-child td{border-top:0}td:first-child{font-weight:600;width:45%}td small{font-weight:400;color:var(--muted)}
ol.steps{list-style:none;padding:0;margin:0;counter-reset:s;display:grid;gap:10px}ol.steps li{counter-increment:s;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px 14px 58px;position:relative}
ol.steps li::before{content:counter(s);position:absolute;inset-inline-start:14px;top:14px;width:30px;height:30px;border-radius:50%;background:var(--brand);color:#fff;font-weight:700;display:grid;place-items:center;font-size:15px}
[dir=rtl] ol.steps li{padding:14px 58px 14px 16px}ol.steps h3{margin:0 0 4px;font-size:18px}ol.steps p{margin:0}
.note{color:var(--muted);font-size:15px}details{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:10px 0}summary{cursor:pointer;padding:14px 44px 14px 16px;position:relative;font-weight:700;list-style:none}summary::-webkit-details-marker{display:none}
summary::after{content:"＋";position:absolute;inset-inline-end:16px;top:14px;color:var(--brand)}[dir=rtl] summary{padding:14px 16px 14px 44px}details[open] summary::after{content:"－"}summary small{display:block;font-weight:400;color:var(--muted)}
.lt{padding:0 16px 16px}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}button{font:inherit;font-size:15px;padding:7px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}
button[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:#fff}button.act{background:var(--brand2);border-color:var(--brand2);color:#fff}
pre{white-space:pre-wrap;word-wrap:break-word;direction:ltr;text-align:left;font:15px/1.55 ui-monospace,Menlo,Consolas,monospace;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:14px;margin:0}
mark{background:var(--mark);color:inherit;border-radius:3px;padding:0 2px}.v{background:rgba(29,122,79,.14);border-radius:3px}
ul.help{padding:0;list-style:none;display:grid;gap:8px}ul.help a{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;text-decoration:none;font-weight:600}
.src{font-size:14px;color:var(--muted)}.src a{margin-inline-end:10px}footer{margin-top:40px;border-top:1px solid var(--line);padding:20px 0 40px;font-size:14px;color:var(--muted)}footer a{margin-inline-end:14px}
@media print{header,nav,.tabs,footer,.intro,ol.steps,table,h2,ul.help,.src,.note,.other{display:none!important}details{border:0}summary{display:none}details:not([open]){display:none}pre{border:0;background:none;font-size:12pt}}`;

// Kostenlose Lern-App (Milens eigenes Projekt), nur auf der Integrationskurs-Seite
const APP_URL = "https://almanca-a1.netlify.app";
const APP_T = {"de": ["Deutsch üben: kostenlose A1-Lern-App", "14 Themen, 420 Wörter, Verben und Sprechübungen – ohne Werbung, ohne Anmeldung. Erklärungen auf Türkisch, Bulgarisch oder Englisch."], "tr": ["Almanca çalış: ücretsiz A1 uygulaması", "14 ünite, 420 kelime, fiiller ve konuşma alıştırmaları – reklamsız, üyeliksiz. Türkçe, Bulgarca veya İngilizce kullanılabilir."], "bg": ["Упражнявай немски: безплатно приложение A1", "14 теми, 420 думи, глаголи и упражнения по говорене – без реклами и регистрация. Може на български, турски или английски."], "ar": ["تدرّب على الألمانية: تطبيق مجاني لمستوى A1", "14 موضوعًا و420 كلمة وأفعال وتمارين نطق – بدون إعلانات وبدون تسجيل. الشرح بالإنجليزية أو التركية أو البلغارية."], "uk": ["Вчи німецьку: безкоштовний застосунок A1", "14 тем, 420 слів, дієслова й вправи на мовлення – без реклами та реєстрації. Пояснення англійською, турецькою або болгарською."], "pl": ["Ćwicz niemiecki: darmowa aplikacja A1", "14 tematów, 420 słów, czasowniki i ćwiczenia mówienia – bez reklam i rejestracji. Objaśnienia po angielsku, turecku lub bułgarsku."], "en": ["Practise German: free A1 learning app", "14 units, 420 words, verbs and speaking practice – no ads, no sign-up. Use it in English, Turkish or Bulgarian."], "el": ["Εξάσκηση στα γερμανικά: δωρεάν εφαρμογή A1", "14 ενότητες, 420 λέξεις, ρήματα και ασκήσεις ομιλίας – χωρίς διαφημίσεις και εγγραφή. Επεξηγήσεις στα αγγλικά, τουρκικά ή βουλγαρικά."], "fr": ["Pratiquer l’allemand : appli A1 gratuite", "14 thèmes, 420 mots, verbes et exercices d’oral – sans publicité ni inscription. Explications en anglais, turc ou bulgare."], "nl": ["Duits oefenen: gratis A1-app", "14 thema’s, 420 woorden, werkwoorden en spreekoefeningen – zonder reclame en zonder account. Uitleg in het Engels, Turks of Bulgaars."], "ro": ["Exersează germana: aplicație A1 gratuită", "14 teme, 420 de cuvinte, verbe și exerciții de vorbire – fără reclame, fără înregistrare. Explicații în engleză, turcă sau bulgară."], "es": ["Practica alemán: app A1 gratuita", "14 temas, 420 palabras, verbos y práctica oral – sin anuncios ni registro. Explicaciones en inglés, turco o búlgaro."]};
const appBox = lang => { const [h, x] = APP_T[lang] || APP_T.de; return `<a class="appbox" href="${APP_URL}" target="_blank" rel="noopener" style="display:flex;gap:14px;align-items:center;margin:18px 0;padding:14px 16px;border-radius:14px;background:#2457d6;color:#fff;text-decoration:none"><span aria-hidden="true" style="font-size:32px;line-height:1">🥨</span><span><strong style="display:block;font-size:17px">${esc(h)} ↗</strong><small style="display:block;opacity:.9;font-size:14px;line-height:1.4;margin-top:2px">${esc(x)}</small></span></a>`; };
const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1F4E8C"/><rect x="16" y="12" width="32" height="40" rx="3" fill="#fff"/><rect x="22" y="20" width="20" height="3" fill="#1F4E8C"/><rect x="22" y="28" width="20" height="3" fill="#B7C4D8"/><rect x="22" y="35" width="14" height="3" fill="#B7C4D8"/><rect x="22" y="42" width="12" height="4" rx="1" fill="#FBE27C"/></svg>`;

function page(lang, key) {
  const t = C[lang], u = t.ui, p = t[key];
  const others = Object.keys(PAGES).filter(k => k !== key);
  const dir = lang === "ar" ? "rtl" : "ltr";
  const alts = LANGS.map(([l]) => `<link rel="alternate" hreflang="${l}" href="${url(l, key)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${url("de", key)}">`;
  const faq = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
    mainEntity: p.steps.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Amtsbriefe", item: SITE + "/" },
    { "@type": "ListItem", position: 2, name: p.h1, item: url(lang, key) }] };
  const letters = Object.entries(p.letters).map(([k, [name, why]]) => `
<details id="${k}">
<summary>${esc(name)}<small>${esc(why)}</small></summary>
<div class="lt">
<div class="tabs" role="group">
<button type="button" data-v="blank" aria-pressed="true">${esc(u.blank)}</button>
<button type="button" data-v="ex" aria-pressed="false">${esc(u.example)}</button>
<button type="button" class="act" data-copy>${esc(u.copy)}</button>
<button type="button" class="act" data-print>${esc(u.print)}</button>
</div>
<pre data-blank>${letterHTML(k, false)}</pre>
<pre data-ex hidden>${letterHTML(k, true)}</pre>
<textarea hidden data-tblank>${esc(letterText(k, false))}</textarea><textarea hidden data-tex>${esc(letterText(k, true))}</textarea>
</div>
</details>`).join("");

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<script>if(location.protocol=="http:"&&location.hostname.slice(-13)=="amtsbriefe.de")location.replace("https:"+location.href.slice(5))</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(SEO[lang] && SEO[lang][key] ? SEO[lang][key][0] : p.title + " | Amtsbriefe")}</title>
<meta name="description" content="${esc(SEO[lang] && SEO[lang][key] ? SEO[lang][key][1] : p.desc)}">
<link rel="canonical" href="${url(lang, key)}">
${alts}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(p.h1)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${url(lang, key)}"><meta property="og:site_name" content="Amtsbriefe">
<meta property="og:image" content="https://amtsbriefe.de/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="amtsbriefe.de – Briefe an deutsche Ämter, kostenlos, in 12 Sprachen erklärt"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1F4E8C">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(LOGO.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))}">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(faq)}</script>
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
<script data-goatcounter="https://amtsbriefede.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<header><div class="wrap"><a class="logo" href="${root(lang)}">${LOGO}Amtsbriefe</a>
<nav class="langs" aria-label="Sprache">${LANGS.map(([l, n]) => `<a href="${rel(lang, l, key)}" hreflang="${l}"${l === lang ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav></div></header>
<main class="wrap">
<nav class="crumb"><a href="${root(lang)}">Amtsbriefe</a> › ${esc(p.h1)}</nav>
<h1>${esc(p.h1)}</h1>
<p class="intro">${esc(p.intro)}</p>${key === "integ" ? "\n" + appBox(lang) : ""}
<h2>${esc(u.deadlines)}</h2>
<table>${p.deadlines.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</table>
<h2>${esc(STEP[lang])}</h2>
<ol class="steps">${p.steps.map(([h, x]) => `<li><h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join("")}</ol>
${p.contacts ? `<h2>${esc(p.contactsTitle)}</h2>
<table class="ct">${p.contacts.map(([n, w, c, h]) => `<tr><td><a href="${h}" rel="noopener" target="_blank">${esc(n)} ↗</a><br><small>${esc(w)}</small></td><td>${esc(c)}</td></tr>`).join("")}</table>` : ""}
${letters ? `<h2>${esc(u.letters)}</h2>
<p class="note">${esc(u.lettersNote)}</p>
${letters}` : ""}
${relNew(lang, key)}${relTpl(lang, key)}${key === "sozial" || key === "alltag" || key === "familie" || key === "auto" || key === "integ" || key === "gsg" || key === "wegzug" || key === "jcb" || key === "kk" || key === "jobv" ? "" : `<h2>${esc(u.help)}</h2>
<ul class="help">${HELP.map(([n, h]) => `<li><a href="${h}" rel="noopener" target="_blank">${esc(n)} ↗</a></li>`).join("")}</ul>`}
<p class="other"><strong>${esc(u.other)}:</strong> ${others.map(o => `<a href="${rel(lang, lang, o)}">${esc(t[o].h1)}</a>`).join(" · ")} · <a href="${root(lang)}">${esc(u.home)}</a></p>
<p class="src"><strong>${esc(u.sources)}:</strong> ${SOURCES[key].map(([n, h]) => `<a href="https://www.gesetze-im-internet.de/${h}" rel="noopener" target="_blank">${n}</a>`).join("")}<br>${esc(u.stand)}: ${STAND_BY[key] || STAND}</p>
<p class="note">${esc(u.disclaimer)}</p>
</main>
<footer><div class="wrap"><a href="${root(lang)}">Amtsbriefe</a>${NAVL(lang)}<a href="${lang === "de" ? "" : "/" + lang}/vorlagen.html">${VORL[lang] || VORL.de}</a><a href="${lang === "de" ? "" : "/" + lang}/ueber-uns.html">${ABOUT_NAV[lang]}</a><a href="${root(lang)}impressum.html">Impressum</a><a href="${root(lang)}datenschutz.html">Datenschutz</a></div></footer>
<script>
document.querySelectorAll("details .lt").forEach(function(b){
  var bl=b.querySelector("[data-blank]"),ex=b.querySelector("[data-ex]"),v="blank";
  b.querySelectorAll("[data-v]").forEach(function(btn){btn.onclick=function(){v=btn.dataset.v;bl.hidden=v!=="blank";ex.hidden=v==="blank";b.querySelectorAll("[data-v]").forEach(function(x){x.setAttribute("aria-pressed",x===btn)});};});
  var c=b.querySelector("[data-copy]"),orig=c.textContent;
  c.onclick=function(){var t=b.querySelector(v==="blank"?"[data-tblank]":"[data-tex]").value;
    var done=function(){c.textContent=${JSON.stringify(u.copied)};setTimeout(function(){c.textContent=orig},1800)};
    try{navigator.clipboard.writeText(t).then(done,function(){fallback(t);done()})}catch(e){fallback(t);done()}};
  b.querySelector("[data-print]").onclick=function(){var d=b.closest("details");document.querySelectorAll("details").forEach(function(x){if(x!==d)x.removeAttribute("open")});window.print()};
});
function fallback(t){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(e){}a.remove()}
if(location.hash){var d=document.querySelector(location.hash);if(d&&d.tagName==="DETAILS")d.open=true}
</script>
</body>
</html>
`;
}

const out = path.join(__dirname, "..");

const urls = [];
for (const [lang] of LANGS) for (const key of Object.keys(PAGES)) {
  if (key === "stelle") continue;
  const dir = lang === "de" ? out : path.join(out, lang);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, PAGES[key] + ".html"), page(lang, key));
  urls.push(url(lang, key));
}

console.log("built", urls.length, "pages");
require("./stelle.js")({ C, CSS, LOGO, LANGS, SITE, VORL, esc, rel, root, url, PAGES, out });
require("./about.js")({ CSS, LOGO, LANGS, SITE, VORL, esc, root, out });
require("./erste30.js")({ CSS, LOGO, LANGS, SITE, VORL, ABOUT_NAV, esc, root, out });
require("./rechte.js")({ CSS, LOGO, LANGS, SITE, VORL, ABOUT_NAV, esc, root, out });
require("./aend2027.js")({ CSS, LOGO, LANGS, SITE, VORL, ABOUT_NAV, esc, root, out });
require("./wastun.js")({ CSS, LOGO, LANGS, SITE, VORL, ABOUT_NAV, esc, root, out });
require("./idx.js").apply(out); // noindex/hreflang/Sitemap, siehe idx.js
