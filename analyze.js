/* 지명 찾기와 한 해 정리. 지명은 함께 실린 행정동 경계와 세계 도시 목록으로만 찾는다(밖에 묻지 않음). */
"use strict";
const TL = {};
{
  const DAY = 864e5, D = Math.PI / 180, dist = TimelineParser.dist;
  TL.dist = dist;
  TL.mx = lon => (lon + 180) / 360;
  TL.my = lat => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * D); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  TL.day = (t, o) => Math.floor((t + o * 6e4) / DAY);
  TL.dateOf = d => { const x = new Date(d * DAY); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), w: "일월화수목금토"[x.getUTCDay()] }; };
  TL.idx = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
  TL.hm = (t, o) => { const x = new Date(t + o * 6e4), h = x.getUTCHours(); return h + ":" + String(x.getUTCMinutes()).padStart(2, "0"); };

  /* 지도 자료 풀기: 원호를 메르카토르(0~1)로 */
  TL.decode = topo => {
    const { scale: [sx, sy], translate: [tx, ty] } = topo.tf;
    const raw = topo.arcs.map(a => { let x = 0, y = 0; const r = new Float64Array(a.length * 2); a.forEach((p, i) => { x += p[0]; y += p[1]; r[2 * i] = TL.mx(x * sx + tx); r[2 * i + 1] = TL.my(y * sy + ty); }); return r; });
    const lod = [raw]; TL.TOL.forEach(t => lod.push(raw.map(a => { const n = a.length, r = [a[0], a[1]]; let x = a[0], y = a[1]; for (let i = 2; i < n - 2; i += 2) if (Math.abs(a[i] - x) + Math.abs(a[i + 1] - y) > t) { x = a[i]; y = a[i + 1]; r.push(x, y); } r.push(a[n - 2], a[n - 1]); return r; })));
    const bb = raw.map(a => { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); } return [x0, y0, x1, y1]; });
    return { lod, bb, cls: topo.cls };
  };
  TL.TOL = [2.5e-6, 1.2e-5, 6e-5];
  TL.shape = (T, polys) => polys.map(rings => { const b = [9, 9, -9, -9]; for (const a of rings[0]) { const q = T.bb[a < 0 ? ~a : a]; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); } return { rings, b }; });
  const inside = (T, S, x, y) => S.some(p => { if (x < p.b[0] || x > p.b[2] || y < p.b[1] || y > p.b[3]) return false; let c = false; for (const r of p.rings) for (const i of r) { const a = T.lod[0][i < 0 ? ~i : i]; for (let k = 2; k < a.length; k += 2) if (a[k + 1] > y !== a[k - 1] > y && x < (a[k - 2] - a[k]) * (y - a[k + 1]) / (a[k - 1] - a[k + 1]) + a[k]) c = !c; } return c; });
  const mid = S => { let m = S[0], q = 0; for (const p of S) { const a = (p.b[2] - p.b[0]) * (p.b[3] - p.b[1]); if (a > q) { q = a; m = p; } } return [(m.b[0] + m.b[2]) / 2, (m.b[1] + m.b[3]) / 2]; };

  const SHORT = { 충청북도: "충북", 충청남도: "충남", 경상북도: "경북", 경상남도: "경남", 전라남도: "전남", 전남광주통합특별시: "전남·광주", 전북특별자치도: "전북", 강원특별자치도: "강원", 제주특별자치도: "제주", 세종특별자치시: "세종", 경기도: "경기" };
  TL.geo = (kr, world, cities, en) => { // en: 영문 지명 표(없으면 한국어). k 는 규칙에 쓰는 한국어 이름, n 은 화면에 보이는 이름
    const K = TL.decode(kr), W = TL.decode(world), G = { K, W };
    const mk = (n, polys, x) => { const s = TL.shape(K, polys); return { n, s, c: mid(s), ...x }; };
    G.sido = kr.sido.map(([n, a], i) => { const k = SHORT[n] || n.slice(0, 2); return mk(en ? en.sido[i] : k, a, { k }); });
    G.sgg = kr.sgg.map(([n, s, a], i) => mk(en ? en.sgg[i] : n, a, { i, sido: s, k: n }));
    G.emd = kr.emd.map(([n, s, a], i) => mk(en ? en.emd[i] : n, a, { sgg: s }));
    const EASY = { 중화민국: "대만", 중화인민공화국: "중국", 조선민주주의인민공화국: "북한" }; G.land = world.c.map(([n, x, y, a], i) => ({ i, n: en ? en.land[i] : EASY[n] || n, s: TL.shape(W, a), c: [TL.mx(x), TL.my(y)] }));
    G.city = cities.map(([n, x, y, r], i) => ({ i, n: en && en.city[i] || n.replace(/(.{2,})[시도]$/, "$1"), x, y, c: [TL.mx(x), TL.my(y)], r }));
    const memo = new Map;
    // 좌표 → {ko, emd, sgg, name, short, area}
    G.where = (x, y) => {
      const k = x.toFixed(4) + "," + y.toFixed(4); let r = memo.get(k); if (r) return r;
      const X = TL.mx(x), Y = TL.my(y); r = null;
      if (x > 124.5 && x < 132 && y > 33 && y < 38.7) {
        let e = G.emd.find(e => inside(K, e.s, X, Y));
        if (!e) { let q = 2e-4; for (const c of G.emd) for (const p of c.s) { const d = Math.hypot(Math.max(p.b[0] - X, 0, X - p.b[2]), Math.max(p.b[1] - Y, 0, Y - p.b[3])); if (d < q) { q = d; e = c; } } }
        if (e) { const s = G.sgg[e.sgg], d = G.sido[s.sido], gu = /구$/.test(s.k);
          if (en) { const S = d.k === "세종", city = d.k === "전남·광주" ? "Gwangju" : d.n, plain = s.n.replace(/-(si|gun)$/, ""); r = { ko: true, sgg: e.sgg, key: "k" + e.sgg, area: S ? "Sejong" : s.n + ", " + (gu ? city : d.n), name: e.n + ", " + (S ? "Sejong" : gu ? s.n + ", " + city : plain), short: S ? "Sejong" : gu ? city : plain }; } else
          r = { ko: true, sgg: e.sgg, key: "k" + e.sgg, area: d.n === "세종" ? "세종" : (gu && d.n === "전남·광주" ? "광주" : d.n) + " " + s.n, name: (d.n === "세종" ? "세종" : gu ? (d.n === "전남·광주" ? "광주" : d.n) + " " + s.n : s.n) + " " + e.n, short: d.n === "세종" ? "세종" : gu ? (d.n === "전남·광주" ? "광주" : d.n) : s.n.replace(/(.{2,})[시군]$/, "$1") }; }
      }
      if (!r) {
        let c = G.land.find(c => inside(W, c.s, X, Y)); // 부두나 바닷가처럼 간추린 해안선 밖이면 10km 안의 땅을 본다
        if (!c) near: for (const r of [3e-5, 9e-5, 2.5e-4]) for (let k = 0; k < 8; k++) if (c = G.land.find(c => inside(W, c.s, X + r * Math.cos(k * .785), Y + r * Math.sin(k * .785)))) break near;
        let b = null, q = 6e4;
        for (const t of G.city) if (Math.abs(t.y - y) < .6 && Math.abs(t.x - x) < 1.2) { const d = dist(x, y, t.x, t.y) * (1 + t.r * .04); if (d < q) { q = d; b = t; } }
        const cn = c ? c.n : "", n = b && b.n !== cn ? b.n : "";
        const full = (en ? [n, cn].filter(Boolean).join(", ") : (cn + " " + n).trim()) || tr("바다 위", "At sea");
        r = { ko: false, country: cn, li: c ? c.i : -1, ci: b ? b.i : -1, key: "w" + cn + n, area: full, name: full, short: n || (b && b.n) || cn || tr("바다", "Sea") };
      }
      memo.set(k, r); return r;
    };
    return TL.G = G;
  };

  /* 전체 기록 → 장소 묶음, 밤마다 잔 곳, 집 */
  TL.prepare = (data, G) => {
    const places = [], byId = new Map, grid = new Map, cell = (x, y) => Math.round(x * 1000) + "," + Math.round(y * 1000);
    for (const v of data.visits) {
      let p = v.id && byId.get(v.id);
      if (p && dist(p.x, p.y, v.x, v.y) > 500) p = null;
      if (!p) { const cx = Math.round(v.x * 1000), cy = Math.round(v.y * 1000); find: for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get(cx + i + "," + (cy + j)) || []) if (dist(q.x, q.y, v.x, v.y) < 60) { p = q; break find; } }
      if (!p) { p = { x: v.x, y: v.y, id: v.id, k: v.id || v.x.toFixed(4) + "," + v.y.toFixed(4), ty: "", nm: v.nm || "" }; places.push(p); const c = cell(v.x, v.y); grid.has(c) ? grid.get(c).push(p) : grid.set(c, [p]); }
      if (v.id && !byId.has(v.id)) byId.set(v.id, p);
      if (v.ty) p.ty = v.ty; v.pl = p; v.d0 = TL.day(v.a, v.o); v.d1 = TL.day(v.b, v.o);
    }
    const night = new Map; // 새벽 3시에 있던 곳
    for (const v of data.visits) for (let d = v.d0; d <= v.d1; d++) { const t = d * DAY + 3 * 36e5 - v.o * 6e4; if (t >= v.a && t <= v.b) night.set(d, v.pl); }
    const homeOf = new Map, ds = [...night.keys()], lo = Math.min(...ds), hi = Math.max(...ds);
    let last = data.home ? { x: data.home[0], y: data.home[1] } : null; const cnt = new Map, add = (d, s) => { const p = night.get(d); if (p) { const c = (cnt.get(p) || 0) + s; c ? cnt.set(p, c) : cnt.delete(p); } };
    if (ds.length) { for (let d = lo; d < lo + 30; d++) add(d, 1); for (let d = lo; d <= hi; d++) { add(d + 30, 1); add(d - 31, -1); let b = null, q = 0; for (const [p, c] of cnt) if (c > q) { q = c; b = p; } if (b && q >= 3) last = b; homeOf.set(d, last); } }
    data.homeAt = d => homeOf.get(d) || homeOf.get(d < lo ? lo : hi) || last;
    data.night = night; data.places = places;
    for (const m of data.moves) m.dy = TL.day(m.a, m.o);
    const ys = new Map; for (const m of data.moves) { const y = TL.dateOf(m.dy).y; ys.set(y, (ys.get(y) || 0) + 1); } for (const v of data.visits) { const y = TL.dateOf(v.d0).y; ys.set(y, (ys.get(y) || 0) + 1); }
    data.years = [...ys].filter(([, n]) => n > 5).map(([y]) => y).sort(); if (!data.years.length) data.years = [...ys.keys()].sort();
  };

  /* 한 해 */
  TL.year = (data, G, y) => {
    const a = TL.idx(y, 1, 1), b = TL.idx(y + 1, 1, 1) - 1, n = b - a + 1;
    const moves = data.moves.filter(m => m.dy >= a && m.dy <= b), visits = data.visits.filter(v => v.d1 >= a && v.d0 <= b);
    const Y = { y, a, b, moves, visits, km: new Float64Array(n), walk: new Float64Array(n), has: new Uint8Array(n), mode: {}, total: 0, mon: new Float64Array(12) };
    for (const m of moves) { const i = m.dy - a; Y.has[i] = 1; if (m.m === "gap") continue; Y.km[i] += m.d; if (m.m === "walk") Y.walk[i] += m.d; Y.mode[m.m] = (Y.mode[m.m] || 0) + m.d; Y.total += m.d; Y.mon[TL.dateOf(m.dy).m - 1] += m.d; }
    const P = new Map, sgg = new Map, abroad = new Map, towns = new Set; let far = null;
    for (const v of visits) {
      for (let d = Math.max(a, v.d0); d <= Math.min(b, v.d1); d++) Y.has[d - a] = 1;
      const s = Math.max(v.a, a * DAY - v.o * 6e4), e = Math.min(v.b, (b + 1) * DAY - v.o * 6e4), h = Math.max(0, e - s) / 36e5;
      let p = P.get(v.pl); if (!p) P.set(v.pl, p = { p: v.pl, n: 0, h: 0 }); p.n++; p.h += h;
      if (v.b - v.a >= 6e5) { const w = G.where(v.x, v.y); if (w.ko) sgg.set(w.sgg, (sgg.get(w.sgg) || 0) + h); else if (w.country) { abroad.set(w.country, (abroad.get(w.country) || 0) + h); if (w.ci >= 0) towns.add(w.ci); }
        const H = data.homeAt(v.d0); if (H) { const q = dist(H.x, H.y, v.x, v.y); if (!far || q > far.d) far = { d: q, v, w }; } }
    }
    for (const [k, h] of abroad) if (h < 2) abroad.delete(k); // 위치가 잠깐 튄 것은 다녀온 나라로 세지 않는다
    Y.places = [...P.values()].sort((p, q) => q.h - p.h); Y.sgg = sgg; Y.abroad = abroad; Y.towns = towns; Y.far = far;
    let nights = 0, homeDays = 0; const first = Y.has.indexOf(1), lastD = Y.has.lastIndexOf(1); Y.first = first < 0 ? 0 : first; Y.last = lastD < 0 ? n - 1 : lastD;
    for (let d = a; d <= b; d++) { const p = data.night.get(d), H = data.homeAt(d - 1); if (p && H && dist(p.x, p.y, H.x, H.y) > 2e4) nights++; if (Y.has[d - a] && Y.km[d - a] < 100) homeDays++; }
    Y.nights = nights; Y.homeDays = homeDays; Y.days = Y.has.reduce((s, v) => s + v, 0);
    const top = L => { let i = 0; L.forEach((v, k) => { if (v > L[i]) i = k; }); return a + i; }; Y.maxDay = top(Y.km); Y.maxWalk = top(Y.walk);
    // 여행: 그 무렵 집에서 45km 넘게 떨어져 있었거나, 20km 넘는 곳에서 잔 때
    const T = []; let cur = null, prev = null;
    for (const v of visits) {
      const H = data.homeAt(v.d0), q = H ? dist(H.x, H.y, v.x, v.y) : 0, away = q > 45e3 || (q > 2e4 && data.night.get(v.d1) === v.pl && v.d1 > v.d0);
      if (away) { if (!cur) cur = { a: prev ? prev.b : v.a, o: v.o, v: [] }; cur.v.push(v); cur.b = v.b; cur.o1 = v.o; }
      else { if (cur) { cur.b = Math.max(cur.b, Math.min(v.a, cur.b + 12 * 36e5)); cur.a = Math.max(cur.a, cur.v[0].a - 24 * 36e5); T.push(cur); cur = null; } }
      if (!away) prev = v;
    }
    if (cur) T.push(cur);
    for (const t of T) {
      const h = new Map; for (const v of t.v) { const w = G.where(v.x, v.y), q = h.get(w.short) || { h: 0, w }; q.h += (v.b - v.a) / 36e5; h.set(w.short, q); }
      const L = [...h.values()].sort((p, q) => q.h - p.h), sum = L.reduce((s, q) => s + q.h, 0) || 1;
      t.h = sum; const pick = L.filter((q, i) => !i || (i < 3 && q.h / sum > .1)), c = [...new Set(pick.filter(q => !q.w.ko).map(q => q.w.country))];
      { const a = c.length && c[0] ? c : [], b = [...new Set(pick.map(q => q.w.short))].filter(x => !c.includes(x)); t.name = EN ? [b.join(" · "), a.join(" · ")].filter(Boolean).join(", ") : (a.length ? a.join("·") + " " : "") + b.join("·"); }
      t.d0 = TL.day(t.a, t.o); t.d1 = TL.day(t.b, t.o1); t.n = 0; for (let d = t.d0 + 1; d <= t.d1; d++) { const p = data.night.get(d), H = data.homeAt(d); if (p && H && dist(p.x, p.y, H.x, H.y) > 2e4) t.n++; }
      t.moves = moves.filter(m => m.a >= t.a - 6e4 && m.b <= t.b + 6e4); t.km = t.moves.reduce((s, m) => s + (m.m === "gap" ? 0 : m.d), 0);
    }
    const freq = {}; T.forEach(t => { if (!t.n) freq[t.name] = (freq[t.name] || 0) + 1; });
    Y.often = Object.entries(freq).filter(([, c]) => c > 24); // 통근처럼 자주 가는 당일 길은 여행으로 세지 않는다
    Y.trips = T.filter(t => t.n || (t.h > .7 && !(freq[t.name] > 24)));
    return Y;
  };
}
