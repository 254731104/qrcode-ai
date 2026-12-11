(function () {
  function create(props) {
    var text = props.text || 'Your text';
    var font = props.font || 'system-ui, sans-serif';
    var size = Math.max(8, Math.min(200, Number(props.size) || 36));
    var color = props.color || '#ffffff';
    var weight = props.bold ? '700' : '400';
    var style = props.italic ? 'italic' : 'normal';
    var lines = String(text).split('\n');
    var measure = document.createElement('canvas').getContext('2d');
    measure.font = style + ' ' + weight + ' ' + size + 'px ' + font;
    var lineHeight = Math.ceil(size * 1.25);
    var maxWidth = 1;
    lines.forEach(function (line) { maxWidth = Math.max(maxWidth, measure.measureText(line).width); });
    var canvas = document.createElement('canvas');
    canvas.width = Math.ceil(maxWidth) + 8;
    canvas.height = lineHeight * lines.length + 8;
    var ctx = canvas.getContext('2d');
    ctx.font = style + ' ' + weight + ' ' + size + 'px ' + font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    lines.forEach(function (line, i) { ctx.fillText(line, 4, 4 + i * lineHeight); });
    return { canvas: canvas, width: canvas.width, height: canvas.height };
  }
  window.PhotoText = { create: create };
})();
