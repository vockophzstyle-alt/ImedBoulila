/* Langues FR / EN : textes dans i18n/fr.json et i18n/en.json */
(function () {
  "use strict";

  var SUPPORTED = ["fr", "en"];
  var STORE_KEY = "iab-lang";
  var cache = {};

  function store(get, value) {
    try {
      if (get) return window.localStorage.getItem(STORE_KEY);
      window.localStorage.setItem(STORE_KEY, value);
    } catch (e) { /* stockage indisponible : on ignore */ }
    return null;
  }

  function initialLang() {
    var param = new URLSearchParams(window.location.search).get("lang");
    if (param && SUPPORTED.indexOf(param) > -1) return param;
    var saved = store(true);
    if (saved && SUPPORTED.indexOf(saved) > -1) return saved;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "fr";
    return nav.toLowerCase().indexOf("fr") === 0 ? "fr" : (nav.toLowerCase().indexOf("en") === 0 ? "en" : "fr");
  }

  function load(lang) {
    if (cache[lang]) return Promise.resolve(cache[lang]);
    return fetch("i18n/" + lang + ".json").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (dict) { cache[lang] = dict; return dict; });
  }

  function apply(lang, dict) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n")];
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-alt")];
      if (v != null) el.alt = v;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-aria")];
      if (v != null) el.setAttribute("aria-label", v);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-placeholder")];
      if (v != null) el.setAttribute("placeholder", v);
    });
    document.querySelectorAll("[data-i18n-content]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-content")];
      if (v != null) el.setAttribute("content", v);
    });
    document.querySelectorAll(".lang [data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    window.I18N.lang = lang;
    window.I18N.dict = dict;
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  function setLang(lang, save) {
    if (SUPPORTED.indexOf(lang) < 0) lang = "fr";
    return load(lang).then(function (dict) {
      apply(lang, dict);
      if (save) {
        store(false, lang);
        var url = new URL(window.location.href);
        if (url.searchParams.has("lang")) {
          url.searchParams.set("lang", lang);
          history.replaceState(null, "", url);
        }
      }
    }).catch(function () { /* le HTML garde le texte français par défaut */ });
  }

  window.I18N = {
    lang: "fr",
    dict: {},
    set: setLang,
    t: function (k) { return window.I18N.dict[k] || k; }
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest(".lang [data-lang]");
    if (b) setLang(b.getAttribute("data-lang"), true);
  });

  setLang(initialLang(), false);
})();
