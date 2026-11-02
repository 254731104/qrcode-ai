/* ==========================================================================
   brand-fill.js — replaces the brand placeholder in page text at runtime.

   Pages are built with the literal token __NAME__ wherever the brand name
   appears in visible copy (nav, footer, headings, FAQ questions). Keeping it
   as a token rather than the resolved value means the brand can be changed in
   site.config.json and picked up without rebuilding every page.

   The document title and the meta/JSON-LD tags are handled here too, because
   those must be correct for crawlers that never execute JavaScript — those
   are resolved at build time by build_site_config.py.

   Loaded by: every page, immediately after site-config.js.
   ========================================================================== */
(function () {
  "use strict";

  var TOKEN = "__NAME__";
  var cfg = window.SITE_CONFIG || {};
  var brand = cfg.brandName || "";

  function fillText() {
    if (!brand || brand.indexOf("__") === 0) return;

    // Walk text nodes only. Touching element.textContent would destroy the
    // markup inside elements such as <title> holders and buttons.
    var walker = document.createTreeWalker(
      document.body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.nodeValue && node.nodeValue.indexOf(TOKEN) >= 0) {
        node.nodeValue = node.nodeValue.split(TOKEN).join(brand);
      }
    }

    // Attributes that carry the brand in user-visible ways.
    var attrTargets = document.querySelectorAll("[aria-label]");
    for (var j = 0; j < attrTargets.length; j++) {
      var el = attrTargets[j];
      var label = el.getAttribute("aria-label");
      if (label && label.indexOf(TOKEN) >= 0) {
        el.setAttribute("aria-label", label.split(TOKEN).join(brand));
      }
    }
  }

  function fillTitle() {
    if (!brand || brand.indexOf("__") === 0) return;
    if (document.title && document.title.indexOf(TOKEN) >= 0) {
      document.title = document.title.split(TOKEN).join(brand);
    }
  }

  function run() {
    fillText();
    fillTitle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }

  // Expose for anything that re-renders content later.
  window.BrandFill = { run: run, token: TOKEN };
})();
