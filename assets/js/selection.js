(function () {
  function normalize(x0, y0, x1, y1, square) {
    var w = Math.abs(x1 - x0);
    var h = Math.abs(y1 - y0);
    if (square) {
      var side = Math.max(w, h);
      w = side;
      h = side;
    }
    return {
      type: 'rect',
      x: Math.round(Math.min(x0, x1)),
      y: Math.round(Math.min(y0, y1)),
      w: Math.max(1, Math.round(w)),
      h: Math.max(1, Math.round(h))
    };
  }
  function draw(ctx, sel, w, h) {
    if (!sel || !sel.w || !sel.h) return;
    ctx.save();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    if (sel.type === 'ellipse') {
      ctx.ellipse(sel.x + sel.w / 2, sel.y + sel.h / 2, sel.w / 2, sel.h / 2, 0, 0, Math.PI * 2);
    } else if (sel.type === 'wand') {
      ctx.rect(sel.x, sel.y, sel.w, sel.h);
    } else {
      ctx.rect(sel.x, sel.y, sel.w, sel.h);
    }
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = 4;
    ctx.stroke();
    ctx.restore();
  }
  function drawCrop(ctx, rect, w, h) {
    if (!rect) return;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.48)';
    ctx.fillRect(0, 0, w, h);
    ctx.clearRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    var s = 7;
    [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x, rect.y + rect.h], [rect.x + rect.w, rect.y + rect.h]].forEach(function (p) {
      ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    });
    ctx.restore();
  }
  function contains(sel, x, y) {
    if (!sel) return true;
    if (x < sel.x || y < sel.y || x >= sel.x + sel.w || y >= sel.y + sel.h) return false;
    if (sel.type === 'wand') {
      var mx = Math.floor(x - sel.x);
      var my = Math.floor(y - sel.y);
      return !!(sel.mask && sel.mask[my * sel.w + mx]);
    }
    if (sel.type === 'ellipse') {
      var nx = (x - sel.x - sel.w / 2) / (sel.w / 2);
      var ny = (y - sel.y - sel.h / 2) / (sel.h / 2);
      return nx * nx + ny * ny <= 1;
    }
    return true;
  }
  window.PhotoSelection = { normalize: normalize, draw: draw, drawCrop: drawCrop, contains: contains };
})();
