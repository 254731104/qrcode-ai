(async () => {
  const log = [];
  const EC = window.ExportCore;
  if (!EC) return "NO ExportCore on page";
  const cap = [];
  EC.download = (b, n) => cap.push(n + " [" + b.type + "] " + b.size + "B");

  const type = async (id, value) => {
    const el = document.getElementById(id);
    if (!el) return log.push("MISSING #" + id);
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise(r => setTimeout(r, 250));
  };

  const clickAll = async (group) => {
    const btns = Array.from(document.querySelectorAll('[data-export-group="' + group + '"][data-export], [data-export-group="' + group + '"] [data-export]'));
    log.push(group + " format buttons = " + btns.length);
    for (const b of btns) {
      const before = cap.length;
      b.click();
      await new Promise(r => setTimeout(r, 200));
      if (cap.length === before) log.push("  NO DOWNLOAD: " + b.getAttribute("data-export"));
    }
  };

  // link tab also has an export row in some builds — skip it deliberately.
  await type("qrInput", "https://example.com/hello");
  await clickAll("qr");
  await type("barcodeInput", "12345678");
  await clickAll("barcode");

  log.push("captured = " + cap.length);
  cap.forEach(c => log.push("  " + c));
  return log.join("\n");
})()
