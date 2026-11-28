/**
 * Réponses du mariage → Google Sheet
 * ------------------------------------------------------------
 * À coller dans : Google Sheet > Extensions > Apps Script (voir GUIDE.md).
 *
 * 1. Lancez une fois la fonction `installer` (menu ▶ Exécuter) :
 *    elle crée les onglets « Réponses » et « Synthèse ».
 * 2. Déployez : Déployer > Nouveau déploiement > Application Web
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 * 3. Copiez l'URL obtenue dans docs/config.js (reponse.urlAppsScript).
 *
 * Après toute modification de ce code : Déployer > Gérer les déploiements >
 * ✏️ > Version : « Nouvelle version » (l'URL reste la même).
 */

// Adresse e-mail qui reçoit une alerte à chaque réponse ("" pour désactiver).
const EMAIL_ALERTE = "";

const ONGLET_REPONSES = "Réponses";
const ONGLET_SYNTHESE = "Synthèse";
const ENTETES = [
  "Horodatage",
  "Nom(s) sur l'invitation",
  "Présence",
  "Adultes",
  "Enfants",
  "Personnes présentes",
  "Régime / allergies",
  "Contact",
  "Message",
];

// Garde-fous contre les envois en masse (bien au-dessus d'un usage normal par les invités)
const MAX_PAR_MINUTE = 20;
const MAX_PAR_6H = 150; // le cache Google ne garde rien plus de 6 h
const TAILLE_MAX_OCTETS = 10000;

/* ---------- Réception d'une réponse ---------- */
function doPost(e) {
  const verrou = LockService.getScriptLock();
  try {
    verrou.waitLock(15000);
    const brut = (e && e.postData && e.postData.contents) || "{}";
    if (brut.length > TAILLE_MAX_OCTETS) return json_({ ok: false, error: "trop long" });
    if (!quota_()) return json_({ ok: false, error: "trop de réponses, réessayez plus tard" });
    const d = JSON.parse(brut);

    // Piège à robots : on fait semblant d'accepter, sans rien enregistrer.
    if (d.website) return json_({ ok: true });

    const noms = texte_(d.noms, 200);
    const presence = d.presence === "oui" ? "Oui" : d.presence === "non" ? "Non" : "";
    if (!noms || !presence) return json_({ ok: false, error: "champs manquants" });

    const oui = presence === "Oui";
    const ligne = [
      new Date(),
      noms,
      presence,
      oui ? entier_(d.adultes) : 0,
      oui ? entier_(d.enfants) : 0,
      oui ? texte_(d.invites, 1000) : "",
      oui ? texte_(d.regime, 500) : "",
      texte_(d.contact, 200),
      texte_(d.message, 1000),
    ];

    const feuille = onglet_(ONGLET_REPONSES);
    feuille.appendRow(ligne);

    if (EMAIL_ALERTE) {
      try {
        MailApp.sendEmail(
          EMAIL_ALERTE,
          "Mariage — réponse de " + noms + " : " + presence,
          ENTETES.map(function (h, i) { return h + " : " + ligne[i]; }).join("\n")
        );
      } catch (err) {
        console.error("Alerte e-mail non envoyée : " + err);
      }
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "erreur serveur" });
  } finally {
    try { verrou.releaseLock(); } catch (err) { /* ignore */ }
  }
}

// Permet de vérifier dans un navigateur que le déploiement répond.
function doGet() {
  return json_({ ok: true, message: "Service de réponses du mariage actif." });
}

/* ---------- Installation (à lancer une seule fois) ---------- */
function installer() {
  const ss = SpreadsheetApp.getActive();

  const rep = onglet_(ONGLET_REPONSES);
  rep.getRange(1, 1, 1, ENTETES.length).setValues([ENTETES]).setFontWeight("bold");
  rep.setFrozenRows(1);
  rep.getRange("A:A").setNumberFormat("dd/MM/yyyy HH:mm");
  rep.setColumnWidths(1, ENTETES.length, 160);
  rep.setColumnWidth(6, 260);
  rep.getRange("F:I").setWrap(true);

  let syn = ss.getSheetByName(ONGLET_SYNTHESE);
  if (!syn) syn = ss.insertSheet(ONGLET_SYNTHESE);
  syn.clear();
  const R = "'" + ONGLET_REPONSES + "'!";
  // Libellés (texte) puis formules (syntaxe anglaise, quelle que soit la langue du tableur)
  syn.getRange("A1").setValue("Synthèse des réponses");
  const indicateurs = [
    ["A3", "Réponses reçues", "B3", "=COUNTA(" + R + "B2:B)"],
    ["A4", "Réponses « Oui »", "B4", '=COUNTIF(' + R + 'C2:C,"Oui")'],
    ["A5", "Réponses « Non »", "B5", '=COUNTIF(' + R + 'C2:C,"Non")'],
    ["A6", "Adultes présents", "B6", '=SUMIF(' + R + 'C2:C,"Oui",' + R + 'D2:D)'],
    ["A7", "Enfants présents", "B7", '=SUMIF(' + R + 'C2:C,"Oui",' + R + 'E2:E)'],
    ["A8", "Total personnes présentes", "B8", "=B6+B7"],
  ];
  indicateurs.forEach(function (x) {
    syn.getRange(x[0]).setValue(x[1]);
    syn.getRange(x[2]).setFormula(x[3]);
  });
  syn.getRange("A10").setValue("Doublons possibles (même nom envoyé plusieurs fois)");
  syn.getRange("A11").setValue("→ Gardez la réponse la plus récente et supprimez l'ancienne ligne dans « Réponses » pour que les totaux restent justes.");
  syn.getRange("A12").setFormula(
    '=IFERROR(FILTER(UNIQUE(' + R + 'B2:B),UNIQUE(' + R + 'B2:B)<>"",COUNTIF(' + R + 'B2:B,UNIQUE(' + R + 'B2:B))>1),"Aucun")'
  );
  syn.getRange("A1").setFontWeight("bold").setFontSize(14);
  syn.getRange("A3:A8").setFontWeight("bold");
  syn.getRange("A10").setFontWeight("bold");
  syn.getRange("A11").setFontStyle("italic").setFontColor("#666666");

  // Régimes et allergies, pour le traiteur
  syn.getRange("D1").setValue("Régimes / allergies (réponses « Oui »)").setFontWeight("bold").setFontSize(14);
  syn.getRange("D3").setFormula(
    '=IFERROR(FILTER({' + R + 'B2:B,' + R + 'G2:G},' + R + 'G2:G<>"",' + R + 'C2:C="Oui"),"Aucun pour l\'instant")'
  );
  syn.setColumnWidth(1, 330);
  syn.setColumnWidth(4, 220);
  syn.setColumnWidth(5, 320);

  SpreadsheetApp.flush();
}

/* ---------- Outils ---------- */

// Compte les envois par minute et par tranche de 6 h ; renvoie false si un plafond est dépassé.
function quota_() {
  const cache = CacheService.getScriptCache();
  const maintenant = new Date();
  const cleMinute = "m" + Math.floor(maintenant.getTime() / 60000);
  const cle6h = "h" + Math.floor(maintenant.getTime() / 21600000);
  const parMinute = Number(cache.get(cleMinute) || 0);
  const par6h = Number(cache.get(cle6h) || 0);
  if (parMinute >= MAX_PAR_MINUTE || par6h >= MAX_PAR_6H) return false;
  cache.put(cleMinute, String(parMinute + 1), 120);
  cache.put(cle6h, String(par6h + 1), 21600);
  return true;
}
function onglet_(nom) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(nom) || ss.insertSheet(nom);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Nettoie un texte saisi : longueur maximale, et neutralise les formules (=, +, -, @).
function texte_(v, max) {
  let s = String(v == null ? "" : v).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function entier_(v) {
  const n = parseInt(v, 10);
  return isNaN(n) ? 0 : Math.max(0, Math.min(20, n));
}
