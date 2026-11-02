(async () => {
  const el = document.getElementById("results");
  for (let i = 0; i < 200; i++) {
    const t = el ? el.textContent : "";
    if (t.indexOf("SUMMARY") >= 0 || t.indexOf("HARNESS ERROR") >= 0 || t.indexOf("ALL GREEN") >= 0) return t;
    await new Promise(r => setTimeout(r, 100));
  }
  return "TIMEOUT :: " + (el ? el.textContent : "no #results");
})()
