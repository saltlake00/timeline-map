/* 지도 그리기. 배경 지도도 이 페이지에 함께 실린 경계 자료로 그려서, 보는 위치가 밖으로 나가지 않는다. */
"use strict";
{
  const FONT = 'Pretendard,system-ui,sans-serif';
  TL.colors = () => { const p = document.createElement("i"); document.body.append(p); const o = {}; for (const k of ["sea", "land", "been", "line", "coast", "ink", "soft", "route", "other", "panel", "on"]) { p.style.color = `var(--${k})`; o[k] = getComputedStyle(p).color; } p.remove(); return o; };
  const lodOf = s => { let l = 0; TL.TOL.forEach((t, i) => { if (t * s < .9) l = i + 1; }); return l; };
  const wrapPoly = (g, T, L, p, v) => { for (const r of p.rings) { let f = true; for (const i of r) { const a = L[i < 0 ? ~i : i], n = a.length; if (i >= 0) for (let k = f ? 0 : 2; k < n; k += 2) { const X = (a[k] - v.x) * v.s, Y = (a[k + 1] - v.y) * v.s; f ? (g.moveTo(X, Y), f = false) : g.lineTo(X, Y); } else for (let k = f ? n - 2 : n - 4; k >= 0; k -= 2) { const X = (a[k] - v.x) * v.s, Y = (a[k + 1] - v.y) * v.s; f ? (g.moveTo(X, Y), f = false) : g.lineTo(X, Y); } } g.closePath(); } };
  const vis = (b, v) => (b[2] - v.x) * v.s > 0 && (b[0] - v.x) * v.s < v.w && (b[3] - v.y) * v.s > 0 && (b[1] - v.y) * v.s < v.h && ((b[2] - b[0]) * v.s > .5 || (b[3] - b[1]) * v.s > .5);
  const fill = (g, T, shapes, v, c) => { const L = T.lod[lodOf(v.s)]; g.fillStyle = c; g.beginPath(); for (const s of shapes) for (const p of s.s) if (vis(p.b, v)) wrapPoly(g, T, L, p, v); g.fill("evenodd"); };
  const lines = (g, T, k, v, c, w) => { const L = T.lod[lodOf(v.s)]; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < L.length; i++) if (T.cls[i] === k && vis(T.bb[i], v)) { const a = L[i]; g.moveTo((a[0] - v.x) * v.s, (a[1] - v.y) * v.s); for (let j = 2; j < a.length; j += 2) g.lineTo((a[j] - v.x) * v.s, (a[j + 1] - v.y) * v.s); } g.stroke(); };
  TL.lands = (g, G, v, c) => { fill(g, G.W, G.land, v, c); fill(g, G.K, G.sido, v, c); };
  /* v = {x,y,s,w,h}: 왼쪽 위 메르카토르 좌표, 1당 픽셀, 크기 */
  TL.base = (g, G, v, C, been) => {
    g.fillStyle = C.sea; g.fillRect(0, 0, v.w, v.h); g.lineJoin = "round";
    fill(g, G.W, G.land, v, C.other); lines(g, G.W, 1, v, C.line, .8); lines(g, G.W, 0, v, C.coast, .9);
    const z = v.s / 1e5; // 1 ≈ 남한이 화면에 다 들어오는 정도의 1/2
    if (z < .02) return;
    fill(g, G.K, G.sido, v, C.land);
    if (been && been.size) fill(g, G.K, [...been.keys()].map(i => G.sgg[i]), v, C.been);
    if (z > 5) lines(g, G.K, 3, v, C.line, .5);
    if (z > .22) lines(g, G.K, 2, v, C.line, z > 2 ? 1 : .6);
    lines(g, G.K, 1, v, C.line, 1.5); lines(g, G.K, 0, v, C.coast, 1.1);
  };
  /* 이동 하나를 화면용 좌표로. 비행은 살짝 휜 선, 집 주변 가리기는 NaN 으로 끊는다 */
  TL.track = (m, c) => { // c: 그 무렵 집을 가리는 원
    if (m.g) return; let g;
    if (m.m === "air" && m.p.length === 4) { const x0 = TL.mx(m.p[0]), y0 = TL.my(m.p[1]), x1 = TL.mx(m.p[2]), y1 = TL.my(m.p[3]), n = 40, dx = x1 - x0, dy = y1 - y0; g = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const t = i / n, h = .5 * t * (1 - t) * Math.sign(dx || 1); g[2 * i] = x0 + dx * t + dy * h; g[2 * i + 1] = y0 + dy * t - dx * h; } }
    else { g = new Float64Array(m.p.length); for (let i = 0; i < g.length; i += 2) { g[i] = TL.mx(m.p[i]); g[i + 1] = TL.my(m.p[i + 1]); } }
    const b = [9, 9, -9, -9]; for (let i = 0; i < g.length; i += 2) { b[0] = Math.min(b[0], g[i]); b[1] = Math.min(b[1], g[i + 1]); b[2] = Math.max(b[2], g[i]); b[3] = Math.max(b[3], g[i + 1]); }
    m.g = g; m.bb = b; m.hc = c || null;
  };
  // 집 주변을 끊어 낸 길. 처음 쓸 때 한 번만 만든다
  TL.hid = m => {
    if (m.h) return m.h; const c = m.hc, g = m.g, b = m.bb; if (!c || b[2] < c.x - c.r || b[0] > c.x + c.r || b[3] < c.y - c.r || b[1] > c.y + c.r) return m.h = g;
    const h = [], R2 = c.r * c.r, inn = (x, y) => (x - c.x) ** 2 + (y - c.y) ** 2 < R2; let cut = false;
    for (let i = 0; i < g.length; i += 2) {
      if (i) { const x0 = g[i - 2], y0 = g[i - 1], dx = g[i] - x0, dy = g[i + 1] - y0, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((c.x - x0) * dx + (c.y - y0) * dy) / L)) : 0;
        if (inn(x0 + dx * u, y0 + dy * u)) { const q = Math.sqrt(R2 / (L || 1)), n = Math.max(2, Math.min(400, Math.ceil(6 / q))); for (let k = 1; k < n; k++) { const x = x0 + dx * k / n, y = y0 + dy * k / n; inn(x, y) ? (h.push(NaN, NaN), cut = true) : h.push(x, y); } if (!cut || n === 400) { h.push(NaN, NaN); cut = true; } } }
      if (inn(g[i], g[i + 1])) { h.push(NaN, NaN); cut = true; } else h.push(g[i], g[i + 1]);
    }
    return m.h = cut ? Float64Array.from(h) : g;
  };
  TL.cum = m => { if (m.c) return m.c; const g = m.g, c = new Float64Array(g.length / 2); for (let i = 1; i < c.length; i++) c[i] = c[i - 1] + Math.hypot(g[2 * i] - g[2 * i - 2], g[2 * i + 1] - g[2 * i - 1]); return m.c = c; };
  TL.at = (m, f) => { const c = TL.cum(m), t = c[c.length - 1] * f, g = m.g; let i = 1; while (i < c.length - 1 && c[i] < t) i++; const u = c[i] > c[i - 1] ? (t - c[i - 1]) / (c[i] - c[i - 1]) : 1; return [g[2 * i - 2] + (g[2 * i] - g[2 * i - 2]) * u, g[2 * i - 1] + (g[2 * i + 1] - g[2 * i - 1]) * u, i]; };
  /* 길들. f 가 있으면 마지막 길은 그만큼만 */
  TL.tracks = (g, L, v, o) => {
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = o.c;
    for (let i = 0; i < L.length; i++) {
      const m = L[i], b = m.bb;
      if ((b[2] - v.x) * v.s < -3 || (b[0] - v.x) * v.s > v.w + 3 || (b[3] - v.y) * v.s < -3 || (b[1] - v.y) * v.s > v.h + 3) continue;
      const part = o.f != null && i === L.length - 1, p = part || !o.hide ? m.g : TL.hid(m);
      let end = p.length, tip = null; if (part) { tip = TL.at(m, o.f); end = tip[2] * 2; }
      g.globalAlpha = m.m === "gap" ? o.a * .6 : o.a; g.lineWidth = m.m === "gap" || m.m === "air" ? o.w * .75 : o.w; g.setLineDash(o.solid ? [] : m.m === "gap" ? [2, 6] : m.m === "air" ? [7, 5] : []);
      g.beginPath(); let lx = 1e9, ly = 1e9, up = true;
      for (let k = 0; k < end; k += 2) { const x = p[k]; if (x !== x) { up = true; continue; } const X = (x - v.x) * v.s, Y = (p[k + 1] - v.y) * v.s; if (up) { g.moveTo(X, Y); up = false; } else if (Math.abs(X - lx) + Math.abs(Y - ly) > .9 || k >= end - 2) g.lineTo(X, Y); else continue; lx = X; ly = Y; }
      if (tip && !up) g.lineTo((tip[0] - v.x) * v.s, (tip[1] - v.y) * v.s);
      g.stroke();
    }
    g.setLineDash([]); g.globalAlpha = 1;
  };
  /* 지명. 겹치지 않는 것만 골라 돌려준다 */
  TL.pickLabels = (G, v, block, big, W, H) => {
    const out = [], box = block.slice(), z = v.s / 1e5, w0 = W || v.w, h0 = H || v.h;
    const put = (n, c, size, col) => { const X = (c[0] - v.x) * v.s, Y0 = (c[1] - v.y) * v.s, hw = n.length * size * (EN ? .29 : .5) + 3, hh = size * .7;
      next: for (const dy of [0, -size * 1.15, size * 1.15, -size * 2]) { const Y = Y0 + dy; if (X < hw || X > w0 - hw || Y < hh || Y > h0 - hh) continue; for (const b of box) if (X + hw > b[0] && X - hw < b[2] && Y + hh > b[1] && Y - hh < b[3]) continue next; box.push([X - hw, Y - hh, X + hw, Y + hh]); out.push({ n, c, size, col, dy }); return; } };
    const k = big || 1;
    if (z > .1 && z < 1.4) for (const s of G.sido) put(s.n, s.c, 16 * k, "ink");
    if (z >= 1 && z < 14) { const on = L => L.sort((a, b) => 0); for (const s of on(G.sgg.slice())) if (z > 2.2 || !/구$/.test(s.k)) put(s.n, s.c, 14 * k, "soft"); }
    if (z >= 14) { for (const e of G.emd) { const X = (e.c[0] - v.x) * v.s, Y = (e.c[1] - v.y) * v.s; if (X > 0 && X < w0 && Y > 0 && Y < h0) put(e.n, e.c, 13.5 * k, "soft"); } }
    if (z < .5) for (const l of G.land) if (l.s.some(p => (p.b[2] - p.b[0]) * v.s > 46)) put(l.n, l.c, 15 * k, "ink");
    if (z > .12) for (const c of G.city) { if (c.r > (z < .4 ? 2 : z < 1 ? 4 : z < 3 ? 7 : 12)) continue; put(c.n, c.c, 13.5 * k, "soft"); }
    return out;
  };
  TL.text = (g, t, x, y, size, col, halo, al, k) => { g.font = "600 " + size + "px " + FONT; g.textAlign = al || "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = halo; g.lineWidth = Math.max(3, size * (k || .2)); g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  TL.labels = (g, L, v, C) => { for (const l of L) TL.text(g, l.n, (l.c[0] - v.x) * v.s, (l.c[1] - v.y) * v.s + (l.dy || 0), l.size, C[l.col], C.land); };
}
