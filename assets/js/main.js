/* PARE BRISE EXPRESS — scripts du site */
(function () {
  "use strict";

  /* Coordonnées utilisées par les formulaires (à modifier si besoin) */
  var CONTACT_EMAIL = "parebriseexpress30@gmail.com";
  /* Destination des demandes, formulaire par formulaire (attribut data-form) :
     - email : adresse qui reçoit la demande ;
     - web3formsKey : clé Web3Forms (web3forms.com) créée AVEC CETTE MÊME adresse.
       Clé vide = envoi par FormSubmit (formsubmit.co) vers l'adresse. */
  var FORMS = {
    contact: { email: "seftzakari213@gmail.com", web3formsKey: "eae4677e-5767-429e-9d2c-a818691ec25e" },
    devis:   { email: "seftzakari213@gmail.com", web3formsKey: "eae4677e-5767-429e-9d2c-a818691ec25e" }
  };
  var WHATSAPP_NUMBER = "33759870845"; // format international sans "+" ni espaces

  /* ---------- Aperçu d'une palette : ajouter ?palette=nom à l'adresse ---------- */
  var preview = new URLSearchParams(window.location.search).get("palette");
  if (preview) document.documentElement.setAttribute("data-palette", preview);
  var ambiance = new URLSearchParams(window.location.search).get("ambiance");
  if (ambiance) document.documentElement.setAttribute("data-ambiance", ambiance);

  /* ---------- Vidéo d'en-tête : pause si l'utilisateur préfère réduire les animations ---------- */
  var heroVideo = document.querySelector(".hero-bg");
  if (heroVideo && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    heroVideo.removeAttribute("autoplay");
    heroVideo.pause();
  }

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  document.querySelectorAll(".dropdown > button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var dd = btn.parentElement;
      var open = dd.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll(".dropdown.open").forEach(function (dd) {
      if (!dd.contains(e.target) && window.innerWidth > 1180) dd.classList.remove("open");
    });
  });

  /* ---------- Apparition au défilement ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Année du pied de page ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Formulaires (devis / contact) ----------
     La demande est envoyée directement par e-mail (service FormSubmit).
     En cas d'échec, le visiteur peut l'envoyer depuis sa messagerie ou WhatsApp. */
  function collect(form) {
    var fields = [];
    var data = new FormData(form);
    var seen = {};
    form.querySelectorAll("[name]").forEach(function (field) {
      var name = field.name;
      if (seen[name] || name === "consentement" || name.charAt(0) === "_") return;
      seen[name] = true;
      var values = data.getAll(name).filter(function (v) { return String(v).trim() !== ""; });
      if (!values.length) return;
      fields.push({ name: name, label: field.getAttribute("data-label") || name, value: values.join(", ") });
    });
    return fields;
  }
  function asLines(fields) { return fields.map(function (f) { return f.label + " : " + f.value; }); }

  document.querySelectorAll("form[data-request]").forEach(function (form) {
    var subject = form.getAttribute("data-request");
    var dest = FORMS[form.getAttribute("data-form")] || { email: CONTACT_EMAIL, web3formsKey: "" };
    var endpoint = dest.web3formsKey ? "https://api.web3forms.com/submit" : "https://formsubmit.co/ajax/" + dest.email;
    var success = form.querySelector(".form-success");
    var submitBtn = form.querySelector('button[type="submit"]');

    // champ piège anti-robots, invisible pour les visiteurs
    var hp = document.createElement("input");
    hp.type = "text"; hp.name = "_honey"; hp.tabIndex = -1; hp.autocomplete = "off";
    hp.setAttribute("aria-hidden", "true"); hp.className = "hp-field";
    form.appendChild(hp);

    var pending = document.createElement("p");
    pending.className = "form-pending"; pending.setAttribute("role", "status");
    pending.textContent = "Envoi en cours, cela peut prendre quelques secondes…";
    if (submitBtn && submitBtn.parentNode) submitBtn.parentNode.parentNode.insertBefore(pending, submitBtn.parentNode.nextSibling);
    else form.appendChild(pending);

    var error = document.createElement("div");
    error.className = "form-error"; error.setAttribute("role", "alert");
    if (success) success.parentNode.insertBefore(error, success.nextSibling); else form.appendChild(error);

    function mailtoHref(fields) {
      return "mailto:" + dest.email + "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(asLines(fields).join("\n") + "\n\n— Envoyé depuis le site Pare Brise Express");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (hp.value) return;
      if (!form.reportValidity()) return;
      var fields = collect(form);
      var payload;
      if (dest.web3formsKey) {
        payload = { access_key: dest.web3formsKey, subject: subject, from_name: "Site PARE BRISE EXPRESS", botcheck: "" };
        fields.forEach(function (f) { payload[f.label] = f.value; if (f.name === "email") payload.replyto = f.value; });
      } else {
        payload = { _subject: subject, _template: "table", _captcha: "false" };
        fields.forEach(function (f) { payload[f.label] = f.value; if (f.name === "email") payload._replyto = f.value; });
      }

      var label = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Envoi en cours…"; }
      error.classList.remove("show");
      if (success) success.classList.remove("show");
      pending.classList.add("show");

      // délai maximum : au-delà, on propose les solutions de secours
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || (d.success !== true && d.success !== "true")) throw new Error("envoi refusé");
        // Suivi Google Ads / GTM : demande réellement reçue
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: "formulaire_envoye", formulaire: subject, type_formulaire: form.getAttribute("data-form") });
        // Événement standard Google pour l'objectif « Envoi de formulaire pour prospects » (Submit lead form)
        window.dataLayer.push({ event: "generate_lead", lead_source: form.getAttribute("data-form") });
        if (success) success.classList.add("show");
        form.reset();
      }).catch(function () {
        error.innerHTML = "L'envoi n'a pas abouti. Vous pouvez <a href=\"" + mailtoHref(fields) + "\">l'envoyer depuis votre messagerie</a> " +
          "ou <a href=\"https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(subject + "\n\n" + asLines(fields).join("\n")) + "\" target=\"_blank\" rel=\"noopener\">par WhatsApp</a>.";
        error.classList.add("show");
      }).then(function () {
        clearTimeout(timer);
        pending.classList.remove("show");
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      });
    });

    var wa = form.querySelector("[data-whatsapp]");
    if (wa) {
      wa.addEventListener("click", function () {
        if (!form.reportValidity()) return;
        var text = subject + "\n\n" + asLines(collect(form)).join("\n");
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: "formulaire_whatsapp", formulaire: subject });
        window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text), "_blank", "noopener");
      });
    }
  });
})();
