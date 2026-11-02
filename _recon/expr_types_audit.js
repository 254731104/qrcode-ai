(async () => {
  const L = [];
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const open = () => {
    const more = document.querySelector("[data-qr-more]");
    if (!more) return false;
    more.click();
    return true;
  };

  const canvas = document.getElementById("qrCanvas");
  const note = document.getElementById("qrNote");
  const input = document.getElementById("qrInput");

  const paint = () => {
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let dark = 0, total = 0;
    for (let k = 0; k < d.length; k += 4) { total++; if (d[k + 3] > 10 && d[k] < 120) dark++; }
    return total ? dark / total : 0;
  };

  if (!open()) return "NO [data-qr-more] button";
  await sleep(120);
  let items = Array.from(document.querySelectorAll("#qrTypeSheet [data-qr-type]"));
  const ids = items.map(b => b.getAttribute("data-qr-type"));
  L.push("types in sheet = " + ids.length);

  let pass = 0;
  const bad = [];
  for (let i = 0; i < ids.length; i++) {
    if (!open()) { bad.push("cannot reopen sheet at " + i); break; }
    await sleep(30);
    items = Array.from(document.querySelectorAll("#qrTypeSheet [data-qr-type]"));
    const btn = items.filter(b => b.getAttribute("data-qr-type") === ids[i])[0];
    if (!btn) { bad.push("item vanished: " + ids[i]); continue; }
    btn.click();
    await sleep(30);

    // use the type's own documented example as the input
    let sample = (input.placeholder || "https://website.com").replace(/^@/, "");
    input.value = sample;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(70);

    const okNote = note.classList.contains("is-ok");
    const ratio = paint();
    if (okNote && ratio > 0.02 && ratio < 0.9) pass++;
    else bad.push(ids[i] + " | note=" + (okNote ? "ok" : JSON.stringify(note.textContent)) +
      " | ink=" + (ratio * 100).toFixed(1) + "% | sample=" + JSON.stringify(sample));
  }

  L.push("PASS " + pass + " / " + ids.length);
  if (bad.length) { L.push("FAILURES:"); bad.forEach(b => L.push("  " + b)); }
  L.push("SUMMARY " + (bad.length ? "HAS FAILURES" : "ALL GREEN"));
  return L.join("\n");
})()
