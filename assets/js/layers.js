(function () {
  var counter = 0;
  function nextId() { counter += 1; return 'layer-' + Date.now().toString(36) + '-' + counter; }
  function newCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function imageLayer(name, w, h) {
    return {
      id: nextId(), name: name || 'Layer', type: 'image',
      canvas: newCanvas(w, h), visible: true, opacity: 100,
      x: 0, y: 0, blend: 'normal', props: {}
    };
  }
  function textLayer(props, x, y) {
    var t = window.PhotoText.create(props);
    return {
      id: nextId(), name: 'Text', type: 'text', canvas: t.canvas,
      visible: true, opacity: 100, x: Math.round(x), y: Math.round(y),
      blend: 'normal', props: Object.assign({}, props)
    };
  }
  function composite(ctx, layers, w, h) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      if (!l.visible || l.opacity <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, l.opacity / 100));
      ctx.drawImage(l.canvas, Math.round(l.x), Math.round(l.y));
      ctx.restore();
    }
  }
  function hitText(layers, x, y) {
    for (var i = layers.length - 1; i >= 0; i--) {
      var l = layers[i];
      if (l.type !== 'text' || !l.visible) continue;
      if (x >= l.x && x <= l.x + l.canvas.width && y >= l.y && y <= l.y + l.canvas.height) return l;
    }
    return null;
  }
  window.PhotoLayers = {
    newCanvas: newCanvas,
    createImageLayer: imageLayer,
    createTextLayer: textLayer,
    composite: composite,
    hitText: hitText
  };
})();
