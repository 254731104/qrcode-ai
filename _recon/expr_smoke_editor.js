(async () => {
  const log = [];
  const EC = window.ExportCore;
  if (!EC) return "NO ExportCore";
  const cap = [];
  EC.download = (b, n) => cap.push(n + " [" + b.type + "] " + b.size + "B");
  EC.print = () => cap.push("(print dialog)");

  // give every visible field a plausible value
  const fields = Array.from(document.querySelectorAll("[data-field]"));
  fields.forEach(f => {
    const k = f.getAttribute("data-field");
    f.value = /url|link|site|web/i.test(k) ? "https://example.com/promo"
      : /mail/i.test(k) ? "hi@example.com"
      : "sample-" + k;
    f.dispatchEvent(new Event("input", { bubbles: true }));
    f.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 300));

  const btns = Array.from(document.querySelectorAll("[data-download]"));
  log.push("download buttons = " + btns.length + " :: " + btns.map(b => b.getAttribute("data-download")).join(","));
  for (const b of btns) {
    b.click();
    await new Promise(r => setTimeout(r, 350));
  }
  await new Promise(r => setTimeout(r, 600));
  log.push("captured = " + cap.length);
  cap.forEach(c => log.push("  " + c));
  return log.join("\n");
})()
