/* 구글지도 타임라인 파일을 읽는 부분.
   - 안드로이드 Timeline.json      : {semanticSegments:[...], rawSignals:[...], userLocationProfile:{...}}
   - 아이폰 location-history.json  : [ {startTime,endTime,visit|activity|timelinePath}, ... ]
   - 예전 테이크아웃 월별 파일     : {timelineObjects:[{placeVisit}|{activitySegment}]}
   - 예전 테이크아웃 Records.json  : {locations:[...]}
   큰 파일도 읽도록 통째로 JSON.parse 하지 않고 조각으로 훑으면서 필요한 항목만 해석한다.
   웹 워커, 일반 스크립트, Node 어디서든 같은 코드를 쓴다. */
"use strict";
(function (root) {
  const WANT = { semanticSegments: 1, timelineObjects: 1, locations: 1 };
  const R = 6371008.8, D = Math.PI / 180;
  const dist = (x1, y1, x2, y2) => {
    const a = Math.sin((y2 - y1) * D / 2), b = Math.sin((x2 - x1) * D / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a * a + Math.cos(y1 * D) * Math.cos(y2 * D) * b * b)));
  };

  /* ── 1. 바이트를 훑어 배열 원소만 꺼내기 ── */
  class Scanner {
    constructor(onItems, onProfile) {
      this.onItems = onItems; this.onProfile = onProfile;
      this.depth = 0; this.str = false; this.esc = false; this.key = ""; this.keyBuf = null;
      this.rootArr = null; this.want = ""; this.arrDepth = 0; this.prof = false;
      this.carry = null; this.capStart = -1; this.batch = -1; this.lastEnd = -1;
      this.dec = new TextDecoder(); this.bad = 0;
    }
    flush(buf) {
      if (this.batch < 0 || this.lastEnd < 0) return;
      const text = this.dec.decode(buf.subarray(this.batch, this.lastEnd));
      let items;
      try { items = JSON.parse("[" + text + "]"); }
      catch (e) { throw new Error("json"); }
      this.onItems(this.want || "array", items);
      this.batch = this.lastEnd = -1;
    }
    push(chunk) {
      let buf = chunk, i = 0;
      if (this.carry) {
        buf = new Uint8Array(this.carry.length + chunk.length);
        buf.set(this.carry); buf.set(chunk, this.carry.length);
        i = this.carry.length; this.carry = null;
      }
      const n = buf.length;
      let { depth, str, esc } = this;
      for (; i < n; i++) {
        const c = buf[i];
        if (str) {
          if (esc) esc = false;
          else if (c === 92) esc = true;
          else if (c === 34) { str = false; if (this.keyBuf) { this.key = String.fromCharCode(...this.keyBuf); this.keyBuf = null; } continue; }
          if (this.keyBuf && this.keyBuf.length < 64) this.keyBuf.push(c);
          continue;
        }
        if (c === 34) { str = true; if (depth === 1 && this.rootArr === false) this.keyBuf = []; continue; }
        if (c === 123 || c === 91) {
          if (depth === 0) { this.rootArr = c === 91; if (this.rootArr) this.arrDepth = 1; }
          else if (depth === 1 && !this.rootArr) {
            if (c === 91 && WANT[this.key]) { this.want = this.key; this.arrDepth = 2; }
            else if (c === 123 && this.key === "userLocationProfile") { this.prof = true; this.capStart = i; }
          } else if (this.arrDepth && depth === this.arrDepth && c === 123) {
            this.capStart = i; if (this.batch < 0) this.batch = i;
          }
          depth++;
        } else if (c === 125 || c === 93) {
          depth--;
          if (this.prof && depth === 1) {
            try { this.onProfile(JSON.parse(this.dec.decode(buf.subarray(this.capStart, i + 1)))); } catch (e) { this.bad++; }
            this.prof = false; this.capStart = -1;
          } else if (this.arrDepth) {
            if (depth === this.arrDepth && this.capStart >= 0) { this.capStart = -1; this.lastEnd = i + 1; }
            else if (depth === this.arrDepth - 1) { this.flush(buf); this.arrDepth = 0; this.want = ""; this.batch = -1; }
          }
        }
      }
      this.depth = depth; this.str = str; this.esc = esc;
      this.flush(buf);
      if (this.capStart >= 0) {
        this.carry = buf.slice(this.capStart); 
        if (!this.prof) this.batch = 0;
        this.capStart = 0;
      } else this.batch = -1;
    }
    end() { if (this.rootArr === null) throw new Error("empty"); if (this.depth !== 0) throw new Error("cut"); }
  }

  /* ── 2. 시각과 좌표 ── */
  const num = v => { const n = typeof v === "string" ? parseFloat(v) : v; return Number.isFinite(n) ? n : 0; };
  function when(s) { // → [epoch ms, 글자에 적힌 시차(분) 또는 null]
    if (s == null) return [NaN, null];
    if (typeof s === "number" || /^\d+$/.test(s)) { const n = +s; return [n < 1e11 ? n * 1000 : n, null]; }
    const m = /([+-])(\d\d):?(\d\d)$/.exec(s);
    return [Date.parse(s), m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]) : null];
  }
  function ll(v) { // "37.5°, 127.0°" · "geo:37.5,127.0" · {latLng} · {latitudeE7} · {latE7}
    if (!v) return null;
    if (typeof v === "object") {
      if (v.latLng || v.LatLng) return ll(v.latLng || v.LatLng);
      const la = v.latitudeE7 ?? v.latE7, lo = v.longitudeE7 ?? v.lngE7;
      return la == null || lo == null ? null : ok(la / 1e7, lo / 1e7);
    }
    const m = String(v).match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi);
    return m && m.length >= 2 ? ok(+m[0], +m[1]) : null;
  }
  const ok = (la, lo) => Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (Math.abs(la) > 1e-6 || Math.abs(lo) > 1e-6) ? [lo, la] : null;
  // 파일에 시차가 없을 때(예전 형식의 Z 시각)만 쓰는 어림값
  const guessOff = p => p && p[0] > 124 && p[0] < 146 && p[1] > 24 && p[1] < 46 ? 540 : p ? Math.round(p[0] / 15) * 60 : 540;

  /* ── 3. 모으기 ── */
  function collector() {
    const S = { visits: [], acts: [], pts: [], home: null, work: null, fmt: {}, n: 0, odd: 0 };
    const seg = s => {
      S.n++;
      let [a, oa] = when(s.startTime), [b, ob] = when(s.endTime);
      if (!(b >= a)) b = a;
      if (!(a > 0)) { S.odd++; return; }
      if (s.startTimeTimezoneUtcOffsetMinutes != null) oa = s.startTimeTimezoneUtcOffsetMinutes;
      if (s.endTimeTimezoneUtcOffsetMinutes != null) ob = s.endTimeTimezoneUtcOffsetMinutes;
      if (/Z$/.test(s.startTime) && s.startTimeTimezoneUtcOffsetMinutes == null) oa = ob = null;
      if (s.visit) {
        const t = s.visit.topCandidate || {}, p = ll(t.placeLocation);
        if (!p) { S.odd++; return; }
        if (num(s.visit.hierarchyLevel) > 0) return; // 큰 장소 안의 세부 방문은 겹치므로 뺀다
        S.visits.push({ a, b, o: oa ?? guessOff(p), x: p[0], y: p[1], id: t.placeId || t.placeID || "", ty: place(t.semanticType) });
      } else if (s.activity) {
        const A = s.activity, p = ll(A.start), q = ll(A.end);
        if (!p && !q) { S.odd++; return; }
        S.acts.push({ a, b, o: oa ?? guessOff(p || q), p: p || q, q: q || p, m: mode((A.topCandidate || {}).type), d: num(A.distanceMeters) });
      } else if (s.timelinePath) {
        for (const w of s.timelinePath) {
          const p = ll(w.point); if (!p) { S.odd++; continue; }
          const t = w.time != null ? when(w.time)[0] : a + num(w.durationMinutesOffsetFromStartTime) * 6e4;
          if (t > 0) S.pts.push([t, p[0], p[1], oa ?? guessOff(p)]);
        }
      } else if (!s.timelineMemory) S.odd++;
    };
    const old = o => {
      S.n++;
      const v = o.placeVisit, c = o.activitySegment, du = (v || c || {}).duration;
      if (!du) { S.odd++; return; }
      const a = when(du.startTimestamp ?? du.startTimestampMs)[0], b = when(du.endTimestamp ?? du.endTimestampMs)[0];
      if (v) {
        const L = v.location || {}, p = ll(L) || ll({ latE7: v.centerLatE7, lngE7: v.centerLngE7 });
        if (!p || !(a > 0)) { S.odd++; return; }
        S.visits.push({ a, b: b >= a ? b : a, o: guessOff(p), x: p[0], y: p[1], id: L.placeId || "", ty: place(L.semanticType), nm: L.name || "" });
      } else {
        const p = ll(c.startLocation), q = ll(c.endLocation);
        if (!(p || q) || !(a > 0)) { S.odd++; return; }
        S.acts.push({ a, b: b >= a ? b : a, o: guessOff(p || q), p: p || q, q: q || p, m: mode(c.activityType), d: num(c.distance) });
        const raw = c.simplifiedRawPath && c.simplifiedRawPath.points, way = c.waypointPath && c.waypointPath.waypoints;
        const L = raw && raw.length ? raw : way || [];
        L.forEach((w, i) => { const r = ll(w); if (r) S.pts.push([w.timestamp || w.timestampMs ? when(w.timestamp ?? w.timestampMs)[0] : a + (b - a) * (i + 1) / (L.length + 1), r[0], r[1], guessOff(r)]); });
      }
    };
    const rec = l => {
      S.n++;
      const p = ll(l), t = when(l.timestamp ?? l.timestampMs)[0];
      if (!p || !(t > 0) || num(l.accuracy) > 300) return;
      S.pts.push([t, p[0], p[1], guessOff(p)]);
    };
    return {
      S,
      items(kind, list) {
        S.fmt[kind] = (S.fmt[kind] || 0) + list.length;
        const f = kind === "timelineObjects" ? old : kind === "locations" ? rec : seg;
        for (const x of list) if (x && typeof x === "object") f(x);
      },
      profile(p) {
        for (const f of p.frequentPlaces || []) {
          const c = ll(f.placeLocation), k = place(f.label);
          if (c && k === "HOME" && !S.home) S.home = c;
          if (c && k === "WORK" && !S.work) S.work = c;
        }
      }
    };
  }
  const place = t => { t = String(t || "").toUpperCase().replace(/^TYPE_/, "").replace(/ /g, "_").replace("INFERRED_", ""); return t === "HOME" || t === "WORK" ? t : ""; };
  const MODES = { WALKING: "walk", RUNNING: "walk", ON_FOOT: "walk", HIKING: "walk", WALKING_NORDIC: "walk", IN_WHEELCHAIR: "walk", CYCLING: "bike", ON_BICYCLE: "bike", KICK_SCOOTER: "bike",
    IN_PASSENGER_VEHICLE: "car", IN_VEHICLE: "car", IN_ROAD_VEHICLE: "car", DRIVING: "car", IN_TAXI: "car", MOTORCYCLING: "car", IN_BUS: "bus", IN_SUBWAY: "metro", IN_TRAM: "metro",
    IN_FUNICULAR: "metro", IN_GONDOLA_LIFT: "metro", IN_CABLECAR: "metro", IN_TRAIN: "train", IN_RAIL_VEHICLE: "train", FLYING: "air", IN_FERRY: "ship", BOATING: "ship", SAILING: "ship" };
  const mode = t => MODES[String(t || "").toUpperCase().replace(/ /g, "_")] || "etc";

  /* ── 4. 이동과 방문으로 엮기 ── */
  const len = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += dist(p[i - 2], p[i - 1], p[i], p[i + 1]); return s; };
  function thin(p, tol) { // Douglas-Peucker, tol 미터
    const n = p.length / 2; if (n < 3) return p;
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
    while (st.length) {
      const [i, j] = st.pop(); if (j - i < 2) continue;
      const k = Math.cos(p[2 * i + 1] * D) * 111320, ax = p[2 * i] * k, ay = p[2 * i + 1] * 110574, bx = p[2 * j] * k - ax, by = p[2 * j + 1] * 110574 - ay, L = bx * bx + by * by;
      let m = -1, best = tol * tol;
      for (let q = i + 1; q < j; q++) {
        const x = p[2 * q] * k - ax, y = p[2 * q + 1] * 110574 - ay, u = L ? Math.max(0, Math.min(1, (x * bx + y * by) / L)) : 0, dx = x - u * bx, dy = y - u * by, e = dx * dx + dy * dy;
        if (e > best) { best = e; m = q; }
      }
      if (m > 0) { keep[m] = 1; st.push([i, m], [m, j]); }
    }
    const r = []; for (let i = 0; i < n; i++) if (keep[i]) r.push(p[2 * i], p[2 * i + 1]); return r;
  }
  function unspike(P) { // 순간이동처럼 튀었다가 돌아온 점 빼기
    return P.filter((c, i) => {
      const a = P[i - 1], b = P[i + 1]; if (!a || !b) return true;
      const d1 = dist(a[1], a[2], c[1], c[2]), d2 = dist(c[1], c[2], b[1], b[2]), d3 = dist(a[1], a[2], b[1], b[2]);
      return !(d1 > 1500 && d2 > 1500 && d3 < 0.25 * Math.min(d1, d2) && d1 / Math.max(1, (c[0] - a[0]) / 1000) > 55);
    });
  }
  function stays(P) { // 점만 있는 파일에서 머문 곳 찾기: 200m 안에서 20분 이상
    const V = [], used = new Uint8Array(P.length); let i = 0;
    while (i < P.length) {
      let j = i, sx = P[i][1], sy = P[i][2], n = 1;
      while (j + 1 < P.length && dist(sx / n, sy / n, P[j + 1][1], P[j + 1][2]) < 200) { j++; n++; sx += P[j][1]; sy += P[j][2]; }
      if (P[j][0] - P[i][0] >= 12e5) { V.push({ a: P[i][0], b: P[j][0], o: P[i][3], x: sx / n, y: sy / n, id: "", ty: "" }); used.fill(1, i, j + 1); i = j + 1; } else i++;
    }
    return [V, P.filter((_, k) => !used[k])];
  }
  function build(S) {
    const uniq = (L, k) => { const s = new Set; return L.filter(v => { const q = k(v); if (s.has(q)) return false; s.add(q); return true; }); };
    let V = uniq(S.visits, v => v.a + "," + v.x.toFixed(5)).sort((p, q) => p.a - q.a);
    const A = uniq(S.acts, v => v.a + "," + v.b).sort((p, q) => p.a - q.a);
    S.pts.sort((p, q) => p[0] - q[0]);
    let P = unspike(S.pts.filter((p, i, L) => !i || p[0] !== L[i - 1][0] || p[1] !== L[i - 1][1]));
    if (!V.length && !A.length && P.length) [V, P] = stays(P);
    const M = [], span = [...V.map(v => [v.a, v.b]), ...A.map(v => [v.a, v.b])].sort((p, q) => p[0] - q[0]);
    let k = 0;
    for (const c of A) {
      while (k < P.length && P[k][0] <= c.a) k++;
      const l = [...c.p]; let j = k;
      while (j < P.length && P[j][0] < c.b) { if (c.m !== "air") l.push(P[j][1], P[j][2]); j++; }
      l.push(...c.q);
      const L = len(l); if (L < 30 && c.d < 30) continue;
      // 기록된 거리가 직선거리보다 짧으면 잘못 적힌 값으로 본다
      M.push({ a: c.a, b: c.b, o: c.o, m: c.m, d: c.d >= 0.9 * dist(...c.p, ...c.q) && c.d > 0 ? c.d : L, p: thin(l, 12) });
    }
    // 어느 방문·이동에도 속하지 않은 점들은 '알 수 없는 이동'으로 잇는다
    let run = [], w = 0, far = -1;
    const close = () => { if (run.length > 1) { const l = run.flatMap(p => [p[1], p[2]]), L = len(l); if (L > 300) M.push({ a: run[0][0], b: run[run.length - 1][0], o: run[0][3], m: "etc", d: L, p: thin(l, 12) }); } run = []; };
    for (const p of P) {
      while (w < span.length && span[w][0] <= p[0]) { far = Math.max(far, span[w][1]); w++; }
      if (far >= p[0]) { close(); continue; }
      if (run.length && p[0] - run[run.length - 1][0] > 36e5) close();
      run.push(p);
    }
    close();
    M.sort((p, q) => p.a - q.a);
    // 끊긴 구간: 앞 기록이 끝난 곳과 다음 기록이 시작된 곳이 1km 넘게 떨어진 때
    const all = [...V.map(v => ({ a: v.a, b: v.b, o: v.o, s: [v.x, v.y], e: [v.x, v.y] })), ...M.map(m => ({ a: m.a, b: m.b, o: m.o, s: m.p.slice(0, 2), e: m.p.slice(-2) }))].sort((p, q) => p.a - q.a || p.b - q.b);
    for (let i = 1, h = all[0]; i < all.length; i++) {
      const c = all[i], g = dist(...h.e, ...c.s);
      if (c.a >= h.b - 6e4 && g > 1000) M.push({ a: h.b, b: c.a, o: h.o, m: "gap", d: g, p: [...h.e, ...c.s] });
      if (c.b >= h.b) h = c;
    }
    M.sort((p, q) => p.a - q.a);
    const r5 = v => Math.round(v * 1e5) / 1e5;
    for (const m of M) { m.p = m.p.map(r5); m.d = Math.round(m.d); }
    for (const v of V) { v.x = r5(v.x); v.y = r5(v.y); }
    const kinds = Object.keys(S.fmt);
    return { v: 1, format: kinds.includes("semanticSegments") ? "android" : kinds.includes("array") ? "iphone" : kinds.includes("timelineObjects") ? "takeout" : kinds.includes("locations") ? "records" : "unknown",
      moves: M, visits: V, home: S.home, work: S.work, count: { items: S.n, odd: S.odd, visits: V.length, moves: M.length, points: S.pts.length } };
  }

  /* ── 5. 밖에서 부르는 함수 ── */
  async function parseStreams(files, progress) { // files: [{size, stream()}]
    const C = collector(), total = files.reduce((s, f) => s + f.size, 0) || 1; let done = 0;
    for (const f of files) {
      const sc = new Scanner(C.items, C.profile), rd = f.stream().getReader();
      for (;;) { const { value, done: end } = await rd.read(); if (end) break; sc.push(value); done += value.length; progress && progress(Math.min(1, done / total)); }
      sc.end();
    }
    if (!C.S.n) throw new Error("none");
    const out = build(C.S);
    if (!out.visits.length && !out.moves.length) throw new Error("none");
    return out;
  }
  const api = { parseStreams, dist, len };
  root.TimelineParser = api;
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof WorkerGlobalScope !== "undefined" && root instanceof WorkerGlobalScope)
    root.onmessage = async e => {
      let last = 0;
      try { const r = await parseStreams(e.data, p => { if (p - last > .01 || p === 1) { last = p; root.postMessage({ p }); } }); root.postMessage({ r }); }
      catch (x) { root.postMessage({ e: String(x && x.message || x) }); }
    };
})(typeof self !== "undefined" ? self : globalThis);
