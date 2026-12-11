(function () {
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function apply(imageData, settings, shouldApply) {
    var d = imageData.data;
    var b = (settings.brightness - 1) * 255;
    var c = settings.contrast;
    var s = settings.saturation;
    for (var y = 0; y < imageData.height; y++) {
      for (var x = 0; x < imageData.width; x++) {
        if (shouldApply && !shouldApply(x, y)) continue;
        var i = (y * imageData.width + x) * 4;
        var r = d[i], g = d[i + 1], bl = d[i + 2];
        r = clamp((r + b - 128) * c + 128);
        g = clamp((g + b - 128) * c + 128);
        bl = clamp((bl + b - 128) * c + 128);
        var l = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
        d[i] = clamp(l + (r - l) * s);
        d[i + 1] = clamp(l + (g - l) * s);
        d[i + 2] = clamp(l + (bl - l) * s);
      }
    }
    return imageData;
  }
  function previewStyle(settings) {
    return 'brightness(' + settings.brightness + ') contrast(' + settings.contrast + ') saturate(' + settings.saturation + ')';
  }
  window.PhotoAdjust = { apply: apply, previewStyle: previewStyle };
})();
