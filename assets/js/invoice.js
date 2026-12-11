/* Invoice engine + generator UI. Pure calculation logic is exposed as window.InvoiceCalc. */
(function (root) {
  'use strict';

  var SYMBOLS = { USD: '$', EUR: '\u20AC', GBP: '\u00A3', CNY: '\u00A5' };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }
  function toCents(v) { return Math.round(num(v) * 100); }
  // Exact cents math: 2 x 50 -> 10000 cents, 0.1 x 3 -> 30 cents (no float drift).
  function lineCents(qty, price) {
    var q = Math.round(num(qty) * 100);
    var p = toCents(price);
    return Math.round(q * p / 100);
  }
  function clamp(v, lo, hi) { return Math.min(Math.max(v, lo), hi); }

  function calc(invoice) {
    var inv = invoice || {};
    var items = Array.isArray(inv.items) ? inv.items : [];
    var lines = items.map(function (item) {
      var cents = lineCents(item && item.qty, item && item.price);
      return { desc: item && item.desc ? item.desc : '', qty: num(item && item.qty), price: num(item && item.price), cents: cents, amount: cents / 100 };
    });
    var subtotalCents = lines.reduce(function (sum, line) { return sum + line.cents; }, 0);
    // Tax is calculated on the pre-discount subtotal, then the fixed discount is subtracted.
    var taxCents = Math.round(subtotalCents * num(inv.taxRate) / 100);
    var discountCents = clamp(toCents(inv.discount), 0, subtotalCents);
    var totalCents = subtotalCents + taxCents - discountCents;
    return {
      lines: lines,
      subtotalCents: subtotalCents, taxCents: taxCents, discountCents: discountCents, totalCents: totalCents,
      subtotal: subtotalCents / 100, tax: taxCents / 100, discount: discountCents / 100, total: totalCents / 100,
      currency: inv.currency || 'USD'
    };
  }

  function formatMoney(cents, currency) {
    var c = Math.round(num(cents));
    var sign = c < 0 ? '-' : '';
    var abs = Math.abs(c);
    var parts = (abs / 100).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + (SYMBOLS[currency] || '$') + parts.join('.');
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function plusDays(iso, days) {
    var p = String(iso || todayISO()).split('-');
    var d = new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function formatDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return '—';
    var d = new Date(+p[0], (+p[1]) - 1, +p[2]);
    if (isNaN(d.getTime())) return '—';
    return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, key) { return acc == null ? undefined : acc[key]; }, obj);
  }
  function setPath(obj, path, value) {
    var keys = path.split('.');
    var target = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      if (!target[keys[i]] || typeof target[keys[i]] !== 'object') target[keys[i]] = {};
      target = target[keys[i]];
    }
    target[keys[keys.length - 1]] = value;
  }

  function storeGet(key, fallback) {
    try { return root.InvoiceStore ? root.InvoiceStore.get(key, fallback) : fallback; } catch (e) { return fallback; }
  }
  function storeSet(key, value) {
    try { if (root.InvoiceStore) root.InvoiceStore.set(key, value); } catch (e) {}
  }
  function nextId() {
    var counter = parseInt(storeGet('counter', '0'), 10) || 0;
    counter += 1;
    storeSet('counter', String(counter));
    return 'INV-' + ('0000' + counter).slice(-4);
  }

  function createInvoice(seeded) {
    var defaults = storeGet('defaults', {}) || {};
    var template = storeGet('template', 'classic') || 'classic';
    var inv = {
      id: nextId(),
      currency: defaults.currency || 'USD',
      from: Object.assign({ name: '', email: '', address: '', phone: '', taxId: '' }, defaults.from || {}),
      to: { name: '', email: '', address: '' },
      issuedAt: todayISO(),
      dueAt: plusDays(todayISO(), 14),
      items: [{ desc: '', qty: 1, price: 0 }],
      taxRate: 0,
      discount: 0,
      notes: defaults.notes || '',
      template: template,
      logoDataUrl: ''
    };
    if (seeded) {
      inv.from.name = inv.from.name || 'Your Company';
      inv.to.name = 'Client Name';
      inv.to.email = 'billing@example.org';
      inv.to.address = '24 Market Street\nSpringfield, IL 62704';
      inv.items = [{ desc: 'Professional services', qty: 2, price: 50 }];
      inv.taxRate = 10;
      inv.discount = 5;
      inv.notes = 'Payment due within 14 days. Thank you for your business.';
    }
    return inv;
  }

  function validate(invoice) {
    var inv = invoice || {};
    var errors = {};
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!String(getPath(inv, 'from.name') || '').trim()) errors['from.name'] = 'Your company name is required.';
    if (!String(getPath(inv, 'to.name') || '').trim()) errors['to.name'] = 'Client name is required.';
    if (!String(inv.id || '').trim()) errors.id = 'Invoice number is required.';
    var items = Array.isArray(inv.items) ? inv.items : [];
    if (!items.length || !items.some(function (it) { return String(it.desc || '').trim(); })) {
      errors.items = 'Add at least one item with a description.';
    }
    ['from.email', 'to.email'].forEach(function (path) {
      var v = String(getPath(inv, path) || '').trim();
      if (v && !emailRe.test(v)) errors[path] = 'Enter a valid email address.';
    });
    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  root.InvoiceCalc = {
    toCents: toCents, lineCents: lineCents, calc: calc, formatMoney: formatMoney,
    todayISO: todayISO, plusDays: plusDays, formatDate: formatDate,
    createInvoice: createInvoice, validate: validate, symbols: SYMBOLS
  };

  /* ===== Browser UI ===== */
  if (typeof document === 'undefined') return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg) { if (root.InvoiceToast) root.InvoiceToast(msg); }
  function byId(id) { return document.getElementById(id); }

  document.addEventListener('DOMContentLoaded', function () {
    var storedCurrent = storeGet('current', null);
    var existing = storedCurrent && storedCurrent.invoice && storedCurrent.invoice.items ? storedCurrent.invoice : null;
    var state = {
      invoice: existing || createInvoice(!existing),
      dirty: false,
      touched: false,
      printParent: null,
      printNext: null,
      moved: false
    };
    var form = byId('invoice-form');
    if (!form) return;
    var itemsBody = byId('items-body');
    var sheet = byId('invoice-sheet');
    var scaler = byId('sheet-scaler');
    var viewport = byId('sheet-viewport');
    var pdfBtn = byId('btn-pdf');
    var drawer = byId('draft-drawer');
    var AUTOSAVE_KEY = 'current';

    function saveCurrent() { storeSet(AUTOSAVE_KEY, { invoice: state.invoice }); }

    function setForm(inv) {
      form.querySelectorAll('[data-field]').forEach(function (el) {
        var v = getPath(inv, el.getAttribute('data-field'));
        el.value = v == null ? '' : v;
      });
      var sel = byId('template-select');
      if (sel) sel.value = inv.template || 'classic';
      renderItems();
      applyProUI();
      renderPreview();
    }

    function renderItems() {
      var html = '';
      state.invoice.items.forEach(function (item, i) {
        html += '<tr data-index="' + i + '">'
          + '<td><input type="text" data-item="desc" data-index="' + i + '" value="' + esc(item.desc) + '" placeholder="Item description" aria-label="Item ' + (i + 1) + ' description"></td>'
          + '<td><input type="number" min="0" step="0.01" inputmode="decimal" data-item="qty" data-index="' + i + '" value="' + esc(item.qty) + '" aria-label="Item ' + (i + 1) + ' quantity"></td>'
          + '<td><input type="number" min="0" step="0.01" inputmode="decimal" data-item="price" data-index="' + i + '" value="' + esc(item.price) + '" aria-label="Item ' + (i + 1) + ' unit price"></td>'
          + '<td class="amount-cell">' + formatMoney(lineCents(item.qty, item.price), state.invoice.currency) + '</td>'
          + '<td><button type="button" class="row-remove" data-remove-item="' + i + '" aria-label="Remove item ' + (i + 1) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v7M14 10v7"/></svg></button></td>'
          + '</tr>';
      });
      itemsBody.innerHTML = html;
    }

    function fill(id, value) { var el = byId(id); if (el) el.textContent = value == null ? '' : value; }
    function partyDetail(party, extra) {
      var lines = [];
      if (party.address) lines.push(party.address);
      if (extra && extra.length) lines = lines.concat(extra);
      return lines.join('\n');
    }

    function renderPreview() {
      var inv = state.invoice;
      var result = calc(inv);
      var cur = inv.currency;
      sheet.setAttribute('data-template', inv.template || 'classic');

      var logo = byId('pv-logo');
      if (logo) {
        if (inv.logoDataUrl) { logo.src = inv.logoDataUrl; logo.hidden = false; }
        else { logo.hidden = true; logo.removeAttribute('src'); }
      }
      fill('pv-company', inv.from.name);
      fill('pv-company-detail', partyDetail(inv.from, [
        inv.from.email ? 'Email: ' + inv.from.email : '',
        inv.from.phone ? 'Phone: ' + inv.from.phone : '',
        inv.from.taxId ? 'Tax ID: ' + inv.from.taxId : ''
      ].filter(Boolean)));
      fill('pv-to-name', inv.to.name || 'Client name');
      fill('pv-to-detail', partyDetail(inv.to, inv.to.email ? ['Email: ' + inv.to.email] : []));
      fill('pv-id', inv.id);
      fill('pv-issued', formatDate(inv.issuedAt));
      fill('pv-issued-date', formatDate(inv.issuedAt));
      fill('pv-due', formatDate(inv.dueAt));
      fill('pv-tax-label', 'Tax (' + num(inv.taxRate) + '%)');

      var tbody = byId('pv-items');
      if (tbody) {
        tbody.innerHTML = result.lines.map(function (line) {
          return '<tr><td><span class="desc-strong">' + esc(line.desc || 'Item description') + '</span></td>'
            + '<td class="num">' + esc(line.qty) + '</td>'
            + '<td class="num">' + formatMoney(toCents(line.price), cur) + '</td>'
            + '<td class="num">' + formatMoney(line.cents, cur) + '</td></tr>';
        }).join('');
      }
      fill('pv-subtotal', formatMoney(result.subtotalCents, cur));
      fill('pv-tax', formatMoney(result.taxCents, cur));
      fill('pv-discount', '\u2212' + formatMoney(result.discountCents, cur));
      fill('pv-total', formatMoney(result.totalCents, cur));
      fill('pv-notes', inv.notes || '');
      var notesWrap = byId('pv-notes-wrap');
      if (notesWrap) notesWrap.hidden = !String(inv.notes || '').trim();

      itemsBody.querySelectorAll('tr[data-index]').forEach(function (tr) {
        var cell = tr.querySelector('.amount-cell');
        var line = result.lines[parseInt(tr.getAttribute('data-index'), 10)];
        if (cell && line) cell.textContent = formatMoney(line.cents, cur);
      });
      fill('form-subtotal', formatMoney(result.subtotalCents, cur));
      fill('form-tax', formatMoney(result.taxCents, cur));
      fill('form-discount', '\u2212' + formatMoney(result.discountCents, cur));
      fill('form-total', formatMoney(result.totalCents, cur));
      applyProUI();
      fitSheet();
    }

    function applyProUI() {
      var pro = storeGet('pro-demo', 'inactive') === 'active';
      var wm = byId('pv-watermark');
      var stamp = byId('pv-pro-stamp');
      if (wm) wm.hidden = pro;
      if (stamp) stamp.hidden = !pro;
      var badge = byId('pro-badge');
      if (badge) badge.hidden = !pro;
      document.querySelectorAll('[data-pro-only]').forEach(function (el) {
        el.hidden = !pro;
        if ('disabled' in el) el.disabled = !pro;
      });
      document.querySelectorAll('[data-free-only]').forEach(function (el) { el.hidden = pro; });
      var preview = byId('logo-preview');
      if (preview) {
        preview.innerHTML = state.invoice.logoDataUrl
          ? '<img src="' + esc(state.invoice.logoDataUrl) + '" alt="Uploaded logo">'
          : 'No logo';
      }
    }

    function fitSheet() {
      if (!scaler || !viewport || !sheet || state.moved) return;
      var inner = Math.max(0, viewport.clientWidth - 24);
      var scale = Math.min(1, inner / 794);
      scaler.style.transform = 'scale(' + scale + ')';
      var height = Math.max(sheet.scrollHeight, 1123) * scale;
      viewport.style.height = Math.ceil(height + 24) + 'px';
    }

    function showValidation() {
      var result = validate(state.invoice);
      form.querySelectorAll('[data-field]').forEach(function (el) {
        var path = el.getAttribute('data-field');
        var wrap = el.closest('.field');
        var errEl = wrap ? wrap.querySelector('.error-text') : null;
        var show = state.touched && result.errors[path];
        if (wrap) wrap.classList.toggle('invalid', !!show);
        if (errEl) errEl.textContent = show ? result.errors[path] : '';
      });
      itemsBody.querySelectorAll('[data-item="desc"]').forEach(function (el) {
        var i = parseInt(el.getAttribute('data-index'), 10);
        var item = state.invoice.items[i];
        el.classList.toggle('invalid', !!(state.touched && item && !String(item.desc || '').trim()));
      });
      var itemErr = byId('items-error');
      if (itemErr) itemErr.textContent = state.touched && result.errors.items ? result.errors.items : '';
      if (pdfBtn) pdfBtn.disabled = !result.valid;
      return result;
    }

    function updateAll() {
      renderPreview();
      showValidation();
    }

    function touch() { state.touched = true; state.dirty = true; saveCurrent(); }

    form.addEventListener('input', function (e) {
      var path = e.target.getAttribute && e.target.getAttribute('data-field');
      if (!path) return;
      setPath(state.invoice, path, e.target.value);
      touch();
      updateAll();
    });
    form.addEventListener('change', function (e) {
      var path = e.target.getAttribute && e.target.getAttribute('data-field');
      if (path) {
        setPath(state.invoice, path, e.target.value);
        touch();
        updateAll();
      }
    });
    if (byId('template-select')) byId('template-select').addEventListener('change', function (e) {
      state.invoice.template = e.target.value;
      storeSet('template', state.invoice.template);
      touch();
      updateAll();
    });

    itemsBody.addEventListener('input', function (e) {
      var key = e.target.getAttribute && e.target.getAttribute('data-item');
      if (!key) return;
      var i = parseInt(e.target.getAttribute('data-index'), 10);
      var item = state.invoice.items[i];
      if (!item) return;
      item[key] = key === 'desc' ? e.target.value : num(e.target.value);
      if (key === 'desc') e.target.classList.remove('invalid');
      touch();
      updateAll();
    });
    itemsBody.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-remove-item]');
      if (!btn) return;
      if (state.invoice.items.length <= 1) { toast('Keep at least one item on the invoice.'); return; }
      state.invoice.items.splice(parseInt(btn.getAttribute('data-remove-item'), 10), 1);
      renderItems();
      touch();
      updateAll();
    });
    var addBtn = byId('btn-add-item');
    if (addBtn) addBtn.addEventListener('click', function () {
      state.invoice.items.push({ desc: '', qty: 1, price: 0 });
      renderItems();
      touch();
      updateAll();
      var inputs = itemsBody.querySelectorAll('[data-item="desc"]');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    /* Drafts */
    function getDrafts() {
      var list = storeGet('drafts', []);
      return Array.isArray(list) ? list : [];
    }
    function saveDraft(quiet) {
      var result = validate(state.invoice);
      if (!result.valid && !quiet) { state.touched = true; showValidation(); toast('Complete the required fields before saving.'); return; }
      var entry = {
        id: state.invoice.id,
        toName: state.invoice.to.name,
        total: formatMoney(result.totalCents, state.invoice.currency),
        updatedAt: new Date().toISOString(),
        invoice: JSON.parse(JSON.stringify(state.invoice))
      };
      var list = getDrafts().filter(function (d) { return d.id !== entry.id; });
      list.unshift(entry);
      while (list.length > 20) list.pop();
      storeSet('drafts', list);
      // Quota fallback: if the browser rejected the write, drop the oldest entries and retry once.
      var saved = storeGet('drafts', []);
      if (!Array.isArray(saved) || saved.length !== list.length) {
        storeSet('drafts', list.slice(0, Math.max(0, list.length - 5)));
      }
      state.dirty = false;
      saveCurrent();
      renderDraftList();
      if (!quiet) toast('Draft saved');
    }
    function renderDraftList() {
      var listEl = byId('draft-list');
      if (!listEl) return;
      var drafts = getDrafts();
      var count = byId('draft-count');
      if (count) count.textContent = String(drafts.length);
      if (!drafts.length) {
        listEl.innerHTML = '<div class="draft-empty">No drafts yet. Save your first invoice to keep it here.</div>';
        return;
      }
      listEl.innerHTML = drafts.map(function (d) {
        var when = new Date(d.updatedAt);
        var stamp = isNaN(when.getTime()) ? '' : when.toLocaleString('en-US');
        return '<div class="draft-row" data-draft-id="' + esc(d.id) + '">'
          + '<div class="draft-row-top"><strong>' + esc(d.id) + '</strong><span>' + esc(d.total) + '</span></div>'
          + '<div class="draft-row-meta">' + esc(d.toName || 'No client') + ' &middot; ' + esc(stamp) + '</div>'
          + '<div class="draft-row-actions"><button type="button" class="btn btn-ghost btn-sm" data-load-draft="' + esc(d.id) + '">Load</button>'
          + '<button type="button" class="btn btn-outline btn-sm" data-delete-draft="' + esc(d.id) + '">Delete</button></div></div>';
      }).join('');
    }
    function openDrawer() { renderDraftList(); if (drawer) drawer.classList.add('open'); }
    function closeDrawer() { if (drawer) drawer.classList.remove('open'); }
    function loadDraft(id) {
      if (state.dirty && !window.confirm('Discard unsaved changes and load this draft?')) return;
      var found = getDrafts().filter(function (d) { return d.id === id; })[0];
      if (!found || !found.invoice) return;
      state.invoice = JSON.parse(JSON.stringify(found.invoice));
      state.touched = false;
      state.dirty = false;
      saveCurrent();
      setForm(state.invoice);
      updateAll();
      closeDrawer();
      toast('Draft loaded');
    }

    var openBtn = byId('btn-drafts');
    if (openBtn) openBtn.addEventListener('click', openDrawer);
    var closeBtn = byId('btn-close-drafts');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (drawer) drawer.addEventListener('click', function (e) {
      var load = e.target.closest('[data-load-draft]');
      var del = e.target.closest('[data-delete-draft]');
      if (load) { loadDraft(load.getAttribute('data-load-draft')); return; }
      if (del) {
        var id = del.getAttribute('data-delete-draft');
        storeSet('drafts', getDrafts().filter(function (d) { return d.id !== id; }));
        renderDraftList();
        toast('Draft deleted');
      }
    });
    var clearBtn = byId('btn-clear-drafts');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      if (!window.confirm('Delete all saved drafts? This cannot be undone.')) return;
      storeSet('drafts', []);
      renderDraftList();
      toast('All drafts deleted');
    });

    function newInvoice() {
      if (state.dirty && !window.confirm('Discard unsaved changes and start a new invoice?')) return;
      state.invoice = createInvoice(false);
      state.touched = false;
      state.dirty = false;
      saveCurrent();
      setForm(state.invoice);
      updateAll();
      closeDrawer();
      toast('New invoice ' + state.invoice.id);
    }
    var newBtn = byId('btn-new');
    if (newBtn) newBtn.addEventListener('click', newInvoice);

    var saveBtn = byId('btn-save');
    if (saveBtn) saveBtn.addEventListener('click', function () { saveDraft(false); });

    /* PDF export */
    function moveSheetToPrint() {
      if (state.moved || !sheet) return;
      state.printParent = sheet.parentNode;
      state.printNext = sheet.nextSibling;
      var root = byId('print-root') || document.body;
      root.appendChild(sheet);
      state.moved = true;
    }
    function restoreSheet() {
      if (!state.moved || !sheet || !state.printParent) return;
      state.printParent.insertBefore(sheet, state.printNext);
      state.moved = false;
      fitSheet();
    }
    function exportPDF() {
      var result = showValidation();
      if (!result.valid) {
        state.touched = true;
        showValidation();
        toast('Fix the highlighted fields before exporting.');
        return;
      }
      saveDraft(true);
      closeDrawer();
      moveSheetToPrint();
      try { window.print(); } catch (e) { toast('Use your browser print dialog to save as PDF.'); }
      setTimeout(restoreSheet, 400);
    }
    if (pdfBtn) pdfBtn.addEventListener('click', exportPDF);
    window.addEventListener('beforeprint', moveSheetToPrint);
    window.addEventListener('afterprint', restoreSheet);

    /* Logo upload (Pro demo) */
    var logoInput = byId('logo-input');
    if (logoInput) logoInput.addEventListener('change', function () {
      var file = logoInput.files && logoInput.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { toast('Logo must be smaller than 1 MB.'); logoInput.value = ''; return; }
      var reader = new FileReader();
      reader.onload = function (e) {
        state.invoice.logoDataUrl = String(e.target.result || '');
        touch();
        applyProUI();
        toast('Logo added');
      };
      reader.readAsDataURL(file);
    });
    var clearLogo = byId('btn-clear-logo');
    if (clearLogo) clearLogo.addEventListener('click', function () {
      state.invoice.logoDataUrl = '';
      if (logoInput) logoInput.value = '';
      touch();
      applyProUI();
    });

    /* Mobile wizard and collapsible preview */
    document.querySelectorAll('[data-step-next]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = parseInt(btn.getAttribute('data-step-next'), 10);
        setStep(next);
      });
    });
    document.querySelectorAll('[data-step-prev]').forEach(function (btn) {
      btn.addEventListener('click', function () { setStep(parseInt(btn.getAttribute('data-step-prev'), 10)); });
    });
    function setStep(n) {
      document.querySelectorAll('.step-pane').forEach(function (pane) {
        pane.classList.toggle('active', parseInt(pane.getAttribute('data-step'), 10) === n);
      });
      var label = byId('step-indicator');
      if (label) label.textContent = 'Step ' + n + ' of 3';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    var togglePreview = byId('btn-toggle-preview');
    if (togglePreview) togglePreview.addEventListener('click', function () {
      var panel = byId('preview-panel');
      if (!panel) return;
      var collapsed = panel.classList.toggle('collapsed');
      togglePreview.textContent = collapsed ? 'Show invoice preview' : 'Hide invoice preview';
      if (!collapsed) fitSheet();
    });

    /* Shortcuts */
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === 'Escape') { closeDrawer(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveDraft(false); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); exportPDF(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && !typing) { e.preventDefault(); newInvoice(); return; }
      if (e.altKey && e.key.toLowerCase() === 'i') { e.preventDefault(); if (addBtn) addBtn.click(); }
    });
    window.addEventListener('beforeunload', function (e) {
      if (!state.dirty) return;
      e.preventDefault();
      e.returnValue = 'You have unsaved changes';
      return e.returnValue;
    });
    window.addEventListener('resize', fitSheet);
    if (window.ResizeObserver && viewport) { try { new ResizeObserver(fitSheet).observe(viewport); } catch (e) {} }

    root.InvoiceApp = {
      getInvoice: function () { return state.invoice; },
      refresh: function () { setForm(state.invoice); updateAll(); },
      calc: calc
    };

    setForm(state.invoice);
    showValidation();
    saveCurrent();
    renderDraftList();
  });
})(typeof window !== 'undefined' ? window : globalThis);
