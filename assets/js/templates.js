/* Template picker + Pro demo toggle (templates.html, pricing.html) */
(function () {
  'use strict';
  function storeGet(key, fallback) {
    try { return window.InvoiceStore ? window.InvoiceStore.get(key, fallback) : fallback; } catch (e) { return fallback; }
  }
  function storeSet(key, value) {
    try { if (window.InvoiceStore) window.InvoiceStore.set(key, value); } catch (e) {}
  }
  function toast(msg) { if (window.InvoiceToast) window.InvoiceToast(msg); }

  document.addEventListener('DOMContentLoaded', function () {
    var active = storeGet('template', 'classic') || 'classic';
    document.querySelectorAll('.tpl-card').forEach(function (card) {
      var key = card.getAttribute('data-template');
      card.classList.toggle('selected', key === active);
    });
    document.querySelectorAll('[data-use-template]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-use-template');
        storeSet('template', key);
        var current = storeGet('current', null);
        if (current && current.invoice) {
          current.invoice.template = key;
          storeSet('current', current);
        }
        toast('Template selected');
        window.location.href = '/index.html';
      });
    });

    function isPro() { return storeGet('pro-demo', 'inactive') === 'active'; }
    function paintPro() {
      var pro = isPro();
      document.querySelectorAll('[data-pro-status]').forEach(function (el) {
        el.textContent = pro ? 'Pro demo active' : 'Pro demo inactive';
      });
      document.querySelectorAll('[data-pro-toggle]').forEach(function (btn) {
        btn.textContent = pro ? 'Deactivate Pro demo' : 'Activate Pro demo';
      });
      document.querySelectorAll('[data-pro-only]').forEach(function (el) {
        el.hidden = !pro;
        if ('disabled' in el) el.disabled = !pro;
      });
      document.querySelectorAll('[data-free-only]').forEach(function (el) { el.hidden = pro; });
    }
    document.querySelectorAll('[data-pro-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        storeSet('pro-demo', isPro() ? 'inactive' : 'active');
        paintPro();
        toast(isPro() ? 'Pro demo activated' : 'Pro demo deactivated');
      });
    });
    paintPro();
  });
})();
