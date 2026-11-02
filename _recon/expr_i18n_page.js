(async () => {
  const L = [];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(700);
  const I = window.I18N;
  L.push("locale=" + (I ? I.locale() : "no I18N"));
  L.push("html lang=" + document.documentElement.getAttribute("lang") +
         " dir=" + document.documentElement.getAttribute("dir"));
  const sw = document.querySelectorAll(".lang-menu .lang-item").length;
  L.push("switcher options=" + sw);
  const alts = document.querySelectorAll('link[rel=alternate][hreflang]').length;
  L.push("hreflang links=" + alts);
  // sample a few translated nodes
  ["home.hero.title", "home.hero.sub", "nav.pricing", "home.faq.title"].forEach(k => {
    const el = document.querySelector('[data-i18n="' + k + '"]');
    L.push(k + " => " + (el ? JSON.stringify(el.textContent.slice(0, 48)) : "no node"));
  });
  const total = document.querySelectorAll("[data-i18n]").length;
  let translated = 0;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const want = I.t(el.getAttribute("data-i18n"));
    if (want && el.textContent.trim() && want !== el.getAttribute("data-i18n")) translated++;
  });
  L.push("nodes with data-i18n=" + total + " resolved=" + translated);
  return L.join("\n");
})()
