/* 정산 이미지. 큰 숫자 하나와 길의 선만으로 정리한다. 스토리 1080×1920, 피드 1080×1350.
   모양: title 칭호 카드 · line 선만 · map 흑백 지도 · photo 사진 위(사진이 없으면 투명) */
"use strict";
{
  const F = "Pretendard,system-ui,sans-serif";
  // bg 바탕, fg 글자, ln 길, land 육지, sea 바다
  TL.INKS = {
    paper: { n: tr("흰색", "White"), bg: "#ffffff", fg: "#16181b", ln: "#1a5cf0", land: "#ffffff", sea: "#dde3e8", fill: "#e9ecef", edge: "#a4aeb7" },
    ink: { n: tr("검정", "Black"), bg: "#121315", fg: "#ffffff", ln: "#ffffff", land: "#36393d", sea: "#17181a", fill: "#26282b" },
    blue: { n: tr("파랑", "Blue"), bg: "#1a5cf0", fg: "#ffffff", ln: "#ffffff", land: "#4d80f5", sea: "#144cd0", fill: "#316df2" },
    yellow: { n: tr("노랑", "Yellow"), bg: "#ffd43b", fg: "#16181b", ln: "#16181b", land: "#ffe58a", sea: "#f2c11f", fill: "#ffdc5e" },
    moss: { n: tr("초록", "Green"), bg: "#0f6b4a", fg: "#ffffff", ln: "#ffffff", land: "#33896b", sea: "#0b5a3d", fill: "#1f7a58" }
  };
  const M = 84; // 양옆 여백
  const T = (g, t, x, y, s, o = {}) => { g.font = `${o.w || 600} ${s}px ${F}`; g.textAlign = o.al || "left"; g.textBaseline = "alphabetic"; if ("letterSpacing" in g) g.letterSpacing = (o.ls || 0) * s + "px"; let z = s; const w = g.measureText(t).width; if (o.max && w > o.max) { z = s * o.max / w; g.font = `${o.w || 600} ${z}px ${F}`; if ("letterSpacing" in g) g.letterSpacing = (o.ls || 0) * z + "px"; } g.globalAlpha = o.a ?? 1; g.fillText(t, x, y); g.globalAlpha = 1; const r = g.measureText(t).width; if ("letterSpacing" in g) g.letterSpacing = "0px"; return r; };
  const box = L => { const b = [9, 9, -9, -9]; for (const { m } of L) { b[0] = Math.min(b[0], m.bb[0]); b[1] = Math.min(b[1], m.bb[1]); b[2] = Math.max(b[2], m.bb[2]); b[3] = Math.max(b[3], m.bb[3]); } return b; };
  const fit = (b, x, y, w, h, min) => { const bw = Math.max(b[2] - b[0], min), bh = Math.max(b[3] - b[1], min), s = Math.min(w / bw, h / bh); return { s, x: (b[0] + b[2]) / 2 - (x + w / 2) / s, y: (b[1] + b[3]) / 2 - (y + h / 2) / s }; };
  const coast = (g, G, v, c, a, w) => { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = w; g.lineJoin = "round"; for (const D of [G.W, G.K]) { let l = 0; TL.TOL.forEach((t, i) => { if (t * v.s < 1.4) l = i + 1; }); const L = D.lod[l]; g.beginPath(); for (let i = 0; i < L.length; i++) { const q = D.bb[i]; if (D.cls[i] || ((q[2] - q[0]) * v.s < 5 && (q[3] - q[1]) * v.s < 5) || (q[2] - v.x) * v.s < 0 || (q[0] - v.x) * v.s > v.w || (q[3] - v.y) * v.s < 0 || (q[1] - v.y) * v.s > v.h) continue; const p = L[i]; g.moveTo((p[0] - v.x) * v.s, (p[1] - v.y) * v.s); for (let k = 2; k < p.length; k += 2) g.lineTo((p[k] - v.x) * v.s, (p[k + 1] - v.y) * v.s); } g.stroke(); } g.globalAlpha = 1; };
  /* 길 층. 화면에서 겹치는 토막은 한 번만 긋고, 한 번 그린 층은 색만 바꿔 다시 쓴다 */
  function strokes(g, L, v, w, hide) {
    const seen = new Set, ax = -v.w, bx = v.w * 2; let n = 0; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
    for (const { m } of L) {
      const p = hide ? TL.hid(m) : m.g; let on = false, px = 0, py = 0, pen = false;
      for (let i = 0; i < p.length; i += 2) {
        if (p[i] !== p[i]) { on = pen = false; continue; }
        const X = Math.round((p[i] - v.x) * v.s / 1.5), Y = Math.round((p[i + 1] - v.y) * v.s / 1.5);
        if (on && X === px && Y === py) continue;
        if (on) { const A = (px + 4096) * 16384 + py + 4096, B = (X + 4096) * 16384 + Y + 4096, k = A < B ? A * 268435456 + B : B * 268435456 + A; if (seen.has(k) || (X * 1.5 < ax && px * 1.5 < ax) || (X * 1.5 > bx && px * 1.5 > bx)) pen = false; else { seen.add(k); if (!pen) g.moveTo(px * 1.5, py * 1.5); g.lineTo(X * 1.5, Y * 1.5); pen = true; if (++n % 1500 === 0) { g.stroke(); g.beginPath(); pen = false; } } }
        px = X; py = Y; on = true;
      }
    }
    g.stroke();
  }
  let layer = { key: "" };
  function roadLayer(canvas, S, key, draw) { if (layer.key === key) return layer.c; const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; const g = c.getContext("2d"); g.setTransform(S, 0, 0, S, 0, 0); g.strokeStyle = "#000"; draw(g); layer = { key, c }; return c; }
  TL.dropLayer = () => { layer = { key: "" }; };
  function tint(g, c, col, W, H) { const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const q = t.getContext("2d"); q.drawImage(c, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, 0, 0, W, H); }
  const fades = (g, L, v, w, hide, fade) => { if (!fade) return strokes(g, L, v, w, hide); let i = 0; while (i < L.length) { let j = i; while (j < L.length && L[j].u === L[i].u) j++; g.globalAlpha = .24 + .76 * L[i].u; strokes(g, L.slice(i, j), v, w, hide); i = j; } g.globalAlpha = 1; };
  function spots(g, o, v, C, area, no) { // 멀리 간 곳 이름 몇 개
    const B = [...no]; g.fillStyle = C.fg;
    const cells = new Set; for (const { m } of o.moves) { const p = m.g; let lx = 0, ly = 0; for (let i = 0; i < p.length; i += 2) { const X = (p[i] - v.x) * v.s, Y = (p[i + 1] - v.y) * v.s, d = i ? Math.abs(X - lx) + Math.abs(Y - ly) : 9; if (d < 6 && i < p.length - 2) continue; const n = i ? Math.min(80, Math.ceil(d / 9)) : 1; for (let k = 1; k <= n; k++) { const x = i ? lx + (X - lx) * k / n : X, y = i ? ly + (Y - ly) * k / n : Y; if (x > 0 && x < 1080 && y > 0 && y < 1920) cells.add((x / 8 | 0) * 1000 + (y / 8 | 0)); } lx = X; ly = Y; } }
    const R = []; for (const k of cells) R.push((k / 1000 | 0) * 8 + 4, k % 1000 * 8 + 4);
    for (const p of o.spots) { const X = (p.x - v.x) * v.s, Y = (p.y - v.y) * v.s; if (X < area[0] - 20 || X > area[2] + 20 || Y < area[1] - 20 || Y > area[3] + 20) continue; g.font = `600 30px ${F}`; const w = g.measureText(p.n).width;
      let best = null, low = 1e9; // 길을 가장 덜 덮는 자리
      for (const [dx, dy, al] of [[18, 10, "left"], [-18, 10, "right"], [0, -22, "center"], [0, 44, "center"], [16, -16, "left"], [16, 38, "left"], [-16, -16, "right"], [-16, 38, "right"]]) { const l = al === "left" ? X + dx : al === "right" ? X + dx - w : X - w / 2, q = [l - 6, Y + dy - 28, l + w + 6, Y + dy + 8]; if (q[0] < 40 || q[2] > 1040 || B.some(b => q[2] > b[0] && q[0] < b[2] && q[3] > b[1] && q[1] < b[3])) continue; let c = 0; for (let i = 0; i < R.length; i += 2) if (R[i] > q[0] && R[i] < q[2] && R[i + 1] > q[1] && R[i + 1] < q[3]) c++; if (c < low) { low = c; best = { dx, dy, al, q }; } }
      if (!best) continue; const { dx, dy, al, q } = best; B.push(q, [X - 10, Y - 10, X + 10, Y + 10]); if (C.bg) { g.fillStyle = C.halo || C.bg; g.beginPath(); g.arc(X, Y, 11, 0, 7); g.fill(); } g.fillStyle = C.fg; g.beginPath(); g.arc(X, Y, 7, 0, 7); g.fill(); if (C.bg) { g.strokeStyle = C.halo || C.bg; g.lineWidth = 9; g.lineJoin = "round"; g.textAlign = al; g.strokeText(p.n, X + dx, Y + dy); } T(g, p.n, X + dx, Y + dy, 30, { al }); }
  }
  /* 사진은 언제나 틀을 꽉 채운다. ph = {im, k 확대 1~4, fx, fy 틀 가운데에 오는 사진 속 자리} */
  TL.cover = (ph, W, H) => { const r = Math.max(W / ph.im.width, H / ph.im.height) * ph.k, w = ph.im.width * r, h = ph.im.height * r, hx = W / 2 / w, hy = H / 2 / h; ph.fx = Math.max(hx, Math.min(1 - hx, ph.fx)); ph.fy = Math.max(hy, Math.min(1 - hy, ph.fy)); return { x: W / 2 - ph.fx * w, y: H / 2 - ph.fy * h, w, h }; };
  TL.backdrop = (g, ph, W, H, dark) => { const c = TL.cover(ph, W, H); g.drawImage(ph.im, c.x, c.y, c.w, c.h); const q = g.createLinearGradient(0, 0, 0, H), k = dark ? "255,255,255" : "0,0,0"; q.addColorStop(0, `rgba(${k},.38)`); q.addColorStop(.3, `rgba(${k},.12)`); q.addColorStop(.6, `rgba(${k},.2)`); q.addColorStop(1, `rgba(${k},.62)`); g.fillStyle = q; g.fillRect(0, 0, W, H); };

  /* 칭호를 낱말 단위로 1~3줄에 나눠 가장 크게 */
  function lay(g, t, W, max, H) {
    const w = t.split(" "), n = w.length, wd = s => { g.font = `600 100px ${F}`; return g.measureText(s).width * .955; }; let best = null;
    const go = (i, L) => { if (i === n) { const z = Math.min(max, W / Math.max(...L.map(wd)) * 100, H / L.length / 1.14); if (!best || z > best.z * (L.length > best.L.length ? 1.12 : 1)) best = { z, L }; return; } if (L.length === 3) return; for (let j = i + 1; j <= n; j++) go(j, [...L, w.slice(i, j).join(" ")]); };
    go(0, []); return best || { z: Math.min(max, W / wd(t) * 100), L: [t] };
  }
  function titleCard(canvas, g, o, C, S, W, H, top, foot, story) {
    const IW = W - 2 * M; g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.fg;
    T(g, o.title, M, top, 40, { ls: -.01, max: IW - 270 }); T(g, o.span, W - M, top, 32, { al: "right", w: 500, a: .72 });
    const b = lay(g, o.head.n, IW, story ? 180 : 176, story ? 560 : 400); let y = top + (story ? 74 : 44); for (const l of b.L) { y += b.z * 1.12; T(g, l, M - b.z * .04, y - b.z * .16, b.z, { ls: -.045 }); }
    y += story ? 66 : 52; T(g, o.head.l, M, y, 42, { w: 500, max: IW, ls: -.01 }); if (o.head.gr) { y += 52; T(g, o.head.gr, M, y, 32, { w: 600, max: IW, a: .72 }); }
    const rule = foot - 116, bh = story ? 104 : 96, bars = rule - 62, nS = story ? 148 : 140, numY = bars - bh - 48, a0 = y + 60, a1 = numY - nS * .72 - 56;
    if (story && a1 - a0 > 200 && o.moves.length) { const v = { ...fit(box(o.moves), M, a0, IW, a1 - a0, 14 / 32000), w: W, h: H }; tint(g, roadLayer(canvas, S, [canvas.width, canvas.height, o.key, "title", Math.round(a0), Math.round(a1)].join(), r => strokes(r, o.moves, v, 4.5, o.hide)), C.ln, W, H); }
    g.fillStyle = C.fg; const nw = T(g, o.total, M - 8, numY, nS, { ls: -.045, max: IW - 130 }); T(g, "km", M + nw + 8, numY, 58, { ls: -.02 });
    const n = o.bars.length, cw = (IW + 14) / n, mx = Math.max(...o.bars.map(q => q[1])) || 1, z = n > 14 ? 18 : 24; o.bars.forEach(([t, v], i) => { const h = Math.max(4, bh * v / mx), x = M + cw * i, on = v === mx; g.fillStyle = on ? C.ln : C.fg; g.globalAlpha = on ? 1 : .3; g.fillRect(x, bars - h, cw - 14, h); g.fillStyle = C.fg; g.globalAlpha = 1; T(g, t, x + (cw - 14) / 2, bars + 36, z, { al: "center", w: on ? 600 : 500, a: on ? 1 : .62 }); });
    g.globalAlpha = .9; g.fillRect(M, rule, IW, 3); g.globalAlpha = 1; const c3 = IW / 3;
    (o.top || o.sums).forEach(([a, t], i) => { const x = M + c3 * i; T(g, a, x, foot - 46, 46, { ls: -.02, max: c3 - 24 }); T(g, t, x, foot - 4, 28, { w: 500, a: .72 }); });
    const f = [o.demo ? SAMPLE : "", o.head.src ? tr("비교 자료 ", "Compared with ") + o.head.src : ""].filter(Boolean).join(" · "); if (f) T(g, f, M, foot + (story ? 62 : 48), 20, { w: 500, a: .5, max: IW });
  }

  /* o: {G, style, ink, photo, moves:[{m,u,y}], title, span, line, total, stats:[[수,이름]], spots:[{n,x,y}], years:[{y,km,moves}]|null, home, demo} */
  TL.poster = (canvas, o) => {
    const S = canvas.width / 1080, H = canvas.height / S, W = 1080, g = canvas.getContext("2d"), over = o.style === "photo", C = { ...TL.INKS[o.ink] || TL.INKS.paper }; g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, W, H);
    const story = H > 1500, top = story ? 236 : 116, foot = H - (story ? 250 : 84);
    if (o.style === "title") return titleCard(canvas, g, o, C, S, W, H, top, foot, story);
    if (over) { C.fg = o.dark ? "#131416" : "#ffffff"; C.ln = C.fg; C.bg = ""; if (o.photo) TL.backdrop(g, o.photo, W, H, o.dark); }
    else { g.fillStyle = C.bg; g.fillRect(0, 0, W, H); }

    // 아래 글자 묶음의 자리부터 정하고, 남은 자리를 길에 준다
    const nS = story ? 236 : 196, statY = foot - 6, ruleY = statY - 92, numY = ruleY - 64, lineY = numY - nS * .72 - 46, headY = o.line ? lineY - 70 : lineY, artTop = top + 74, artBot = o.head ? headY - 96 : o.line ? lineY - 74 : numY - nS * .72 - 56;
    let src = false; const key = [canvas.width, canvas.height, o.key, o.style, !!o.line, !!o.head].join();
    if (o.years && o.style === "line") { // 해마다 한 칸
      const put = []; const Y = o.years, cols = Y.length <= 4 ? 2 : 3, rows = Math.ceil(Y.length / cols), gx = 44, gy = story ? 26 : 16, cw = (W - 2 * M - gx * (cols - 1)) / cols, ch = (artBot - artTop - gy * (rows - 1)) / rows;
      Y.forEach((q, i) => { const x = M + (i % cols) * (cw + gx), y = artTop + Math.floor(i / cols) * (ch + gy), tx = 40; g.fillStyle = C.fg; g.globalAlpha = .22; g.fillRect(x, y, cw, 2); g.globalAlpha = 1; T(g, q.y + "", x, y + 36, 28); T(g, q.km + "km", x + cw, y + 36, 24, { al: "right", w: 500, a: .62 });
        if (!q.moves.length) return; const pad = 14, b = box(q.moves), v = { ...fit(b, x + pad, y + tx + 14, cw - 2 * pad, ch - tx - 28, 60 / 32000), w: W, h: H }; put.push([q.moves, v]); });
      tint(g, roadLayer(canvas, S, key, r => { for (const [L, v] of put) strokes(r, L, v, 3.4, o.hide); }), C.ln, W, H);
    } else {
      const b = box(o.moves), full = o.style === "map", pad = full ? 60 : 96, v = { ...fit(b, pad, artTop + 26, W - 2 * pad, artBot - artTop - 46, 30 / 32000), w: W, h: H };
      if (full) {
        TL.base(g, o.G, v, { sea: C.sea, land: C.land, other: C.land, been: C.land, line: C.sea, coast: C.edge || C.sea }, null);
        for (const [a, z] of [[0, artTop + 60], [H, artBot - 90]]) { const q = g.createLinearGradient(0, a, 0, z); q.addColorStop(0, C.bg); q.addColorStop(a ? .72 : .5, C.bg); q.addColorStop(1, C.bg + "00"); g.fillStyle = q; g.fillRect(0, Math.min(a, z), W, Math.abs(z - a)); } src = true; C.halo = C.land;
      } else if (!over) { g.save(); g.beginPath(); g.rect(0, artTop - 10, W, artBot - artTop + 20); g.clip(); TL.lands(g, o.G, v, C.fill); C.halo = C.fill; coast(g, o.G, v, C.fg, .3, 1.6); for (const [a, z] of [[artTop - 10, artTop + 110], [artBot + 20, artBot - 100]]) { const q = g.createLinearGradient(0, a, 0, z); q.addColorStop(0, C.bg); q.addColorStop(1, C.bg + "00"); g.fillStyle = q; g.fillRect(0, Math.min(a, z), W, 120); } g.restore(); src = true; }
      tint(g, roadLayer(canvas, S, key, r => fades(r, o.moves, v, over ? 6 : 5, o.hide, !!o.years)), C.ln, W, H);
      if (o.home) { const x = (o.home[0] - v.x) * v.s, y = (o.home[1] - v.y) * v.s; g.fillStyle = C.fg; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); if (C.bg) { g.fillStyle = C.bg; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } }
      spots(g, o, v, C, [M - 40, artTop, W - M + 40, artBot], []);
    }
    g.fillStyle = C.fg;
    T(g, o.title, M, top, 46, { ls: -.01 }); T(g, o.span, W - M, top, 32, { al: "right", w: 500, a: .72 });
    if (o.head) T(g, o.head.n, M, headY, 68, { max: W - 2 * M, ls: -.03 });
    if (o.line) T(g, o.line, M, lineY, 44, { max: W - 2 * M, ls: -.01 });
    const nw = T(g, o.total, M - 8, numY, nS, { ls: -.045, max: W - 2 * M - 130 }); T(g, "km", M + nw + 8, numY, 64, { ls: -.02 });
    g.globalAlpha = .9; g.fillRect(M, ruleY, W - 2 * M, 3); g.globalAlpha = 1;
    const n = o.stats.length, cw = (W - 2 * M) / Math.max(3, n); o.stats.forEach(([a, t], i) => { const x = M + cw * i, w = T(g, a, x, statY, 54, { ls: -.02 }); T(g, t, x + w + 5, statY, 30, { w: 500, a: .78 }); });
    const c = [o.demo ? SAMPLE : "", src ? tr("지도 경계 통계청 SGIS, admdongkor, Natural Earth", "Map borders: Statistics Korea SGIS, admdongkor, Natural Earth") : "", o.credit || ""].filter(Boolean).join(" · "); if (c) T(g, c, M, foot + (story ? 62 : 48), 20, { w: 500, a: o.credit ? .75 : .5, max: W - 2 * M });
  };
}
