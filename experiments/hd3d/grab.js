// Dev tool for all-3D reels: open work/<slug>/index.html, then in the console
//   (await import('/experiments/hd3d/grab.js')).grab([0.5, 3.2, …], { cols: 6 })
// seeks the 3D canvases to each reel time and shows a contact sheet of what the bg3d canvases draw (no SVG titles).
export async function grab(times, { cols = 6, w = 216 } = {}) {
  await (window.__hf?.buildReady?.bg3d);   // all scenes built
  const h = Math.round(w * 16 / 9), rows = Math.ceil(times.length / cols);
  const out = document.createElement('canvas'); out.width = w * cols; out.height = h * rows; const g = out.getContext('2d');
  g.fillStyle = '#222'; g.fillRect(0, 0, out.width, out.height);
  for (let i = 0; i < times.length; i++) {
    const T = times[i]; window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: T } }));
    await new Promise((r) => requestAnimationFrame(() => r()));
    const v = (window.__views || []).filter((x) => x.active(T)).pop();   // the incoming scene during a crossfade
    if (v) g.drawImage(v.renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(T.toFixed(2), (i % cols) * w + 4, Math.floor(i / cols) * h + 14);
  }
  let img = document.getElementById('grab');
  if (!img) { img = document.createElement('img'); img.id = 'grab'; img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:999;background:#000'; img.onclick = () => img.remove(); document.body.appendChild(img); }
  img.src = out.toDataURL('image/jpeg', 0.85);
  return out.width + 'x' + out.height;
}
