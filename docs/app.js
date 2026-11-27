(function () {
  "use strict";

  var C = window.MARIAGE || {};
  var R = C.reponse || {};
  var CLE_STOCKAGE = "mariage-reponse-envoyee";

  /* ---------- Petits utilitaires ---------- */
  function $(sel, racine) { return (racine || document).querySelector(sel); }
  function $$(sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texte") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (enfants || []).forEach(function (e) { if (e) n.appendChild(e); });
    return n;
  }
  function rempli(v) { return typeof v === "string" ? v.trim() !== "" : v != null; }

  /* ---------- Remplissage du contenu depuis config.js ---------- */
  var valeurs = {
    prenom1: C.prenom1,
    prenom2: C.prenom2,
    dateEnLettres: (C.dateEnLettres || []).join("\n"),
    dateCourte: C.dateCourte,
    ville: C.ville,
    dateLimiteTexte: R.dateLimiteTexte,
    listeTexte: C.listeMariage && C.listeMariage.texte,
  };
  $$("[data-bind]").forEach(function (n) {
    var v = valeurs[n.getAttribute("data-bind")];
    if (rempli(v)) n.textContent = v;
  });
  if (rempli(C.prenom1) && rempli(C.prenom2)) {
    document.title = C.prenom1 + " & " + C.prenom2 + " — " + (C.dateCourte || "");
  }

  // Liste de mariage : bouton seulement s'il y a un lien
  var lienListe = $("[data-bind-href='listeLien']");
  if (lienListe) {
    if (C.listeMariage && rempli(C.listeMariage.lien)) {
      lienListe.href = C.listeMariage.lien;
      lienListe.textContent = C.listeMariage.libelleLien || "Voir la liste";
    } else {
      lienListe.parentNode.hidden = true;
    }
  }

  // Masquer les sections vides
  function sectionVide(cle) {
    var v = C[cle];
    return v == null || (Array.isArray(v) && v.length === 0);
  }
  $$("[data-section]").forEach(function (n) {
    if (sectionVide(n.getAttribute("data-section"))) n.hidden = true;
  });

  var rendus = {
    programme: function (p) {
      return el("li", {}, [
        el("span", { "class": "heure", texte: p.heure || "" }),
        el("div", {}, [
          el("span", { "class": "titre", texte: p.titre || "" }),
          rempli(p.detail) ? el("span", { "class": "detail", texte: p.detail }) : null,
          rempli(p.note) ? el("span", { "class": "note", texte: p.note }) : null,
        ]),
      ]);
    },
    lieux: function (l) {
      var q = encodeURIComponent(((l.nom || "") + " " + (l.adresse || "")).trim());
      return el("article", { "class": "carte" }, [
        el("h3", { texte: l.nom || "" }),
        el("address", { texte: l.adresse || "" }),
        rempli(l.note) ? el("p", { "class": "note", texte: l.note }) : null,
        el("p", { "class": "itineraires" }, [
          el("a", { href: "https://www.google.com/maps/search/?api=1&query=" + q, target: "_blank", rel: "noopener", texte: "Google Maps" }),
          el("a", { href: "https://waze.com/ul?q=" + q + "&navigate=yes", target: "_blank", rel: "noopener", texte: "Waze" }),
        ]),
      ]);
    },
    hebergements: function (h) {
      var nom = rempli(h.lien)
        ? el("a", { "class": "nom", href: h.lien, target: "_blank", rel: "noopener", texte: h.nom || "" })
        : el("span", { "class": "nom", texte: h.nom || "" });
      return el("li", {}, [nom, rempli(h.detail) ? el("span", { "class": "detail", texte: h.detail }) : null]);
    },
    contacts: function (c) {
      var enfants = [el("span", { "class": "nom", texte: c.nom || "" })];
      if (rempli(c.telephone)) {
        enfants.push(document.createTextNode(" · "));
        enfants.push(el("a", { href: "tel:" + c.telephone.replace(/[^\d+]/g, ""), texte: c.telephone }));
      }
      if (rempli(c.email)) {
        enfants.push(document.createTextNode(" · "));
        enfants.push(el("a", { href: "mailto:" + c.email, texte: c.email }));
      }
      return el("li", {}, enfants);
    },
  };
  $$("[data-list]").forEach(function (conteneur) {
    var cle = conteneur.getAttribute("data-list");
    (C[cle] || []).forEach(function (item) { conteneur.appendChild(rendus[cle](item)); });
  });

  /* ---------- Formulaire de réponse ---------- */
  var form = $("#formulaire");
  var siOui = $("#si-oui");
  var erreur = $("#erreur");
  var bouton = $("#envoyer");
  var merci = $("#merci");
  var clos = $("#clos");
  var dejaRepondu = $("#deja-repondu");

  // Formulaire clos après la date limite (aperçu possible avec ?apercu=clos)
  var apercuClos = /[?&]apercu=clos\b/.test(location.search);
  var limite = R.dateLimite ? new Date(R.dateLimite) : null;
  if (apercuClos || (limite && !isNaN(limite) && new Date() > limite)) {
    form.hidden = true;
    clos.hidden = false;
    return;
  }

  // Déjà répondu depuis cet appareil ?
  try {
    if (localStorage.getItem(CLE_STOCKAGE)) dejaRepondu.hidden = false;
  } catch (e) { /* stockage indisponible : on ignore */ }
  $("#nouvelle-reponse").addEventListener("click", function () {
    dejaRepondu.hidden = true;
    $("#noms").focus();
  });

  function presence() {
    var c = $("input[name='presence']:checked");
    return c ? c.value : "";
  }
  $$("input[name='presence']").forEach(function (r) {
    r.addEventListener("change", function () {
      siOui.hidden = presence() !== "oui";
      $(".choix").classList.remove("invalide-groupe");
    });
  });
  $$("input, textarea").forEach(function (n) {
    n.addEventListener("input", function () { n.classList.remove("invalide"); });
  });

  function entier(id) {
    var v = parseInt($(id).value, 10);
    return isNaN(v) ? 0 : Math.max(0, Math.min(20, v));
  }

  function valider() {
    var problemes = [];
    var noms = $("#noms");
    if (!noms.value.trim()) { noms.classList.add("invalide"); problemes.push(noms); }
    if (!presence()) { $(".choix").classList.add("invalide-groupe"); problemes.push($("input[name='presence']")); }
    if (presence() === "oui") {
      if (entier("#adultes") + entier("#enfants") < 1) {
        $("#adultes").classList.add("invalide"); problemes.push($("#adultes"));
      }
      if (!$("#invites").value.trim()) { $("#invites").classList.add("invalide"); problemes.push($("#invites")); }
    }
    return problemes;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    erreur.textContent = "";
    var problemes = valider();
    if (problemes.length) {
      erreur.textContent = "Merci de compléter les champs indiqués.";
      problemes[0].focus();
      return;
    }

    var oui = presence() === "oui";
    var donnees = {
      noms: $("#noms").value.trim(),
      presence: presence(),
      adultes: oui ? entier("#adultes") : 0,
      enfants: oui ? entier("#enfants") : 0,
      invites: oui ? $("#invites").value.trim() : "",
      regime: oui ? $("#regime").value.trim() : "",
      contact: $("#contact").value.trim(),
      message: $("#message").value.trim(),
      website: $("#website").value, // piège à robots
    };

    bouton.disabled = true;
    bouton.textContent = "Envoi en cours…";

    envoyer(donnees).then(function (demo) {
      try { localStorage.setItem(CLE_STOCKAGE, new Date().toISOString()); } catch (e) { /* ignore */ }
      form.hidden = true;
      dejaRepondu.hidden = true;
      $("#merci-texte").textContent = oui
        ? "Nous sommes ravis de vous compter parmi nous le " + (C.dateCourte || "") + "."
        : "Vous nous manquerez, merci de nous avoir prévenus.";
      $("#note-demo").hidden = !demo;
      merci.hidden = false;
      merci.focus();
      merci.scrollIntoView({ block: "center" });
    }).catch(function () {
      erreur.textContent = "Oups, l'envoi n'a pas fonctionné. Vérifiez votre connexion et réessayez, ou contactez-nous directement.";
      bouton.disabled = false;
      bouton.textContent = "Envoyer ma réponse";
    });
  });

  // Renvoie une promesse résolue avec `true` en mode démonstration, `false` sinon.
  function envoyer(donnees) {
    if (!rempli(R.urlAppsScript)) {
      console.warn("[mariage] urlAppsScript vide dans config.js : mode démonstration, rien n'est enregistré.", donnees);
      return new Promise(function (ok) { setTimeout(function () { ok(true); }, 600); });
    }
    return fetch(R.urlAppsScript, {
      method: "POST",
      // text/plain évite la requête préalable CORS, non gérée par Apps Script
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(donnees),
      redirect: "follow",
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "réponse invalide");
        return false;
      });
  }
})();
