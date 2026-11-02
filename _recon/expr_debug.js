(async () => {
  const L = [];
  const EC = window.ExportCore;
  const orig = EC.run;
  EC.run = function (c, f, o) {
    L.push("run(" + f + ") canvas=" + (c ? c.width + "x" + c.height : "null") +
      " eps=" + (o && o.eps ? o.eps.kind : "none") + " svg=" + (o && typeof o.svg));
    return orig.apply(this, arguments).then(r => { L.push("  -> resolved " + JSON.stringify(r && r.format)); return r; },
      e => { L.push("  -> rejected " + e.message); throw e; });
  };
  const cap = [];
  EC.download = (b, n) => cap.push(n);
  const btn = document.querySelector('[data-export-group="qr"] [data-export="png"]');
  btn.click();
  await new Promise(r => setTimeout(r, 500));
  L.push("captured=" + cap.length);
  const toasts = Array.from(document.querySelectorAll(".toast, #toastHost, [data-toast]")).map(t => t.textContent);
  L.push("toasts=" + JSON.stringify(toasts));
  return L.join("\n");
})()
