/* pricing.js - Pro 演示开关与按张计费演示（无真实支付） */
(function () {
  'use strict';
  var Store = window.RemoveBgStore;
  if (!Store || !window.RemoveBgToast) return;
  function $(id) { return document.getElementById(id); }

  function sync() {
    var active = Store.isPro();
    var badge = $('pro-state');
    if (badge) {
      badge.textContent = active ? 'Pro demo active' : 'Free plan · 3 images/day';
      badge.className = 'badge ' + (active ? 'badge-success' : 'badge-warn');
    }
    var btn = $('btn-activate-pro');
    if (btn) btn.textContent = active ? 'Deactivate Pro demo' : 'Activate Pro demo';
    var note = $('demo-note');
    if (note) note.hidden = !active;
  }

  document.addEventListener('DOMContentLoaded', function () {
    sync();
    var btn = $('btn-activate-pro');
    if (btn) btn.addEventListener('click', function () {
      var next = !Store.isPro();
      Store.setPro(next);
      sync();
      window.RemoveBgToast(next
        ? 'Pro demo activated — no real charge. Unlimited local processing unlocked.'
        : 'Pro demo deactivated — free limit of 3 images/day restored.');
    });
    allPayButtons();
  });

  function allPayButtons() {
    var buttons = document.querySelectorAll('[data-credits]');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        var n = b.getAttribute('data-credits');
        window.RemoveBgToast('Demo only: ' + n + ' credits selected at $0.20 each. No payment was made.');
      });
    });
  }
})();
