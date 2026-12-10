/* 我的收藏：读取 saved/history，支持删除、导出、载入生成器 */
(function () {
  var savedGrid = document.getElementById('saved-grid');
  if (!savedGrid) return;
  var historyGrid = document.getElementById('history-grid');
  var savedCount = document.getElementById('saved-count');
  var historyCount = document.getElementById('history-count');

  function validColors(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); }).slice(0, 8);
  }

  function card(entry, kind, index) {
    var colors = validColors(entry && entry.colors);
    if (!colors.length) return null;
    var el = document.createElement('article');
    el.className = 'saved-card';
    var bar = document.createElement('div');
    bar.className = 'saved-colors';
    colors.forEach(function (hex) {
      var c = document.createElement('div');
      c.className = 'c';
      c.style.background = hex;
      c.title = hex;
      bar.appendChild(c);
    });
    var meta = document.createElement('div');
    meta.className = 'saved-meta';
    var label = document.createElement('span');
    label.textContent = (entry.name || 'Palette') + (colors.length === 5 ? '' : ' · ' + colors.length + ' colors');
    meta.appendChild(label);
    var actions = document.createElement('div');
    actions.className = 'toolbar-group';

    var load = document.createElement('button');
    load.className = 'btn btn-ghost btn-sm';
    load.textContent = 'Load';
    load.setAttribute('aria-label', 'Load palette into generator');
    load.addEventListener('click', function () {
      window.CoolStore.set('last-colors', colors.slice());
      window.CoolToast('Palette loaded — opening generator');
      setTimeout(function () { window.location.href = '/index.html'; }, 300);
    });
    actions.appendChild(load);

    var copy = document.createElement('button');
    copy.className = 'btn btn-ghost btn-sm';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', 'Copy all HEX codes');
    copy.addEventListener('click', function () { window.copyText(colors.join(' '), 'Palette copied'); });
    actions.appendChild(copy);

    if (kind === 'saved') {
      var del = document.createElement('button');
      del.className = 'btn btn-ghost btn-sm';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', 'Delete this palette');
      del.addEventListener('click', function () {
        var all = window.CoolStore.get('saved', []);
        all.splice(index, 1);
        window.CoolStore.set('saved', all);
        window.CoolToast('Palette removed');
        render();
      });
      actions.appendChild(del);
    }
    meta.appendChild(actions);
    el.appendChild(bar);
    el.appendChild(meta);
    return el;
  }

  function empty(target, title, text) {
    target.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15l5-5 4 4 3-3 6 6"/></svg><h3>' + title + '</h3><p>' + text + '</p><a href="/" class="btn btn-primary" style="margin-top:16px">Generate a palette</a></div>';
  }

  function render() {
    var saved = window.CoolStore.get('saved', []);
    var history = window.CoolStore.get('history', []);
    if (!Array.isArray(saved)) saved = [];
    if (!Array.isArray(history)) history = [];
    savedGrid.innerHTML = '';
    historyGrid.innerHTML = '';
    savedCount.textContent = String(saved.length);
    historyCount.textContent = String(history.length);

    var shownSaved = 0;
    saved.forEach(function (entry, i) {
      var el = card(entry, 'saved', i);
      if (el) { savedGrid.appendChild(el); shownSaved++; }
    });
    if (!shownSaved) empty(savedGrid, 'No saved palettes yet', 'Press Save on any generated palette and it will appear here.');

    var shownHistory = 0;
    history.slice(0, 12).forEach(function (entry) {
      var el = card(entry, 'history', 0);
      if (el) { historyGrid.appendChild(el); shownHistory++; }
    });
    if (!shownHistory) empty(historyGrid, 'No recent history', 'Palettes you generate will show up here automatically.');
  }

  document.getElementById('btn-export').addEventListener('click', function () {
    var saved = window.CoolStore.get('saved', []);
    if (!Array.isArray(saved) || !saved.length) { window.CoolToast('Nothing to export yet'); return; }
    var payload = { app: 'Palette Studio', version: 1, exportedAt: new Date().toISOString(), palettes: saved };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'palette-studio-saved.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    window.CoolToast('Export started');
  });

  document.getElementById('btn-clear').addEventListener('click', function () {
    if (!window.confirm('Remove all saved palettes from this browser?')) return;
    window.CoolStore.set('saved', []);
    window.CoolToast('All saved palettes cleared');
    render();
  });

  render();
})();
