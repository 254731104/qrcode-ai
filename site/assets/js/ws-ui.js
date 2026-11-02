/* ==========================================================================
   ws-ui.js — shared overlay, dialog and context-menu primitives.

   Extracted so the workspace modules (links.js, domains.js) do not each
   build their own modal host. One overlay exists per document; opening a
   dialog replaces its content.
   ========================================================================== */
(function (global) {
  "use strict";

  var overlay = null;
  var menu = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "ws-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.hidden = true;
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay && !overlay.hidden) close();
    });
    return overlay;
  }

  /**
   * Open (or replace) the shared dialog.
   * @param {string} title
   * @param {string} bodyHtml
   * @param {string} [footerHtml]
   * @param {boolean} [wide]
   */
  function open(title, bodyHtml, footerHtml, wide) {
    var ov = ensureOverlay();
    ov.innerHTML =
      '<div class="ws-dialog' + (wide ? " is-wide" : "") + '">' +
      '<div class="ws-dialog-head"><h3>' + esc(title) + "</h3>" +
      '<button class="ws-icon-btn" data-dialog-close aria-label="Close">✕</button></div>' +
      '<div class="ws-dialog-body">' + bodyHtml + "</div>" +
      (footerHtml ? '<div class="ws-dialog-foot">' + footerHtml + "</div>" : "") +
      "</div>";
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("is-open"); });
    var closeBtn = ov.querySelector("[data-dialog-close]");
    if (closeBtn) closeBtn.addEventListener("click", close);
    return ov;
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    overlay.innerHTML = "";
  }

  /**
   * Context menu anchored to an element.
   * @param {Element} anchor
   * @param {Array<{key:string,label:string,danger?:boolean}>} items
   * @param {function(string)} onPick
   */
  function menu(anchor, items, onPick) {
    if (!menu) {
      menu = document.createElement("div");
      menu.className = "ws-menu";
      menu.setAttribute("data-ws-menu", "");
      document.body.appendChild(menu);
    }
    menu.innerHTML = items.map(function (i) {
      return '<button class="ws-menu-item' + (i.danger ? " is-danger" : "") +
        '" data-menu-key="' + esc(i.key) + '">' + esc(i.label) + "</button>";
    }).join("");

    var r = anchor.getBoundingClientRect();
    menu.style.top = (r.bottom + 6) + "px";
    menu.style.left = Math.max(12, Math.min(r.left, window.innerWidth - 200)) + "px";
    menu.classList.add("is-open");

    function dismiss() {
      menu.classList.remove("is-open");
      document.removeEventListener("click", dismiss, true);
    }
    setTimeout(function () { document.addEventListener("click", dismiss, true); }, 0);

    Array.prototype.slice.call(menu.querySelectorAll("[data-menu-key]")).forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-menu-key");
        dismiss();
        onPick(key);
      });
    });
    return menu;
  }

  /** Copy text and report the result through the global toast. */
  function copy(text, okMessage) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (global.toast) global.toast(okMessage || "Copied", "success");
      });
    } else if (global.toast) {
      global.toast(text, "info");
    }
  }

  /** Trigger a client-side file download for the given content. */
  function download(filename, mime, content) {
    var a = document.createElement("a");
    a.download = filename;
    a.href = "data:" + mime + ";charset=utf-8," + encodeURIComponent(content);
    a.click();
  }

  global.WSDialog = { open: open, close: close, menu: menu, copy: copy, download: download, esc: esc };
})(window);
