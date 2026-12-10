/* 调色板探索：分类筛选 + 复制单色 + 载入生成器 */
(function () {
  var grid = document.getElementById('palette-grid');
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.palette-card'));
  var chips = document.querySelectorAll('#palette-filters .filter-chip');
  var count = document.getElementById('palette-count');

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var filter = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.classList.toggle('active', c === chip); });
      var shown = 0;
      cards.forEach(function (card) {
        var match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.hidden = !match;
        if (match) shown++;
      });
      if (count) count.textContent = 'Showing ' + shown + ' ' + (shown === 1 ? 'palette' : 'palettes') + (filter === 'all' ? '' : ' in ' + chip.textContent);
    });
  });

  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.palette-card');
    if (!card) return;
    var colors = (card.getAttribute('data-colors') || '').split(',').filter(function (c) { return /^#[0-9a-f]{6}$/i.test(c); });
    if (!colors.length) return;
    var swatch = e.target.closest('.c');
    if (swatch) {
      var index = Array.prototype.indexOf.call(swatch.parentNode.children, swatch);
      if (colors[index]) { window.copyText(colors[index], 'Copied'); return; }
    }
    window.CoolStore.set('last-colors', colors.slice());
    window.CoolToast('Palette loaded — opening generator');
    setTimeout(function () { window.location.href = '/index.html'; }, 350);
  });
})();
