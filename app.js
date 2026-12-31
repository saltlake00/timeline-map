"use strict";
{
  const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cv = $("cv"), g = cv.getContext("2d"), fmt = n => Math.round(n).toLocaleString("ko-KR"), km = d => d >= 1e5 ? fmt(d / 1000) : d >= 9950 ? fmt(d / 1000) : (Math.round(d / 100) / 10).toLocaleString("ko-KR");
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("tl:" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("tl:" + k, JSON.stringify(v)); } catch {} } };
  // 카카오톡 안의 브라우저는 blob 내려받기를 조용히 무시하므로, 공유 창을 쓰거나 크롬·사파리로 내보낸다
  const KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
  const outside = () => { const u = new URL(location.href); u.searchParams.set("lang", LANG); return `<a class="out" href="kakaotalk://web/openExternal?url=${encodeURIComponent(u.href)}">${tr("크롬·사파리로 열기", "Open in Chrome or Safari")}</a>`; };
  const kakaoFail = n => { n.classList.add("must"); n.innerHTML = `${tr("카카오톡 안에서는 저장되지 않아요. 크롬이나 사파리로 연 다음 타임라인 파일을 다시 넣어 주세요.", "KakaoTalk's browser can't save this. Open the page in Chrome or Safari, then add your Timeline file again.")} ${outside()}`; };
  const dl = { async save({ filename, data }) { if (KAKAO) { const f = new File([data], filename, { type: data.type.split(";")[0] }); if (!navigator.canShare || !navigator.canShare({ files: [f] })) throw new Error("kakao"); try { await navigator.share({ files: [f] }); } catch (e) { throw e.name === "AbortError" ? e : new Error("kakao"); } return; } const u = URL.createObjectURL(data), a = document.createElement("a"); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); } };
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  let dataId = 0, lastErr = "", drawMs = 0, G, data, Y, demo = true, sel = null, tab = "year", C, names = store.get("names", {}), seed = store.get("seed", 0) || Math.random(), saved = false, clip = null, clipUrl = "", err = "", openP = null;
  store.set("seed", seed);
  let opt = { hide: false, been: true, ...store.get("opt", {}) };
  let W = 0, H = 0, dpr = 1, view = { cx: .8735, cy: .3925, s: 3e4 }, base = null, dirty = true, raf = 0, labels = [], anim = null, play = null;
  const MN = EN ? { walk: "Walking", bike: "Bike", car: "Car", bus: "Bus", metro: "Subway", train: "Train", air: "Plane", ship: "Boat", etc: "Unknown" } : { walk: "걷기", bike: "자전거", car: "자동차", bus: "버스", metro: "지하철", train: "기차", air: "비행기", ship: "배", etc: "알 수 없음" };
  const dd = d => { const x = TL.dateOf(d); return EN ? `${MON[x.m - 1]} ${x.d}` : `${x.m}월 ${x.d}일`; }, ddw = d => { const w = TL.dateOf(d).w; return EN ? `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]["일월화수목금토".indexOf(w)]}, ${dd(d)}` : dd(d) + ` ${w}요일`; }, dotf = x => EN ? `${MON[x.m - 1]} ${x.d}` : x.m + "." + x.d;
  const label = p => names[p.k] || p.nm || (p.ty === "HOME" ? tr("집", "Home") : p.ty === "WORK" ? tr("직장", "Work") : "");
  const hrs = h => h >= 48 ? fmt(h / 24) + tr("일", " days") : h >= 1 ? fmt(h) + tr("시간", " hr") : Math.max(1, Math.round(h * 60)) + tr("분", " min");

  /* ── 저장: 이 기기의 브라우저 안에만 ── */
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open("timeline-map", 1); r.onupgradeneeded = () => r.result.createObjectStore("d"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
  const box = async (mode, f) => { const db = await idb(); try { return await new Promise((ok, no) => { const t = db.transaction("d", mode), q = f(t.objectStore("d")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };

  /* ── 화면 ── */
  const V = (w, h, c = view) => ({ x: c.cx - w / 2 / c.s, y: c.cy - h / 2 / c.s, s: c.s, w, h });
  function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2.5, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); base = null; ask(); }
  const ask = () => { dirty = true; if (!raf) raf = requestAnimationFrame(frame); };
  const inSel = m => !sel || (m.a >= sel.a && m.b <= sel.b);
  const ring = new Map, circle = h => { let c = ring.get(h.x + "," + h.y); if (!c) { const per = 1 / (40075016 * Math.cos(h.y * Math.PI / 180)), a = seed * 6.283, o = (300 + 400 * ((seed * 97) % 1)) * per; ring.set(h.x + "," + h.y, c = { x: TL.mx(h.x) + Math.cos(a) * o, y: TL.my(h.y) + Math.sin(a) * o, r: 1500 * per }); } return c; };
  // 이사했을 수 있으니 이동마다 그 무렵의 집을 기준으로 가린다
  const track = L => { const S = new Set; for (const m of L) { if (!m.g) { const h = data.homeAt(m.dy); TL.track(m, h ? circle(h) : null); } if (m.hc) S.add(m.hc); } return [...S]; };
  const inHide = (x, y) => (Y.hides || []).some(c => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r ** 2), hidden = p => inHide(TL.mx(p.x), TL.my(p.y));
  function retrack() { const c = track(Y.moves); Y.hides = opt.hide ? c : []; base = null; }

  function makeBase(w, h, c, d, L, been) { // 화면보다 넓게 그려 두고 옮겨 쓴다
    const pad = .35, bw = Math.ceil(w * (1 + 2 * pad)), bh = Math.ceil(h * (1 + 2 * pad)), k = document.createElement("canvas"); k.width = bw * d; k.height = bh * d;
    const q = k.getContext("2d"), v = V(bw, bh, c); q.scale(d, d); TL.base(q, G, v, C, been);
    return { k, q, v, c: { ...c }, bw, bh, w, h, n: 0 };
  }
  const covers = (b, c, w, h) => { const r = c.s / b.c.s, dx = Math.abs(c.cx - b.c.cx) * c.s, dy = Math.abs(c.cy - b.c.cy) * c.s; return r > .78 && r < 1.35 && b.w === w && b.h === h && dx + w / 2 <= b.bw * r / 2 && dy + h / 2 <= b.bh * r / 2; };
  const blit = (ctx, b, c, w, h) => { const r = c.s / b.c.s; ctx.fillStyle = C.sea; ctx.fillRect(0, 0, w, h); ctx.drawImage(b.k, w / 2 + (b.c.cx - c.cx) * c.s - b.bw * r / 2, h / 2 + (b.c.cy - c.cy) * c.s - b.bh * r / 2, b.bw * r, b.bh * r); };
  const lineW = s => Math.max(1.5, Math.min(3.4, 1.4 + Math.log2(s / 3e4) * .3));

  let settle = 0;
  function frame(t) {
    raf = 0; if (!G || !W) return;
    if (anim) { const u = Math.min(1, (t - anim.t) / anim.d), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; view = { cx: anim.a.cx + (anim.b.cx - anim.a.cx) * e, cy: anim.a.cy + (anim.b.cy - anim.a.cy) * e, s: Math.exp(Math.log(anim.a.s) + (Math.log(anim.b.s) - Math.log(anim.a.s)) * e) }; if (u >= 1) anim = null; ask(); }
    if (play) return playFrame(t);
    const moving = anim || drag.size;
    if (!base || !covers(base, view, W, H) || (!moving && Math.abs(base.c.s / view.s - 1) > .002)) {
      base = makeBase(W, H, view, dpr, null, Y && opt.been && view.s < 9e5 ? Y.sgg : null);
      if (Y) { const v = base.v, w = lineW(view.s); if (sel) { TL.tracks(base.q, Y.moves.filter(m => !inSel(m)), v, { c: C.soft, a: .16, w: w * .8, hide: opt.hide }); TL.tracks(base.q, Y.moves.filter(inSel), v, { c: C.route, a: .85, w: w * 1.25, hide: opt.hide }); } else TL.tracks(base.q, Y.moves, v, { c: C.route, a: Math.max(.2, (Y.moves.length > 400 ? .5 : .75) - Math.max(0, Math.log2(view.s / 1e6)) * .07), w, hide: opt.hide }); }
      labels = null;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); blit(g, base, view, W, H);
    const v = V(W, H);
    if (!labels || !moving) labels = TL.pickLabels(G, v, [[0, 0, 150, 66], [W - 60, 0, W, 112], ...dots(v, false)]);
    TL.labels(g, labels, v, C); if (Y) dots(v, true);
  }
  let hits = [];
  function dots(v, draw) { // 머문 곳
    if (!Y) return []; const out = [], show = sel ? Y.selPlaces : Y.places, z = v.s / 1e5; if (draw) hits = [];
    const lim = z < 2 ? 40 : 400; let n = 0;
    for (const q of show) {
      if (n >= lim) break; const p = q.p, X = (TL.mx(p.x) - v.x) * v.s, Y2 = (TL.my(p.y) - v.y) * v.s; if (X < -20 || X > v.w + 20 || Y2 < -20 || Y2 > v.h + 20 || hidden(p)) continue; n++;
      const r = Math.min(q === Y.places[0] ? 7 : z < 1 ? 3.4 : z < 6 ? 5 : 8, 2.2 + Math.sqrt(q.h) * (z < 1 ? .06 : .2)), t = label(p), show2 = t && (z > 6 || q === Y.places[0] || names[p.k]);
      if (draw) { hits.push([X, Y2, r, q]); const top = q === Y.places[0]; g.beginPath(); g.arc(X, Y2, r + 1.5, 0, 7); g.fillStyle = C.land; g.fill(); g.beginPath(); g.arc(X, Y2, r, 0, 7); g.fillStyle = C.ink; g.fill(); if (top) { g.beginPath(); g.arc(X, Y2, r * .42, 0, 7); g.fillStyle = C.land; g.fill(); } if (show2) TL.text(g, t, X, Y2 - r - 11, 15, C.ink, C.land); }
      else { out.push([X - r, Y2 - r, X + r, Y2 + r]); if (show2) out.push([X - t.length * 9, Y2 - r - 22, X + t.length * 9, Y2 + r]); }
    }
    return out;
  }
  function fitBox(b, w = W, h = H, pad = [76, 34, 30, 34], minKm = 1.2) { // pad 위 오른 아래 왼
    const min = minKm / 32000, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, bw = Math.max(b[2] - b[0], min), bh = Math.max(b[3] - b[1], min), aw = Math.max(60, w - pad[1] - pad[3]), ah = Math.max(60, h - pad[0] - pad[2]), s = Math.min(aw / bw, ah / bh);
    return { cx: cx + (pad[1] - pad[3]) / 2 / s, cy: cy - (pad[0] - pad[2]) / 2 / s, s };
  }
  const bbox = L => { const b = [9, 9, -9, -9]; for (const m of L) { const q = m.bb; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); } return b; };
  const pbox = L => { const b = [9, 9, -9, -9]; for (const q of L) { const x = TL.mx(q.p.x), y = TL.my(q.p.y); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
  function fly(to) { if (still.matches) { view = to; ask(); return; } anim = { a: view, b: to, t: performance.now(), d: 650 }; ask(); }
  function fit(now) { if (!Y) return; const L = sel ? Y.moves.filter(inSel) : Y.moves, P = sel ? Y.selPlaces : Y.places; const b = L.length ? bbox(L) : P.length ? pbox(P) : null; if (!b) return; const to = fitBox(b); now ? (view = to, ask()) : fly(to); }

  /* ── 손가락과 마우스 ── */
  const drag = new Map; let moved = 0, tapT = 0;
  const zoomAt = (x, y, k) => { const v = V(W, H), wx = v.x + x / v.s, wy = v.y + y / v.s, s = Math.max(W / 1.2, Math.min(6e7, view.s * k)); view = { s, cx: wx - (x - W / 2) / s, cy: wy - (y - H / 2) / s }; ask(); };
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", e => { if (play) return; try { cv.setPointerCapture(e.pointerId); } catch {} drag.set(e.pointerId, pos(e)); anim = null; if (drag.size === 1) moved = 0; });
  cv.addEventListener("pointermove", e => {
    const a = drag.get(e.pointerId); if (!a) return; const p = pos(e);
    if (drag.size === 1) { view = { ...view, cx: view.cx - (p[0] - a[0]) / view.s, cy: view.cy - (p[1] - a[1]) / view.s }; moved += Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]); }
    else { const o = [...drag].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(p[0] - o[0], p[1] - o[1]); view = { ...view, cx: view.cx - (p[0] - a[0]) / 2 / view.s, cy: view.cy - (p[1] - a[1]) / 2 / view.s }; if (d0 > 8) zoomAt((p[0] + o[0]) / 2, (p[1] + o[1]) / 2, d1 / d0); moved = 99; }
    drag.set(e.pointerId, p); ask();
  });
  const up = e => { if (!drag.delete(e.pointerId)) return; if (!drag.size) { ask(); if (e.type === "pointerup" && moved < 8) tap(pos(e)); } };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); if (!play) { anim = null; zoomAt(...pos(e), Math.exp(-e.deltaY * .0016)); } }, { passive: false });
  function tap([x, y]) {
    const now = performance.now(); if (now - tapT < 320) { zoomAt(x, y, 2); tapT = 0; return; } tapT = now;
    let b = null, q = 26; for (const h of hits) { const d = Math.hypot(h[0] - x, h[1] - y) - h[2]; if (d < q) { q = d; b = h[3]; } }
    b ? card(b) : hideCard();
  }
  const hideCard = () => { $("card").hidden = true; $("chip").hidden = !sel; };
  function card(q) { const p = q.p, w = G.where(p.x, p.y), n = label(p); $("card").innerHTML = `<b>${esc(n || w.name)}</b>${n ? esc(w.name) + "<br>" : ""}${tr(`${fmt(q.n)}번, 모두 ${hrs(q.h)}`, `${plu(q.n, "visit")}, ${hrs(q.h)} in total`)}<button class="x" aria-label="${tr("닫기", "Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`; $("card").hidden = false; $("chip").hidden = true; $("card").querySelector(".x").onclick = hideCard; }
  $("zin").onclick = () => fly({ ...view, s: Math.min(6e7, view.s * 2) }); $("zout").onclick = () => fly({ ...view, s: Math.max(W / 1.2, view.s / 2) }); $("fit").onclick = () => fit();

  /* ── 고르기: 날, 달, 여행 ── */
  function pick(s, go = true) {
    if (play) stop(); sel = s; base = null; hideCard();
    if (s) { const P = new Map; for (const v of Y.visits) if (v.b > s.a && v.a < s.b) { const p = P.get(v.pl) || { p: v.pl, n: 0, h: 0 }; p.n++; p.h += (Math.min(v.b, s.b) - Math.max(v.a, s.a)) / 36e5; P.set(v.pl, p); } Y.selPlaces = [...P.values()].sort((a, b) => b.h - a.h); $("chip").innerHTML = `${esc(s.t)}<svg viewBox="0 0 24 24" aria-label="${tr("고르기 풀기", "Clear selection")}"><path d="M7 7l10 10M17 7L7 17"/></svg>`; }
    head(); ask(); if (go) fit();
  }
  $("chip").onclick = () => { pick(null); body(); };
  const range = (d0, d1, o = null) => { const f = [...Y.moves, ...Y.visits], a = f.filter(x => (x.dy ?? x.d0) >= d0 && (x.dy ?? x.d0) <= d1), off = o ?? (a[0] ? a[0].o : 540); return { a: d0 * 864e5 - off * 6e4, b: (d1 + 1) * 864e5 - off * 6e4 }; };
  // 하루는 그날 시작한 이동으로 잡는다
  const pickDay = d => { const r = range(d, d), L = Y.moves.filter(m => m.dy === d); if (L.length) { r.a = Math.min(r.a, L[0].a); r.b = Math.max(r.b, ...L.map(m => m.b)); } pick({ ...r, t: ddw(d), day: d }); body(true); };
  const pickMonth = m => { const a = TL.idx(Y.y, m, 1), b = TL.idx(Y.y, m + 1, 1) - 1; sel && sel.mon === m ? pick(null) : pick({ ...range(a, b), t: tr(m + "월", MON[m - 1]), mon: m }); body(); };

  /* ── 글과 목록 ── */
  function head() {
    const many = data.years.length > 1, dot = d => { const x = TL.dateOf(d); return dotf(x); };
    $("ttl").textContent = Y.y; $("yc").toggleAttribute("hidden", !many); $("ys").hidden = !many; if (many) { $("ys").innerHTML = [...data.years].reverse().map(y => `<option${y === Y.y ? " selected" : ""}>${y}</option>`).join(""); $("ys").value = Y.y; }
    $("sub").textContent = demo ? SAMPLE : `${dot(Y.a + Y.first)} – ${dot(Y.a + Y.last)}`;
  }
  $("ys").onchange = e => setYear(+e.target.value);
  $("mo").innerHTML = Array.from({ length: 12 }, (_, i) => `<li>${i + 1}</li>`).join("");
  // 안드로이드 크롬은 모르는 확장자가 하나라도 섞이면 거르기를 통째로 끄므로 형식 이름만 준다. 한 개만 고르게 해야 누르자마자 열린다
  const JSONS = /Android/.test(navigator.userAgent) ? "application/json" : "application/json,.json";
  const opener = (t, two) => `<label class="cta ${two === 1 ? "two" : ""}">${t}<input type="file" class="pick" accept="${JSONS}"></label>`;
  const anyFile = `<label class="alt">${tr("파일이 안 보이거나 여러 개예요", "I can't see my file, or I have several")}<input type="file" class="pick" multiple></label>`;
  // 탭 위 고정 자리. 분석 내용을 스크롤하거나 탭을 바꿔도 파일 넣기와 정산 이미지는 늘 보인다.
  // 붉은 칸은 하나만 둔다: 예시일 때는 파일 넣기, 내 기록일 때는 정산 이미지
  const TOUCH = matchMedia("(pointer:coarse)").matches; let actFor = null;
  function actions() {
    if (actFor === demo) return; actFor = demo;
    const ico = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
    const file = `<label class="drop ${demo ? "" : "next line"}">${ico("M12 16V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4")}<b>${demo ? tr("내 타임라인 파일 넣기", "Add my Timeline file") : tr("다른 파일 열기", "Open another file")}</b>${demo ? `<span>${TOUCH ? tr("휴대폰에서 내보낸 json 파일 고르기", "Choose the json file from your phone") : tr("눌러서 고르거나 끌어다 놓으세요", "Click to choose, or drag it here")}</span>` : ""}<input type="file" class="pick" accept="${JSONS}"></label>`;
    const img = `<button class="drop ${demo ? "next" : ""}" data-poster>${ico("M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l5-5 4 4 2-2 5 5M15.5 8.5h.01")}<b>${tr("정산 이미지 만들기", "Make a recap image")}</b>${demo ? "" : `<span>${tr("한 해를 이미지 한 장으로 저장해요", "Save your year as one image")}</span>`}</button>`;
    $("act").innerHTML = demo ? `<h1>${tr("한 해 동안 다닌 길을 지도 한 장으로", "A year of your routes on one map")}</h1><div class="acts">${file}${img}</div><div class="help"><button class="alt" data-how>${tr("파일 만드는 법", "How to get the file")}</button>${anyFile}</div>` : `<div class="acts">${img}${file}</div>`;
  }
  function body(top) {
    actions();
    document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === tab));
    const e = err ? `<p class="err" role="alert">${esc(err)}</p>` : "";
    const d = demo && tab === "year" && !sel ? `<div id="hello"><p>${tr("구글지도 타임라인 파일을 열면 바로 그려져요. 파일은 이 기기 안에서만 읽고 어디로도 보내지 않아요.", "Open your Google Maps Timeline file and the map draws itself. The file is read only on this device and never sent anywhere.")}</p>${KAKAO ? `<p>${tr("카카오톡 안에서는 이미지와 영상이 저장되지 않을 수 있어요. 파일을 넣기 전에 크롬이나 사파리로 열어 주세요.", "Images and videos may not save inside KakaoTalk. Open this page in Chrome or Safari before you add your file.")} ${outside()}</p>` : ""}</div>` : "";
    $("body").innerHTML = tab === "file" ? e + fileTab() : e + d + (sel && sel.day && tab === "year" ? dayView(sel.day) : { year: yearTab, titles: titleTab, trips: tripTab, places: placeTab }[tab]());
    if (top) $("body").scrollTop = 0;
  }
  // 한국 기록이 없으면 시군구 대신 다닌 도시를 센다
  const spotCount = A => A.sgg.size ? [A.sgg.size, "개 시군구", "곳", "들른 시군구", "district"] : [A.towns.size, "개 도시", "곳", "들른 도시", A.towns.size === 1 ? "city" : "cities"];
  const spotUnit = A => { const q = spotCount(A); return tr(q[1], " " + (q[4] === "district" && q[0] !== 1 ? "districts" : q[4])); };
  function yearTab() {
    const max = Math.max(...Y.km), lv = d => { const v = Y.km[d]; return v < 100 ? 0 : 18 + 82 * Math.sqrt(v / max); };
    const F = [[fmt(spotCount(Y)[0]), spotUnit(Y)], Y.abroad.size ? [Y.abroad.size, tr("개국", Y.abroad.size === 1 ? " country" : " countries")] : [fmt(Y.trips.length), tr("번 여행", " trips")], [fmt(Y.nights), tr("박", " nights away")]];
    let s = `${demo ? '<span class="tag">' + SAMPLE + '</span>' : ""}<p class="big">${fmt(Y.total / 1000)}<small>km</small></p><div class="fig">${F.map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join("")}</div>${head1()}<h2>${tr("날마다 움직인 거리", "Distance by day")}</h2><p class="hint">${tr("진할수록 멀리 다닌 날이에요. 날을 누르면 그날 길이 보여요.", "Darker days went farther. Tap a day to see its route.")}</p>`;
    for (let m = 1; m <= 12; m++) { const a = TL.idx(Y.y, m, 1) - Y.a, n = TL.idx(Y.y, m + 1, 1) - Y.a - a; s += `<div class="mon ${sel && sel.mon === m ? "on" : ""}"><button data-m="${m}">${tr(m + "월", MON[m - 1])}</button><div class="days" data-a="${a}" data-n="${n}">`; for (let i = 0; i < 31; i++) s += i >= n ? '<i class="out"></i>' : !Y.has[a + i] ? '<i class="no"></i>' : lv(a + i) ? `<i style="background:color-mix(in srgb,var(--route) ${lv(a + i).toFixed(0)}%,var(--rule))"></i>` : "<i></i>"; s += `</div><button class="km" data-m="${m}">${Y.mon[m - 1] >= 500 ? fmt(Y.mon[m - 1] / 1000) + "km" : "–"}</button></div>`; }
    const M = Object.entries(Y.mode).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 500), mm = M.length ? M[0][1] : 1;
    s += `<h2>${tr("무엇을 타고", "How you got around")}</h2><ul class="modes">${M.map(([k, v]) => `<li>${MN[k]}<span><i style="width:${(100 * v / mm).toFixed(1)}%"></i></span><span class="km">${km(v)}km</span></li>`).join("")}</ul><h2>${tr("기억할 만한 날", "Days to remember")}</h2><ul class="rows">`;
    const R = (t, sub, v, d) => `<li><button class="row" data-d="${d}"><b>${t}</b><span class="km">${v}</span><span>${esc(sub)}</span></button></li>`;
    if (Y.total) s += R(tr("가장 많이 움직인 날", "Farthest day"), ddw(Y.maxDay), km(Y.km[Y.maxDay - Y.a]) + "km", Y.maxDay);
    if (Y.far) s += R(tr("집에서 가장 먼 곳", "Farthest from home"), `${Y.far.w.area}, ${dd(Math.max(Y.a, Y.far.v.d0))}`, km(Y.far.d) + "km", Math.max(Y.a, Y.far.v.d0));
    if (Y.walk[Y.maxWalk - Y.a] > 500) s += R(tr("가장 많이 걸은 날", "Most walking"), ddw(Y.maxWalk), km(Y.walk[Y.maxWalk - Y.a]) + "km", Y.maxWalk);
    const miss = Y.last - Y.first + 1 - Y.days;
    return s + `</ul>` + (miss > 0 ? `<p class="small">${tr(`그 사이 기록이 없는 날이 ${miss}일 있어요.`, `${plu(miss, "day")} in between ${miss === 1 ? "has" : "have"} no record.`)}</p>` : "");
  }
  function dayView(d) {
    const s = d * 864e5, L = [...Y.visits.filter(v => v.d0 <= d && v.d1 >= d).map(v => ({ t: v.a, v })), ...Y.moves.filter(m => m.dy === d).map(m => ({ t: m.a, m }))].sort((a, b) => a.t - b.t);
    const svg = p => `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
    return `<div class="nav"><button data-step="-1" aria-label="${tr("앞날", "Previous day")}" ${d <= Y.a ? "disabled" : ""}>${svg("M15 5l-7 7 7 7")}</button><h2>${ddw(d)}</h2><button data-step="1" aria-label="${tr("다음 날", "Next day")}" ${d >= Y.b ? "disabled" : ""}>${svg("M9 5l7 7-7 7")}</button></div><p class="hint" style="text-align:center">${tr(`${km(Y.km[d - Y.a])}km 움직였어요`, `You traveled ${km(Y.km[d - Y.a])}km`)}</p>` +
      (L.length ? `<ol class="stops">${L.map(({ v, m }) => { if (m) { const min = Math.round((m.b - m.a) / 6e4); return `<li class="mv"><time>${TL.hm(m.a, m.o)}</time><i></i><span>${m.m === "gap" ? tr("기록이 끊긴 구간, 직선으로 ", "Gap in the record, straight line ") : MN[m.m] + " "}${km(m.d)}km${m.m === "gap" ? "" : ", " + (min >= 60 ? Math.floor(min / 60) + tr("시간 ", " hr ") + (min % 60 ? min % 60 + tr("분", " min") : "") : min + tr("분", " min"))}</span></li>`; } const w = G.where(v.x, v.y), n = label(v.pl); return `<li><time>${v.d0 < d ? "" : TL.hm(v.a, v.o)}</time><i></i><span>${n ? `<b>${esc(n)}</b> ` : ""}${esc(w.name)}</span></li>`; }).join("")}</ol>` : `<p>${tr("이날은 기록이 없어요.", "No record for this day.")}</p>`) + `<div class="tools"><button data-back>${tr("한 해로 돌아가기", "Back to the year")}</button></div>`;
  }
  /* ── 칭호 ── */
  let kind = "", tc = {}; const picks = store.get("titles", {}), wide = () => po.scope === "all" && data.years.length > 1;
  function titles(w = wide()) { // 받은 칭호와 지금 고른 것
    const k = data.id + (w ? "all" : "-" + Y.y); if (tc.k !== k) { const F = TL.facts(data, G, w ? whole().list : [Y]); tc = { k, F, ...TL.titles(F) }; }
    return { ...tc, cur: tc.got.find(t => t.id === picks[w ? "all" : Y.y]) || tc.got[0], key: w ? "all" : Y.y, name: w ? `${data.years[0]}–${data.years[data.years.length - 1]}` : Y.y };
  }
  const head1 = () => { if (!Y.moves.length) return ""; const t = titles(false); return `<button class="tt" data-go="titles"><span>${t.name} ${tr("칭호", "title")}</span><b>${esc(t.cur.n)}</b><span>${esc(t.cur.l)}</span><span class="gr">${grade(t.cur)}</span></button>`; };
  function titleTab() {
    if (!Y.moves.length) return tr("<h2>칭호</h2><p>이동 기록이 있어야 칭호를 고를 수 있어요.</p>", "<h2>Titles</h2><p>Titles need some recorded movement.</p>");
    const T = titles(), F = T.F, has = TL.KINDS.filter(k => T.got.some(t => t.c === k)); if (!has.includes(kind)) kind = "";
    const tops = T.got.filter(t => t.top), L = tops.filter(t => !kind || t.c === kind), dom = F.dom / F.q, on = T.cur.rid;
    return `${demo ? '<span class="tag">' + SAMPLE + '</span>' : ""}<div class="tt" style="padding-bottom:14px"><span>${T.name} ${tr("칭호", "title")}</span><b>${esc(T.cur.n)}</b><span>${esc(T.cur.l)}</span><span class="gr">${grade(T.cur)}</span></div><button class="cta" data-tcard style="width:100%">${tr("칭호 카드 만들기", "Make a title card")}</button><details class="faq" style="border:0"><summary>${tr("왜 이 칭호예요?", "Why this title?")}</summary>${why(T.cur)}</details>
      ${data.years.length > 1 ? `<div class="chips">${[["year", Y.y + tr("년", "")], ["all", tr("전체 기간", "All years")]].map(([k, n]) => `<button class="pill" data-ts="${k}" aria-pressed="${(k === "all") === wide()}">${n}</button>`).join("")}</div>` : ""}
      <h2>${tr(`받은 칭호 ${T.got.length}개`, `${plu(T.got.length, "title")} earned`)}</h2><p class="hint">${tr("기준마다 넘긴 단계의 칭호를 모두 드려요. 대표는 통계로 드문 것부터예요. 20% 이하인 칭호가 먼저고, 비율 자료가 없는 칭호는 3단계부터 그다음이에요.", "You get a title for every level you pass. The main one is the rarest by published statistics. Titles held by 20% or fewer come first, then titles without statistics from level 3 up.")}</p><div class="chips" id="kinds">${["", ...has].map(k => `<button class="pill" data-kind="${k}" aria-pressed="${kind === k}">${k || tr("전체", "All")}</button>`).join("")}</div>
      <ul class="rows">${L.map(t => `<li><button class="pk" data-title="${t.id}" aria-pressed="${t.rid === on}"><i></i><span><b>${esc(t.n)}</b><span>${esc(t.l)}${t.p ? tr(". 지역 이름이 들어가요", ". Shows a place name") : ""}</span><span class="gr">${grade(t)}${t.next ? tr(", 다음까지 ", ", next: ") + esc(t.next[1]) : ""}</span></span></button>${t.rid === on ? `<div class="wy">${why(t)}</div>` : ""}</li>`).join("")}</ul>
      ${T.near.length ? `<h2>${tr("아쉽게 놓친 칭호", "Almost earned")}</h2><ul class="rows">${T.near.map(t => `<li class="row"><b>${esc(t.n)}</b><span>${esc(t.u)}</span></li>`).join("")}</ul>` : ""}
      <h2>${tr("다른 기록과 견주면", "How it compares")}</h2><ul class="rows">${TL.versus(F).map(([n, r, x]) => `<li class="row"><b>${n}</b><span class="km">${x}</span><span>${r.n} ${fmt(r.km)}km</span></li>`).join("")}${F.days > 200 ? `<li class="row"><b>${tr(`국내여행 ${F.years > 1 ? "한 해 " + dom.toFixed(1) + "번꼴" : F.dom + "번"}`, F.years > 1 ? `About ${dom.toFixed(1)} domestic trips a year` : plu(F.dom, "domestic trip"))}</b><span class="km">${(dom / 6.5).toFixed(1)}${tr("배", "×")}</span><span>${tr("전국 평균 한 해 6.5번", "Korean average: 6.5 a year")}</span></li>` : ""}</ul>
      <p class="small">${tr("칭호는 이 기기에 있는 기록만 보고 정해요. 비율은 공개된 조사에서 가져온 값이고, 이 페이지를 쓰는 사람들끼리의 순위가 아니에요. 비율이 없는 칭호의 단계는 이 페이지가 정한 기준이에요.", "Titles are chosen only from the records on this device. Percentages come from published surveys and are not a ranking of people who use this page. Levels for titles without percentages are set by this page.")}</p><details class="faq"><summary>${tr("비교 자료 출처", "Sources")}</summary><p>${Object.values(TL.SHARE).map(r => `${r.n}: ${r.who} ${r.b} (${r.s})`).join("<br><br>")}</p><p>${Object.values(TL.REF).map(r => `${r.n} ${r.km ? fmt(r.km) + "km" : r.v}: ${r.s}`).join("<br>")}</p></details>`;
  }
  const grade = t => t.sh ? tr(`${t.sh.who} 중 ${t.sh.p}%`, `${t.sh.p}% of ${t.sh.who}`) : tr(`${t.of}단계 중 ${t.step}단계`, `Level ${t.step} of ${t.of}`);
  const why = t => { const now = titles().cur; return `<p>${esc(t.why)}${t.sh ? tr(` ${esc(t.sh.who)} 가운데 ${t.sh.p}%가 이 기준을 넘어요. 자료: ${esc(t.sh.s)}. 휴대폰 기록과 조사는 세는 방법이 달라 어림값이에요.`, ` ${t.sh.p}% of ${esc(t.sh.who)} pass this bar. Source: ${esc(t.sh.s)}. Phone records and surveys count differently, so this is an estimate.`) : t.note ? tr(` ${esc(t.note.who)} 가운데 ${t.note.p}%쯤이 한 해에 비행기를 타요. 자료: ${esc(t.note.s)}. 한국 비율이 아니라서 대표를 고를 때는 쓰지 않아요.`, ` About ${t.note.p}% of ${esc(t.note.who)} fly in a given year. Source: ${esc(t.note.s)}. It is not used to pick your main title.`) : tr(" 단계는 이 페이지가 정한 기준이에요.", " The levels are set by this page.")}</p><ol class="ld">${t.all.map(([n, u, ok, id, pc]) => `<li class="${ok ? "ok" : ""}">${ok ? `<button data-title="${id}" aria-pressed="${id === now.id}">${esc(n)}</button>` : `<span>${esc(n)}</span>`}<em>${esc(u)}${/부터$/.test(u) ? "" : tr(" 이상", " or more")}${pc ? ", " + pc : ""}</em></li>`).join("")}</ol>`; };
  function tripTab() {
    if (!Y.trips.length) return tr("<h2>여행</h2><p>집에서 멀리 떨어져 있던 때를 찾지 못했어요.</p>", "<h2>Trips</h2><p>No time far from home was found.</p>");
    const when = t => t.d0 === t.d1 ? ddw(t.d0) : tr(`${dd(t.d0)}부터 ${dd(t.d1)}까지`, `${dd(t.d0)} – ${dd(t.d1)}`);
    return `<h2>${tr("여행과 먼 길", "Trips")}</h2><p class="hint">${tr("그 무렵 자던 곳에서 45km 넘게 떨어져 있던 때예요. 20km 넘는 곳에서 잔 날도 넣었어요.", "Times you were over 45km from where you usually slept, plus nights spent over 20km away.")}</p><ul class="rows">${Y.trips.map((t, i) => `<li><button class="row" data-trip="${i}"><b>${esc(t.name)}</b><span class="km">${km(t.km)}km</span><span>${when(t)}${t.n ? ", " + tr(t.n + "박", plu(t.n, "night")) : ""}</span></button></li>`).join("")}</ul>` + (Y.often.length ? `<p class="small">${tr(`${esc(Y.often.map(([n, c]) => `${n} ${c}번`).join(", "))}은 통근처럼 잦아서 뺐어요.`, `Left out because they are as frequent as a commute: ${esc(Y.often.map(([n, c]) => `${n} (${c})`).join("; "))}.`)}</p>` : "");
  }
  function placeTab() {
    const L = Y.places.slice(0, 25);
    let s = `<h2>${tr("오래 머문 곳", "Where you spent the most time")}</h2><p class="hint">${tr("파일에는 가게 이름이 없어서 동 이름으로 보여요. 이름은 직접 붙이실 수 있어요.", "The file has no business names, so places show by neighborhood. You can name them yourself.")}</p><ul class="rows">${L.map((q, i) => { const w = G.where(q.p.x, q.p.y), n = label(q.p); return `<li><button class="row" data-p="${i}" aria-expanded="${openP === i}"><b>${esc(n || w.name)}</b><span class="km">${hrs(q.h)}</span><span>${n ? esc(w.name) + ", " : ""}${tr(fmt(q.n) + "번", plu(q.n, "visit"))}</span></button>${openP === i ? `<div class="name"><input id="nm" maxlength="30" aria-label="${tr("장소 이름", "Place name")}" placeholder="${tr("장소 이름", "Place name")}" value="${esc(names[q.p.k] || "")}"><button data-save="${i}">${tr("붙이기", "Save")}</button></div><div class="tools"><a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${q.p.y},${q.p.x}${/^[\w-]+$/.test(q.p.id) ? "&query_place_id=" + q.p.id : ""}">${tr("구글지도에서 보기", "View in Google Maps")}</a></div>` : ""}</li>`; }).join("")}</ul>`;
    const by = new Map; for (const i of Y.sgg.keys()) { const d = G.sgg[i].sido; by.has(d) ? by.get(d).push(G.sgg[i].n) : by.set(d, [G.sgg[i].n]); }
    s += `<h2>${tr(`가 본 시군구 ${Y.sgg.size}곳`, `${plu(Y.sgg.size, "Korean district")} visited`)}</h2><p class="hint">${tr(`10분 넘게 머문 곳만 셌고, 지도에 노랗게 칠했어요. 전국은 ${G.sgg.length}곳이에요.`, `Cities, counties and districts where you stayed over 10 minutes, shaded on the map. Korea has ${G.sgg.length}.`)}</p>` + [...by].sort((a, b) => b[1].length - a[1].length).map(([d, l]) => `<div class="sido"><b>${G.sido[d].n} ${l.length}/${G.sgg.filter(x => x.sido === d).length}</b><span>${l.sort().join(", ")}</span></div>`).join("");
    if (Y.abroad.size) s += `<h2>${tr("가 본 나라", "Countries visited")}</h2><p>${[...Y.abroad.keys()].map(esc).join(", ")}</p>`;
    return s;
  }
  function fileTab() {
    const c = data.count, f = { android: tr("안드로이드 타임라인", "Android Timeline"), iphone: tr("아이폰 타임라인", "iPhone Timeline"), takeout: tr("예전 테이크아웃", "Older Takeout"), records: tr("예전 위치 기록", "Older location history") }[data.format] || "";
    const clipBox = clip ? `<video id="vv" controls playsinline loop muted src="${clipUrl}"></video><button class="cta" id="vs" style="width:100%">${tr("영상 저장하기", "Save video")} (${(clip.size / 1048576).toFixed(1)}MB)</button><p id="vn" class="small" role="status"></p>` : "";
    return `<h2>${tr("언어", "Language")}</h2><div class="chips">${[["", tr("기기 언어 따르기", "Same as device")], ["ko", "한국어"], ["en", "English"]].map(([k, n]) => `<button class="pill" data-lang="${k}" aria-pressed="${LANG_PICK === k}">${n}</button>`).join("")}</div><h2>${tr("이미지", "Image")}</h2><p class="hint">${tr("다닌 길과 거리를 한 장으로 정리해요.", "Your routes and distance on one page.")}</p><button class="cta" data-poster style="width:100%">${tr("정산 이미지 만들기", "Make a recap image")}</button>
      <h2>${tr("영상", "Video")}</h2><p class="hint">${tr("한 해를 움직이는 선으로 보여 주는 50초 안쪽의 세로 영상이에요. 만드는 동안 화면을 켜 두세요.", "A vertical video under 50 seconds that shows your year as a moving line. Keep the screen on while it is made.")}</p>${clipBox}<label class="set"><input type="checkbox" id="vh" checked>${tr("집 주변 가리기", "Hide the area around home")}</label><button class="cta two" id="vr" style="width:100%;margin-top:4px">${clip ? tr("영상 다시 만들기", "Make the video again") : tr("영상 만들기", "Make a video")}</button>
      <h2>${tr("지도에 보이는 것", "On the map")}</h2><label class="set"><input type="checkbox" id="oh" ${opt.hide ? "checked" : ""}>${tr("집 주변 1.5km 가리기", "Hide 1.5km around home")}</label><label class="set"><input type="checkbox" id="ob" ${opt.been ? "checked" : ""}>${tr("가 본 시군구 칠하기", "Shade districts you visited")}</label>
      <h2>${tr("내 기록", "My records")}</h2>` + (demo ? `<p class="hint">${tr("지금은 지어낸 예시가 보여요.", "You are looking at made-up sample data.")}</p>` : `<p class="hint">${saved ? tr("이 기기에 저장돼 있어요. 같은 앱이나 브라우저로 다시 열면 그대로 보여요.", "Saved on this device. Open this page again in the same browser and it will still be here.") : tr("이 기기에 저장하지 못했어요. 페이지를 닫으면 파일을 다시 여셔야 해요.", "It could not be saved on this device. If you close the page, you will need to open the file again.")}</p>`) + `<div class="two2">${opener(demo ? tr("타임라인 파일 열기", "Open my file") : tr("다른 파일 열기", "Open another file"), demo ? 0 : 1)}<button class="cta two" data-how>${tr("파일 만드는 법", "How to get the file")}</button></div>${anyFile}${demo ? "" : `<div class="tools" style="padding-top:10px"><button data-wipe>${tr("이 기기에서 기록 지우기", "Delete records from this device")}</button></div>`}
      <h2>${tr("개인정보", "Privacy")}</h2><p class="small">${tr("파일은 이 페이지 안에서만 읽어요. 서버로 보내지 않아서 페이지를 만든 사람도 볼 수 없어요. 배경 지도와 지명도 페이지에 들어 있어서 보시는 위치가 밖으로 나가지 않아요. ‘구글지도에서 보기’를 누르시면 그 위치가 구글에, ‘여행지 사진 찾기’에서 지역을 누르시면 그 지역 이름이 위키미디어 공용에 전해져요.", "Your file is read only inside this page. It is never sent to a server, so the person who made this page can't see it. The map and place names are part of the page too, so what you look at stays here. Two things go out, and only when you tap them: ‘View in Google Maps’ sends that location to Google, and choosing a place in ‘Find travel photos’ sends its name to Wikimedia Commons.")}</p>
      <h2>${tr("읽은 내용", "What was read")}</h2><p class="small" id="diag">${esc(EN ? `${f}, ${fmt(c.items)} items, ${fmt(c.visits)} visits, ${fmt(c.moves)} moves, ${fmt(c.points)} points, ${fmt(c.odd)} unreadable, ${data.years.join(", ")}, image ${drawMs || "–"}ms, web 1${lastErr ? ", error " + lastErr : ""}` : `${f}, 항목 ${fmt(c.items)}개, 방문 ${fmt(c.visits)}개, 이동 ${fmt(c.moves)}개, 위치 점 ${fmt(c.points)}개, 못 읽은 항목 ${fmt(c.odd)}개, ${data.years.join("·")}년, 이미지 ${drawMs || "–"}ms, 웹 1판${lastErr ? ", 오류 " + lastErr : ""}`)}</p><p class="small">${tr("지도가 이상할 때 이 줄을 알려 주시면 찾기 쉬워요. 위치는 들어 있지 않아요.", "If the map looks wrong, sharing this line helps find the cause. It contains no locations.")}</p>
      <p class="small">${tr("경계 자료: 통계청 SGIS(공공누리 제1유형), vuski/admdongkor(CC BY 4.0), Natural Earth. 단순하게 줄여서 썼어요. 글꼴: Pretendard.", "Borders: Statistics Korea SGIS (KOGL Type 1), vuski/admdongkor (CC BY 4.0), Natural Earth, all simplified. Font: Pretendard.")}</p>`;
  }
  $("tabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; tab = b.dataset.t; openP = null; if (!play) hideCard(); body(true); };
  $("act").onclick = e => { if (e.target.closest("[data-poster]")) openPoster(); else if (e.target.closest("[data-how]")) openHow(); };
  $("body").addEventListener("click", e => {
    const q = s => e.target.closest(s); let b;
    if (b = q("[data-m]")) pickMonth(+b.dataset.m);
    else if (b = q(".days")) { const r = b.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * 31); if (i >= 0 && i < +b.dataset.n) pickDay(Y.a + +b.dataset.a + i); }
    else if (b = q("[data-d]")) { tab = "year"; pickDay(+b.dataset.d); }
    else if (b = q("[data-step]")) pickDay(Math.max(Y.a, Math.min(Y.b, sel.day + +b.dataset.step)));
    else if (q("[data-back]")) { pick(null); body(true); }
    else if (b = q("[data-trip]")) { const t = Y.trips[+b.dataset.trip]; pick({ a: t.a - 6e4, b: t.b + 6e4, t: t.name }); }
    else if (b = q("[data-p]")) { const i = +b.dataset.p, p = Y.places[i]; openP = openP === i ? null : i; if (sel) pick(null, false); body(); if (openP === i) { fly({ cx: TL.mx(p.p.x), cy: TL.my(p.p.y), s: Math.max(view.s, 6e6) }); card(p); } }
    else if (b = q("[data-save]")) { const p = Y.places[+b.dataset.save].p, v = $("nm").value.trim(); v ? names[p.k] = v : delete names[p.k]; store.set("names", names); openP = null; body(); hideCard(); ask(); }
    else if (q("[data-wipe]")) wipe();
    else if (b = q("[data-lang]")) changeLang(b.dataset.lang);
    else if (b = q("[data-go]")) { tab = b.dataset.go; po.scope = "year"; body(true); }
    else if (q("[data-tcard]")) { po.style = "title"; openPoster(); }
    else if (b = q("[data-ts]")) { po.scope = b.dataset.ts; store.set("poster2", po); body(); }
    else if (b = q("[data-kind]")) { kind = b.dataset.kind; const x = $("kinds").scrollLeft; body(); $("kinds").scrollLeft = x; }
    else if (b = q("[data-title]")) { picks[titles().key] = b.dataset.title; store.set("titles", picks); const x = $("kinds").scrollLeft, y = $("body").scrollTop, r = b.getBoundingClientRect().top; body(); $("kinds").scrollLeft = x; $("body").scrollTop = y; const c = [...document.querySelectorAll("#body .rows [data-title]")].find(e => e.dataset.title === b.dataset.title); if (c && b.closest(".rows")) $("body").scrollTop += c.getBoundingClientRect().top - r; }
    else if (q("[data-poster]")) openPoster();
    else if (q("[data-how]")) openHow();
    else if (q("#vr")) record($("vh").checked);
    else if (q("#vs")) saveClip();
  });
  $("body").addEventListener("change", e => { if (e.target.id === "oh" || e.target.id === "ob") { opt = { ...opt, hide: $("oh").checked, been: $("ob").checked }; store.set("opt", opt); retrack(); ask(); } });
  document.addEventListener("change", e => { if (e.target.classList.contains("pick") && e.target.files.length) { const f = [...e.target.files]; load(f); } });
  const hasFile = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files"), canDrop = () => $("busy").hidden && ["pv", "gv", "rv"].every(i => $(i).hidden);
  let dragOff = 0; const dragging = on => { clearTimeout(dragOff); $("dz").hidden = !on; };
  addEventListener("dragover", e => { if (!hasFile(e)) return; e.preventDefault(); if (!canDrop()) { e.dataTransfer.dropEffect = "none"; return; } e.dataTransfer.dropEffect = "copy"; dragging(true); dragOff = setTimeout(() => dragging(false), 400); });
  addEventListener("drop", e => { if (!hasFile(e)) return; e.preventDefault(); dragging(false); const f = [...e.dataTransfer.files]; if (f.length && canDrop()) load(f); });
  $("more").onclick = () => { const b = $("app").classList.toggle("big"); $("mi").setAttribute("d", b ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"); $("more").setAttribute("aria-label", b ? tr("목록 보기", "Show the list") : tr("지도 크게 보기", "Enlarge the map")); };

  /* ── 파일 열기 ── */
  const WHY = EN ? { mem: "Reading stopped partway. Open this page in Chrome and choose the file again.", json: "The text in this file is damaged and could not be read.", cut: "The file is cut off partway. Export it from your phone again.", empty: "This does not look like a Timeline file. See ‘How to get the file’ and choose the json file you exported from your phone.", none: "This file has no movement records. Check that it is the Timeline json file exported from your phone." } : { mem: "파일을 읽다가 멈췄어요. 크롬에서 이 페이지를 열어 다시 골라 주세요.", json: "파일 안의 글자가 깨져 있어 읽지 못했어요.", cut: "파일이 중간에 끊겨 있어요. 휴대폰에서 다시 내보내 주세요.", empty: "타임라인 파일이 아닌 것 같아요. ‘파일 만드는 법’을 보고 휴대폰에서 내보낸 json 파일을 골라 주세요.", none: "이 파일에는 이동 기록이 없어요. 휴대폰에서 내보낸 타임라인 json 파일인지 봐 주세요." };
  function read(files, prog) {
    return new Promise((ok, no) => {
      const here = () => TimelineParser.parseStreams(files, prog).then(ok, no); let w;
      try { w = new Worker("parser.js"); } catch { return here(); }
      let on = false; const late = setTimeout(() => { if (!on) { w.terminate(); here(); } }, 9000); w.onmessage = e => { on = true; const m = e.data; if (m.p != null) prog(m.p); else { w.terminate(); m.r ? ok(m.r) : no(new Error(m.e)); } };
      w.onerror = e => { e.preventDefault(); clearTimeout(late); w.terminate(); on ? no(new Error("mem")) : here(); }; w.postMessage(files);
    });
  }
  async function load(files) {
    if (play) stop(); err = ""; $("how").hidden = true; $("busy").hidden = false; $("bp").value = 0; $("btxt").textContent = tr("파일을 읽고 있어요", "Reading your file");
    try {
      const r = await read(files, p => { $("bp").value = p; if (p >= 1) $("btxt").textContent = tr("길을 엮고 있어요", "Connecting your routes"); });
      const plain = { ...r }; use(r, false);
      try { await box("readwrite", s => s.put(JSON.stringify(plain, (k, v) => ["g", "h", "hc", "bb", "c", "pl", "d0", "d1", "dy"].includes(k) ? undefined : v), "data")); saved = true; } catch { saved = false; }
      tab = "year"; body(true);
    } catch (e) { err = WHY[e.message] || tr(`파일을 읽지 못했어요 (${e.message}).`, `The file could not be read (${e.message}).`); body(true); }
    $("busy").hidden = true;
  }
  async function wipe() { try { await box("readwrite", s => s.delete("data")); } catch {} names = {}; store.set("names", {}); clip = null; saved = false; await example(); }
  async function example() { const r = await fetch("example.json"), b = await r.blob(); use(await TimelineParser.parseStreams([b]), true); tab = "year"; body(true); }
  function use(r, isDemo) { data = r; tray = []; photo = null; credit = ""; recs = null; layer2 = null; demo = isDemo; $("app").classList.toggle("demo", isDemo); clip = null; all = null; ring.clear(); data.id = ++dataId; TL.dropLayer(); TL.prepare(data, G); const now = new Date().getFullYear(), y = data.years; setYear(y.includes(2026) ? 2026 : y.includes(now) ? now : y[y.length - 1]); }
  function setYear(y) { if (play) stop(); Y = TL.year(data, G, y); sel = null; openP = null; retrack(); hideCard(); head(); body(true); fit(true); bar(1000); plan = null; }

  /* ── 재생 ── */
  let plan = null; const DUR = 40, TAIL = 3.5, CARD = 3;
  function makePlan(w, h) {
    const n = Y.b - Y.a + 1, day = Array.from({ length: n }, () => []); Y.moves.forEach((m, i) => day[m.dy - Y.a].push(i));
    const far = new Uint8Array(n); for (const t of Y.trips) for (let d = Math.max(t.d0, Y.a); d <= Math.min(t.d1, Y.b); d++) far[d - Y.a] = 1;
    const wt = day.map((L, i) => i < Y.first || i > Y.last ? 0 : !L.length ? .12 : far[i] ? 1.4 + Math.min(3, Math.log1p(Y.km[i] / 5e4)) : .4), sum = wt.reduce((a, b) => a + b, 0) || 1, seg = [], ds = [0]; let t = 0;
    for (let i = 0; i < n; i++) { const L = day[i], q = L.map(j => Math.sqrt(Y.moves[j].d + 300)), s = q.reduce((a, b) => a + b, 0), len = wt[i] / sum * DUR; let u = t; L.forEach((j, k) => { const e = u + len * q[k] / s; seg.push([u, e, j]); u = e; }); t += len; ds.push(t); }
    // 카메라: 조금 앞뒤로 다닐 곳이 다 들어오게 잡고 부드럽게 이어 붙인다
    const N = DUR * 10, cam = []; let lo = 0; const all = Y.moves.length ? bbox(Y.moves) : pbox(Y.places), pad = [h * .27, w * .1, h * .1, w * .1];
    for (let i = 0; i <= N; i++) { const c = i / 10; while (lo < seg.length && seg[lo][1] < c - .7) lo++; const b = [9, 9, -9, -9]; let k = lo; for (; k < seg.length && seg[k][0] < c + 1.1; k++) { const q = Y.moves[seg[k][2]].bb; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); } cam.push(k > lo ? fitBox(b, w, h, pad, 22) : cam[i - 1] || fitBox(all, w, h, pad, 22)); }
    const S = 8, ker = []; for (let i = -3 * S; i <= 3 * S; i++) ker.push(Math.exp(-i * i / 2 / S / S));
    const sm = cam.map((_, i) => { let x = 0, y = 0, s = 0, q = 0; ker.forEach((v, j) => { const c = cam[Math.max(0, Math.min(N, i + j - 3 * S))]; x += c.cx * v; y += c.cy * v; s += Math.log(c.s) * v; q += v; }); return { cx: x / q, cy: y / q, l: s / q }; });
    const kmAt = [0]; seg.forEach(s => { const m = Y.moves[s[2]]; kmAt.push(kmAt[kmAt.length - 1] + (m.m === "gap" ? 0 : m.d)); });
    return { w, h, seg, ds, cam: sm, kmAt, all: fitBox(all, w, h, pad, 22) };
  }
  const mix = (a, b, u) => ({ cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, l: a.l + (b.l - a.l) * u }), ease = u => u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
  function scene(ctx, w, h, d, t, st, k) { // t 초의 장면. st = {b, n} 재사용할 바탕
    const P = plan, q = Math.min(t, DUR) * 10, i = Math.min(P.cam.length - 1, Math.floor(q)), j = Math.min(P.cam.length - 1, i + 1); let c = mix(P.cam[i], P.cam[j], q - i);
    if (t > DUR) c = mix(c, { ...P.all, l: Math.log(P.all.s) }, ease(Math.min(1, (t - DUR) / 1.6))); c.s = Math.exp(c.l);
    let lo = 0, hi = P.seg.length; while (lo < hi) { const m = lo + hi >> 1; P.seg[m][0] <= t ? lo = m + 1 : hi = m; } const n = lo, cur = n ? P.seg[n - 1] : null, f = cur ? Math.min(1, (t - cur[0]) / Math.max(1e-6, cur[1] - cur[0])) : 0;
    const L = a => P.seg.slice(a, n).map(s => Y.moves[s[2]]);
    if (!st.b || !covers(st.b, c, w, h) || n - st.n > 160 || n < st.n) { st.b = makeBase(w, h, c, d, null, null); st.n = Math.max(0, n - 1); st.w = lineW(c.s) * k; TL.tracks(st.b.q, P.seg.slice(0, st.n).map(s => Y.moves[s[2]]), st.b.v, { c: C.route, a: .5, w: st.w, hide: opt.hide }); st.l = TL.pickLabels(G, V(w, h, c), [[0, 0, w * .62, Math.max(h * .16, 136 * k)]], k); }
    blit(ctx, st.b, c, w, h); const v = V(w, h, c); TL.labels(ctx, st.l, v, C);
    TL.tracks(ctx, L(st.n), v, { c: C.route, a: .8, w: st.w * 1.2, f, hide: opt.hide });
    let area = "", day = 0; const dn = P.ds.length - 1; { let a = 0, b = dn; while (a < b) { const m = a + b + 1 >> 1; P.ds[m] <= t ? a = m : b = m - 1; } day = Math.min(Y.last, Math.max(Y.first, a)); }
    if (cur && t <= DUR) { const p = TL.at(Y.moves[cur[2]], f), X = (p[0] - v.x) * v.s, Z = (p[1] - v.y) * v.s, hid = inHide(p[0], p[1]);
      if (!hid) { ctx.beginPath(); ctx.arc(X, Z, 13 * k, 0, 7); ctx.globalAlpha = .25; ctx.fillStyle = C.route; ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(X, Z, 6.5 * k, 0, 7); ctx.fill(); ctx.lineWidth = 2.5 * k; ctx.strokeStyle = C.panel; ctx.stroke(); }
      if (t - (st.at || -1) > .35 || t < st.at) { st.at = t; const e = Y.moves[cur[2]], z = e.p.slice(-2), r = G.where(z[0], z[1]); st.area = r.area; } area = st.area; }
    const run = t >= DUR ? Y.total : (P.kmAt[Math.max(0, n - 1)] + (cur && Y.moves[cur[2]].m !== "gap" ? Y.moves[cur[2]].d * f : 0));
    const hud = (t2, x2, y2, z, c2) => TL.text(ctx, t2, x2, y2, z, c2, C.land, "left", .13);
    const x = 18 * k, y0 = 12 * k + h * .02; hud( t > DUR ? tr(`${Y.y}년의 이동`, `My ${Y.y}`) : dd(Y.a + day), x, y0 + 20 * k, 40 * k, C.ink); hud( fmt(run / 1000) + "km", x, y0 + 58 * k, 27 * k, C.route);
    const sum = !(t > DUR) ? area : Y.sgg.size ? tr(`시군구 ${Y.sgg.size}곳${Y.abroad.size ? ", 해외 " + Y.abroad.size + "개국" : ""}, 밖에서 ${Y.nights}밤`, `${plu(Y.sgg.size, "district")}${Y.abroad.size ? ", " + plu(Y.abroad.size, "country", "countries") + " abroad" : ""}, ${plu(Y.nights, "night")} away`) : tr(`${Y.abroad.size}개국 도시 ${Y.towns.size}곳, 밖에서 ${Y.nights}밤`, `${plu(Y.towns.size, "city", "cities")}, ${plu(Y.abroad.size, "country", "countries")}, ${plu(Y.nights, "night")} away`);
    ctx.font = `600 ${18 * k}px Pretendard, system-ui, sans-serif`; const fitW = Math.min(1, (w - 2 * x) / ctx.measureText(sum).width); // 좁은 화면에서 끝이 잘리지 않게 줄인다
    hud(sum, x, y0 + 86 * k, 18 * k * fitW, C.ink); if (demo) hud( SAMPLE, x, y0 + 110 * k, 15 * k, C.soft);
  }
  function playFrame(t) {
    const p = play; if (!p.paused) { p.t += p.last ? Math.min(.1, (t - p.last) / 1000) : 0; } p.last = t;
    if (p.rec) { scene(p.rec.x, 720, 1280, 1, p.t, p.st, 1.9);
      if (p.t > DUR + TAIL - .7) { const x = p.rec.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = Math.min(1, (p.t - DUR - TAIL + .7) / .7); x.drawImage(p.rec.end, 0, 0, 720, 1280); x.globalAlpha = 1; }
      const r = Math.min(W / 720, H / 1280); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.ink; g.fillRect(0, 0, W, H); g.drawImage(p.rec.c, (W - 720 * r) / 2, (H - 1280 * r) / 2, 720 * r, 1280 * r); }
    else { g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!plan || plan.w !== W || plan.h !== H) plan = makePlan(W, H); scene(g, W, H, dpr, p.t, p.st, Math.min(1.25, W / 390)); }
    bar(p.t >= DUR ? 1000 : vOf(p.t));
    if (p.t >= DUR + TAIL + (p.rec ? CARD : 0)) { if (p.rec) return p.rec.m.stop(); stop(true); return openPoster(); }
    if (!p.paused) ask();
  }
  // 막대는 날짜 그대로(1월~12월), 재생 시간은 여행 때 더 길어서 서로 바꿔 준다
  const vOf = t => { const D = plan.ds, n = D.length - 1; let a = 0, b = n; while (a < b) { const m = a + b + 1 >> 1; D[m] <= t ? a = m : b = m - 1; } return Math.min(1000, (a + (a < n && D[a + 1] > D[a] ? (t - D[a]) / (D[a + 1] - D[a]) : 0)) / n * 1000); };
  const tOf = v => { const D = plan.ds, n = D.length - 1, x = v / 1000 * n, i = Math.min(n - 1, Math.floor(x)); return D[i] + (D[i + 1] - D[i]) * (x - i); };
  const bar = v => { $("scrub").value = v; $("scrub").style.setProperty("--p", v / 10 + "%"); };
  const ui = on => { $("head").hidden = $("zoom").hidden = on; if (on) { $("card").hidden = $("chip").hidden = true; } $("pi").setAttribute("d", on && !play.paused ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"); $("pt").textContent = on && !play.paused ? (play.rec ? tr("그만", "Stop") : tr("멈춤", "Pause")) : on ? tr("이어서", "Resume") : tr("재생", "Play"); };
  function start(t = 0, paused = false) { if (!Y || !Y.moves.length) return; anim = null; if (sel) { sel = null; base = null; body(); } play = { t, st: {}, paused, last: 0 }; if (!paused && !$("app").classList.contains("big") && innerWidth < 860) { play.was = true; $("more").click(); } ui(true); ask(); }
  function stop(done) { const p = play; if (!p) return; play = null; if (p.rec && p.rec.m.state !== "inactive") { p.rec.drop = true; p.rec.m.stop(); } if (p.was && $("app").classList.contains("big")) $("more").click(); if (p.rec) { opt.hide = p.rec.hide; retrack(); plan = null; } bar(1000); $("scrub").disabled = false; ui(false); hideCard(); size(); fit(true); }
  $("play").onclick = () => { if (!play) return start(); if (play.rec) return stop(); play.paused = !play.paused; play.last = 0; ui(true); if (!play.paused && !$("app").classList.contains("big") && innerWidth < 860) { play.was = true; $("more").click(); } ask(); };
  $("scrub").oninput = e => { bar(+e.target.value); if (!plan) plan = makePlan(W, H); const t = tOf(+e.target.value); if (!play) start(t, true); play.paused = true; play.t = Math.min(t, DUR - .001); play.last = 0; ui(true); ask(); if (+e.target.value >= 1000) stop(); };

  /* ── 영상: 이 기기 안에서 화면을 녹화 ── */
  function record(hide) {
    err = ""; const type = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } });
    if (!type || !cv.captureStream) { err = tr("이 앱에서는 영상을 만들 수 없어요. 재생하면서 휴대폰 화면 녹화를 켜 주세요.", "This app can't make videos. Press play and use your phone's screen recording instead."); return body(true); }
    const end = document.createElement("canvas"); end.width = 720; end.height = 1280; { const k = po; po = { ...po, scope: "year", feed: false, style: po.style === "photo" && !photo ? "line" : po.style, hide }; try { paint(end); } finally { po = k; } }
    const old = opt.hide; opt.hide = hide; retrack(); sel = null; const c = document.createElement("canvas"); c.width = 720; c.height = 1280; plan = makePlan(720, 1280); const x = c.getContext("2d"), chunks = []; let m;
    try { m = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }); } catch { opt.hide = old; retrack(); err = tr("이 앱에서는 영상을 만들 수 없어요. 재생하면서 휴대폰 화면 녹화를 켜 주세요.", "This app can't make videos. Press play and use your phone's screen recording instead."); return body(true); }
    start(0); const rec = play.rec = { c, x, m, end, hide: old }; $("scrub").disabled = true; ui(true);
    m.ondataavailable = e => e.data.size && chunks.push(e.data); m.onstop = () => { if (rec.drop) return; clip = new Blob(chunks, { type }); clip.ext = type.includes("mp4") ? "mp4" : "webm"; if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(clip); stop(); tab = "file"; body(); const b = $("vv"); b && b.scrollIntoView({ block: "center" }); };
    m.start(1000);
  }
  async function saveClip() { const n = $("vn"); try { await dl.save({ filename: `${Y.y}${tr("년-이동지도", "-travel-map")}.${clip.ext}`, data: clip }); n.textContent = tr("저장을 시작했어요. 저장되지 않으면 크롬이나 사파리에서 이 페이지를 열어 주세요.", "Saving started. If nothing is saved, open this page in Chrome or Safari."); } catch (e) { if (e.name === "AbortError") return; if (KAKAO) return kakaoFail(n); n.textContent = tr("저장하지 못했어요. 크롬이나 사파리에서 이 페이지를 열어 다시 해 보세요.", "It could not be saved. Open this page in Chrome or Safari and try again."); } }

  /* ── 정산 이미지 ── */
  let all = null, pUrl = "", pBlob = null, pJob = 0, photo = null, po = { scope: "year", style: "line", ink: "paper", feed: false, dark: false, hide: true, line: "", name: "", top3: true, head: false, ...store.get("poster2", {}) };
  function whole() { // 모든 해를 더한 것
    if (all) return all; const L = data.years.map(y => y === Y.y ? Y : TL.year(data, G, y)), A = { y0: data.years[0], y1: data.years[data.years.length - 1], moves: [], sgg: new Map, abroad: new Set, towns: new Set, mode: {}, total: 0, days: 0, nights: 0, trips: [], list: L };
    for (const q of L) { A.moves.push(...q.moves); for (const k of q.sgg.keys()) A.sgg.set(k, 1); for (const k of q.abroad.keys()) A.abroad.add(k); for (const k of q.towns) A.towns.add(k); for (const k in q.mode) A.mode[k] = (A.mode[k] || 0) + q.mode[k]; A.total += q.total; A.days += q.days; A.nights += q.nights; A.trips.push(...q.trips); }
    return all = A;
  }
  function paint(canvas) {
    const W2 = po.scope === "all" && data.years.length > 1, A = W2 ? whole() : { ...Y, abroad: new Set(Y.abroad.keys()) }, n = A.y1 - A.y0 || 1, last = Y.a + Y.last, dot = d => { const x = TL.dateOf(d); return dotf(x); };
    track(A.moves); const yr = m => TL.dateOf(m.dy).y, keep = L => L.filter(m => m.m !== "gap" || m.d < 1.5e6), mv = keep(A.moves).map(m => ({ m, u: W2 ? (yr(m) - A.y0) / n : 1 }));
    // 이름을 적을 곳: 멀리 간 여행에서 가장 오래 머문 곳
    const spots = [], seen = new Set; for (const t of [...A.trips].sort((a, b) => b.km - a.km)) { const v = [...t.v].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], k = G.where(v.x, v.y).short; if (seen.has(k) || spots.length > 5) continue; seen.add(k); spots.push({ n: k, x: TL.mx(v.x), y: TL.my(v.y) }); }
    const home = !po.hide && data.homeAt(W2 ? TL.idx(A.y1, 12, 1) : last);
    const tt = (po.style === "title" || po.head) && titles(W2), tl = po.style === "title", top = [], tn = new Set;
    if (tl && po.top3) for (const t of [...A.trips].sort((a, b) => b.n - a.n || b.km - a.km)) { const v = [...t.v].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], k = G.where(v.x, v.y).short; if (tn.has(k)) continue; tn.add(k); top.push([k, t.n ? tr(t.n + "박", plu(t.n, "night")) : tr("당일치기", "day trip")]); if (top.length > 2) break; }
    TL.poster(canvas, { head: tt && { ...tt.cur, gr: grade(tt.cur) }, top: top.length > 1 ? top : null, sums: EN ? [[fmt(A.days), "days recorded"], [fmt(spotCount(A)[0]), spotUnit(A).trim()], [fmt(A.nights), "nights away"]] : [[fmt(A.days) + "일", "남은 기록"], [fmt(spotCount(A)[0]) + "곳", spotCount(A)[3]], [fmt(A.nights) + "밤", "집 밖에서"]], bars: W2 ? data.years.map(y => [`’${String(y).slice(2)}`, whole().list.find(q => q.y === y).total]) : [...Y.mon].map((v, i) => [i + 1 + "", v]),  G, style: po.style, ink: po.ink, dark: po.dark, photo, moves: mv, hide: po.hide, key: [data.id, W2 ? "all" : Y.y, po.hide].join(), title: (tl && po.name ? po.name + tr("님의 ", "'s ") : "") + (W2 ? `${A.y0}–${A.y1}` : Y.y) + (tl ? tr(" 칭호", " title") : ""), span: W2 ? tr(`${data.years.length}년의 기록`, plu(data.years.length, "year")) : `${dot(Y.a + Y.first)} – ${dot(last)}`, line: po.line, total: fmt(A.total / 1000),
      stats: [[fmt(A.days), tr("일 기록", " days")], [fmt(spotCount(A)[0]), spotUnit(A)], A.abroad.size ? [A.abroad.size, tr("개국", A.abroad.size === 1 ? " country" : " countries")] : [fmt(A.nights), tr("박", " nights")]], spots, home: home ? [TL.mx(home.x), TL.my(home.y)] : null, demo, credit: po.style === "photo" ? credit : "",
      years: W2 ? data.years.map(y => { const L = keep(A.moves).filter(m => yr(m) === y); return { y, km: fmt(L.reduce((q, m) => q + (m.m === "gap" ? 0 : m.d), 0) / 1000), moves: L.map(m => ({ m, u: 1 })) }; }) : null });
  }
  /* 사진 위: 글자와 길은 한 번만 그려 두고, 옮기는 동안에는 사진만 다시 그린다 */
  let credit = "", recs = null, layer2 = null, more = false, tray = [], tid = 0;
  const live = () => po.style === "photo" && !!photo;
  function compose() { const c = $("pcv"), g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); TL.backdrop(g, photo, c.width, c.height, po.dark); g.drawImage(layer2, 0, 0); }
  const pill = (k, v, t, on) => `<button class="pill" data-k="${k}" data-v="${v}" aria-pressed="${on}">${t}</button>`, bar2 = '<span class="bar2"></span>';
  const when = t => { const f = d => { const x = TL.dateOf(d); return dotf(x); }; return t.d0 === t.d1 ? f(t.d0) : f(t.d0) + "~" + f(t.d1); };
  function knobs() {
    const P = po.style === "photo", tl = po.style === "title", two = data.years.length > 1, on = live(), row = (k, v) => { document.querySelector(`#pc [data-r="${k}"]`).hidden = !v; };
    $("g1").innerHTML = pill("style", "title", tr("칭호", "Title"), tl) + pill("style", "line", tr("선", "Lines"), po.style === "line") + pill("style", "map", tr("지도", "Map"), po.style === "map") + pill("style", "photo", tr("사진 위", "On photo"), P);
    $("l-ink").textContent = P ? tr("글자색", "Text") : tr("색", "Color"); $("g2").innerHTML = P ? pill("dark", "", tr("흰 글자", "White"), !po.dark) + pill("dark", "1", tr("검은 글자", "Black"), po.dark) : Object.entries(TL.INKS).map(([k, c]) => `<button class="sw" data-k="ink" data-v="${k}" aria-label="${c.n}" aria-pressed="${po.ink === k}" style="--c:${c.bg};--d:${c.ln}"></button>`).join("");
    row("photo", P); if (P) { $("g4").innerHTML = `<button class="pill" data-pick>${tray.length ? tr("더 넣기", "Add more") : tr("내 사진 고르기", "My photos")}</button><button class="pill" data-rec>${tr("여행지 사진 찾기", "Find travel photos")}</button>` + (photo ? `<button class="pill" data-nophoto>${tr("투명하게", "Transparent")}</button>` : ""); tray.forEach((p, i) => $("g4").append(thumb(p, i, photo && photo.id === p.id))); }
    $("hi").hidden = !P || !!photo; if (P && !photo) { const T = [], s = new Set, W2 = po.scope === "all" && two; for (const t of [...(W2 ? whole() : Y).trips].sort((a, b) => b.n - a.n || b.km - a.km)) { const v = [...t.v].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], n = G.where(v.x, v.y).short; if (s.has(n)) continue; s.add(n); T.push(`${W2 ? TL.dateOf(t.d0).y + "." : ""}${when(t)} ${n}`); if (T.length > 2) break; } $("hi").textContent = T.length ? tr("이때 사진이 길과 잘 어울려요. ", "Photos from these trips suit your routes. ") + T.join(", ") : tr("여러 장을 고르시면 크게 넘겨 보며 정할 수 있어요.", "Choose several and swipe through them at full size."); }
    // 칭호 카드는 칭호가 앞줄, 이름은 접힌 설정. 나머지 모양은 글이 앞줄, 칭호는 접힌 설정
    const pc = $("pc"), R = k => pc.querySelector(`[data-r="${k}"]`); if (tl) { pc.insertBefore(R("title"), $("mr")); pc.insertBefore(R("text"), R("fit")); } else { pc.insertBefore(R("text"), $("mr")); pc.insertBefore(R("title"), R("fit")); }
    const T = titles(), put = tl || po.head; $("g0").innerHTML = (tl ? "" : pill("head", "", tr("안 넣기", "None"), !po.head)) + T.got.slice(0, 14).concat(T.got.indexOf(T.cur) > 13 ? [T.cur] : []).map(t => `<button class="pill" data-tid="${t.id}" aria-pressed="${put && t.id === T.cur.id}">${esc(t.n)}</button>`).join("");
    $("l-text").textContent = tl ? tr("이름", "Name") : tr("글", "Text"); $("pl").placeholder = tl ? tr("이름 (비워 두면 안 들어가요)", "Name (optional)") : tr("한마디 (비워 두면 안 들어가요)", "Add a line (optional)"); $("pl").setAttribute("aria-label", tl ? tr("카드에 넣을 이름", "Name on the card") : tr("이미지에 넣을 한마디", "A line to put on the image")); if (document.activeElement !== $("pl")) $("pl").value = tl ? po.name : po.line;
    $("mr").setAttribute("aria-expanded", more); // 접힌 단추에는 안에서 바꿀 수 있는 것을 이름으로 적고, 아랫줄에 지금 값을 보여 준다
    const inside = [tl ? tr("이름", "name") : tr("칭호", "title"), on ? tr("사진 위치", "photo position") : "", tr("크기", "size"), two ? tr("기간", "period") : "", tl ? tr("여행지", "places") : "", tr("집 주변", "home area")].filter(Boolean);
    $("mb").textContent = more ? tr("설정 접기", "Hide settings") : tr(inside.join("·") + " 설정", "Set " + inside.join(", ")); $("ms").hidden = more; $("ms").textContent = more ? "" : tr("지금: ", "Now: ") + [po.feed ? tr("피드 크기", "feed size") : tr("스토리 크기", "story size"), two ? po.scope === "all" ? tr("전체 기간", "all years") : Y.y + tr("년", "") : "", po.hide ? tr("집 주변 가림", "home hidden") : tr("집 주변 보임", "home visible"), !tl ? po.head ? tr("칭호 넣음", "with title") : tr("칭호 없음", "no title") : "", tl ? po.name ? tr("이름 넣음", "with name") : tr("이름 없음", "no name") : ""].filter(Boolean).join(", ");
    row("fit", more && on); row("size", more); row("span", more && two); row("top", more && tl); row("home", more); row(tl ? "text" : "title", more); row(tl ? "title" : "text", true);
    if (on && !$("zi")) $("g5").innerHTML = `<div id="zr"><input id="zi" type="range" min="100" max="400" aria-label="${tr("사진 크기", "Photo size")}"><button class="pill" data-refit>${tr("처음 위치", "Reset")}</button></div>`; if (!on) $("g5").innerHTML = ""; if ($("zi")) $("zi").value = photo.k * 100;
    $("g3").innerHTML = pill("feed", "", tr("스토리", "Story"), !po.feed) + pill("feed", "1", tr("피드", "Feed"), po.feed); $("g6").innerHTML = two ? pill("scope", "year", Y.y + tr("년", ""), po.scope !== "all") + pill("scope", "all", tr("전체", "All"), po.scope === "all") : "";
    $("g7").innerHTML = pill("hide", "1", tr("1.5km 가리기", "Hide 1.5km"), po.hide) + pill("hide", "", tr("보이기", "Show"), !po.hide); $("g8").innerHTML = pill("top3", "1", tr("세 곳 넣기", "Show three"), po.top3) + pill("top3", "", tr("빼기", "Leave out"), !po.top3);
    $("pz").classList.toggle("clear", P && !photo); $("pz").classList.toggle("mv", on); $("pz").style.setProperty("--r", po.feed ? .8 : .5625);
  }
  function thumb(p, i, on) { const b = document.createElement("button"); b.className = "th" + (p.best ? " b" : ""); b.dataset.ti = i; b.setAttribute("aria-pressed", !!on); b.setAttribute("aria-label", tr(`${i + 1}번째 사진${p.best ? ", 추천" : ""}`, `Photo ${i + 1}${p.best ? ", suggested" : ""}`)); if (p.c) { const c = document.createElement("canvas"); c.width = p.c.width; c.height = p.c.height; c.getContext("2d").drawImage(p.c, 0, 0); b.append(c); } return b; }

  /* ── 사진 옮기기: 한 손가락으로 끌고 두 손가락으로 확대 ── */
  { const Z = $("pz"), F = new Map; let r2 = 0, off = 0;
    const redraw = () => { if (!r2) r2 = requestAnimationFrame(() => { r2 = 0; if (live() && layer2) compose(); }); };
    const touch = () => { pJob++; pBlob = null; $("pi2").hidden = true; $("gd").classList.add("on"); clearTimeout(off); };
    const done = () => { clearTimeout(off); const job = pJob; off = setTimeout(() => { $("gd").classList.remove("on"); if (job === pJob) png(job).catch(() => {}); }, 900); if ($("zi")) $("zi").value = photo.k * 100; };
    const by = (dx, dy) => { const c = TL.cover(photo, 1080, po.feed ? 1350 : 1920); photo.fx -= dx / c.w; photo.fy -= dy / c.h; TL.cover(photo, 1080, po.feed ? 1350 : 1920); };
    const zoom = (k, x, y) => { const Hh = po.feed ? 1350 : 1920, c = TL.cover(photo, 1080, Hh), u = (x - c.x) / c.w, v = (y - c.y) / c.h; photo.k = Math.max(1, Math.min(4, k)); const w = Math.max(1080 / photo.im.width, Hh / photo.im.height) * photo.im.width * photo.k, h = w * photo.im.height / photo.im.width; photo.fx = u + (540 - x) / w; photo.fy = v + (Hh / 2 - y) / h; TL.cover(photo, 1080, Hh); };
    const at = e => { const r = Z.getBoundingClientRect(), s = 1080 / r.width; return [(e.clientX - r.left) * s, (e.clientY - r.top) * s]; };
    Z.addEventListener("pointerdown", e => { if (!live() || !layer2 || $("pz").classList.contains("wait")) return; try { Z.setPointerCapture(e.pointerId); } catch {} F.set(e.pointerId, at(e)); });
    Z.addEventListener("pointermove", e => { const a = F.get(e.pointerId); if (!a || !live()) return; const p = at(e); if (F.size === 1 && !$("gd").classList.contains("on") && Math.hypot(p[0] - a[0], p[1] - a[1]) < 14) return; touch();
      if (F.size === 1) by(p[0] - a[0], p[1] - a[1]); else { const o = [...F].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(p[0] - o[0], p[1] - o[1]); by((p[0] - a[0]) / 2, (p[1] - a[1]) / 2); if (d0 > 20) zoom(photo.k * d1 / d0, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2); }
      F.set(e.pointerId, p); redraw(); });
    const up = e => { if (F.delete(e.pointerId) && !F.size && $("gd").classList.contains("on") && live()) done(); }; Z.addEventListener("pointerup", up); Z.addEventListener("pointercancel", up);
    Z.addEventListener("wheel", e => { if (!live() || !layer2) return; e.preventDefault(); touch(); zoom(photo.k * Math.exp(-e.deltaY * .0016), ...at(e)); redraw(); done(); }, { passive: false });
    $("g5").addEventListener("input", e => { if (e.target.id !== "zi" || !live() || !layer2) return; touch(); zoom(e.target.value / 100, 540, po.feed ? 675 : 960); redraw(); done(); });
    $("g5").addEventListener("click", e => { if (!e.target.closest("[data-refit]") || !live() || !layer2) return; touch(); photo.k = 1; photo.fx = photo.fy = .5; redraw(); done(); });
  }

  /* ── 고른 사진 크게 보기 ── */
  let gi = 0; const urls = new Map, urlOf = p => { let u = urls.get(p.id); if (!u) urls.set(p.id, u = URL.createObjectURL(p.f)); return u; };
  async function shrink(f, n) { const b = await createImageBitmap(f), r = Math.min(1, n / Math.max(b.width, b.height)); if (r === 1 && n > 500) return b; const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b.width * r)); c.height = Math.max(1, Math.round(b.height * r)); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close && b.close(); return c; }
  async function choose(p) { $("pn").textContent = tr("사진을 여는 중이에요.", "Opening the photo."); try { photo = { im: await shrink(p.f, 4096), k: 1, fx: .5, fy: .5, id: p.id }; credit = p.cr ? p.cr.text : ""; } catch { $("pn").textContent = tr("이 사진은 열지 못했어요. JPG나 PNG 사진을 골라 주세요.", "This photo could not be opened. Choose a JPG or PNG."); return false; } po.style = "photo"; poster(); return true; }
  async function addPhotos(files) {
    const few = files.slice(0, 40), old = tray.length; $("pn").textContent = few.length > 1 ? tr("사진을 여행 날짜와 맞춰 보고 있어요.", "Matching photos to your trip dates.") : tr("사진을 여는 중이에요.", "Opening the photo.");
    const Ys = data.years.length > 1 ? whole().list : [Y], add = []; let bad = 0, again = null;
    for (const f of few) { const same = [f.name, f.size, f.lastModified].join(), was = [...tray, ...add].find(p => p.same === same); if (was) { again = was; continue; } let c; try { c = await shrink(f, 200); } catch { bad++; continue; } const s = await TL.shot(f); add.push({ f, c, same, id: ++tid, i: tid, m: s ? TL.match(s.t, Ys, data, G) : { s: -1 } }); }
    if (!add.length && again) { tell(); return openTray(tray.indexOf(again)); } if (!add.length) { $("pn").textContent = tr("이 사진은 열지 못했어요. JPG나 PNG 사진을 골라 주세요.", "This photo could not be opened. Choose a JPG or PNG."); return; }
    tray = TL.rank([...tray, ...add]); if (!old && add.length === 1) return choose(add[0]);
    knobs(); tell(bad ? tr(`${bad}장은 열지 못해 뺐어요.`, `${plu(bad, "photo")} could not be opened.`) : ""); openTray(tray.indexOf(tray.find(p => add.includes(p))));
  }
  function openTray(i) {
    gi = i; $("gv").hidden = false; $("gt").innerHTML = tray.map(() => "<div></div>").join(""); $("gs").innerHTML = ""; tray.forEach((p, k) => $("gs").append(thumb(p, k, k === i))); show(i, true); $("gx").focus();
  }
  function show(i, jump) {
    gi = i; const p = tray[i], m = p.m, B = $("gt").children; for (let k = 0; k < B.length; k++) { const near = Math.abs(k - i) < 2, im = B[k].firstChild; if (near && !im) { const x = new Image; x.alt = tr(`${k + 1}번째 사진`, `Photo ${k + 1}`); x.draggable = false; x.src = urlOf(tray[k]); B[k].append(x); } else if (!near && im) im.remove(); }
    if (jump) $("gt").scrollLeft = i * $("gt").clientWidth;
    $("gh").textContent = `${tr("사진 고르기", "Choose a photo")} ${i + 1}/${tray.length}`; $("gc").innerHTML = p.cr ? `<b>${esc(p.cr.place)}</b><span>${esc(p.cr.text)}</span>` : m.d === undefined ? tr("<b>찍은 날을 알 수 없어요</b><span>사진에 날짜가 들어 있지 않아요</span>", "<b>Date unknown</b><span>This photo has no date in it</span>") : `<b>${m.y && m.y !== Y.y ? tr(m.y + "년 ", m.y + ", ") : ""}${ddw(m.d)}${m.place ? ", " + esc(m.place) : ""}</b><span>${p.best ? tr("추천. ", "Suggested. ") : ""}${m.trip ? tr(`${esc(m.trip.name)} 여행 때 찍었어요`, `Taken on your trip to ${esc(m.trip.name)}`) : m.y ? tr("여행이 아닌 날이에요", "Not a trip day") : tr(`${TL.dateOf(m.d).y}년이라 이동 기록에 없는 날이에요`, `From ${TL.dateOf(m.d).y}, which is not in your records`)}</span>`;
    [...$("gs").children].forEach((b, k) => b.setAttribute("aria-pressed", k === i)); const b = $("gs").children[i]; if (b) $("gs").scrollLeft = b.offsetLeft - $("gs").clientWidth / 2 + 26;
  }
  const shutTray = () => { $("gv").hidden = true; $("gt").innerHTML = ""; for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); };
  { let w = 0; $("gt").addEventListener("scroll", () => { clearTimeout(w); w = setTimeout(() => { if ($("gv").hidden) return; const i = Math.max(0, Math.min(tray.length - 1, Math.round($("gt").scrollLeft / ($("gt").clientWidth || 1)))); if (i !== gi) show(i); }, 90); }); }
  $("gt").addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d && tray[gi + d]) { e.preventDefault(); show(gi + d, true); } });
  $("gs").addEventListener("click", e => { const b = e.target.closest("[data-ti]"); if (b) show(+b.dataset.ti, true); });
  $("gx").onclick = shutTray; $("gm").onclick = () => $("pf").click(); $("gu").onclick = async () => { const p = tray[gi]; shutTray(); await choose(p); };

  /* ── 여행지 사진 찾기 ── 지역을 누를 때만 그 이름을 보낸다 */
  let rk = "", rJob = 0; const recPlaces = () => recs && recs.k === [data.id, wide() ? "all" : Y.y].join() ? recs.L : (recs = { k: [data.id, wide() ? "all" : Y.y].join(), L: TL.stockPlaces(data, G, wide() ? whole().list : [Y]) }).L;
  function drawRec(html) { $("rc").innerHTML = recPlaces().map(p => `<button class="pill" data-rp="${esc(p.key)}" aria-pressed="${p.key === rk}">${esc(p.name)}</button>`).join(""); $("rg").innerHTML = html; }
  function openRec() { rk = ""; $("rv").hidden = false; drawRec(`<p class="small">${recPlaces().length ? tr("지역을 고르면 풍경 사진을 찾아요. 오래 묵은 곳부터 보이고, 한 번 다녀온 곳도 있어요.", "Choose a place to look for scenery. Places where you stayed longest come first, including ones you visited once.") : tr("집에서 멀리 다녀온 곳을 찾지 못했어요.", "No places far from home were found.")}</p>`); $("rx").focus(); }
  $("rx").onclick = () => { rJob++; $("rv").hidden = true; };
  $("rc").addEventListener("click", async e => { const b = e.target.closest("[data-rp]"); if (!b) return; const x = $("rc").scrollLeft, p = recPlaces().find(q => q.key === b.dataset.rp), job = ++rJob; rk = p.key; drawRec(`<p class="small" role="status">${tr("사진을 찾고 있어요.", "Looking for photos.")}</p>`); $("rc").scrollLeft = x;
    let L; try { L = await TL.stock(p); } catch (err) { if (job === rJob) $("rg").innerHTML = `<p class="small" role="alert">${tr("사진 사이트가 답하지 않아요. 잠시 뒤에 다시 눌러 주세요.", "The photo site is not responding. Try again in a moment.")}</p>`; return; }
    if (job !== rJob) return; p.found = L; $("rg").innerHTML = L.length ? L.map((q, i) => `<button data-ri="${i}" aria-label="${esc(q.title)}"><img src="${esc(q.small)}" alt="" loading="lazy"></button>`).join("") : `<p class="small">${tr("이 지역의 무료 사진을 찾지 못했어요. 다른 곳을 골라 주세요.", "No free photos were found for this place. Try another one.")}</p>`; });
  $("rg").addEventListener("click", async e => { const b = e.target.closest("[data-ri]"); if (!b) return; const pl = recPlaces().find(q => q.key === rk), q = pl.found[+b.dataset.ri], job = ++rJob; b.classList.add("on"); $("rs").textContent = tr("사진을 받는 중이에요.", "Getting the photo.");
    try { const f = await TL.stockFile(q), old = tray.find(p => p.same === q.big), c = old ? old.c : await shrink(f, 200); if (job !== rJob) return; const p = old || { f, c, same: q.big, id: ++tid, i: tid, m: { s: -2 }, cr: { place: pl.name, text: tr(`사진 ${q.by}, 위키미디어 공용 (${q.lic})`, `Photo by ${q.by}, Wikimedia Commons (${q.lic})`) } }; if (!old) tray.push(p); $("rs").textContent = ""; $("rv").hidden = true; await choose(p); }
    catch { if (job === rJob) { b.classList.remove("on"); $("rs").textContent = tr("이 사진은 받지 못했어요. 다른 사진을 골라 주세요.", "This photo could not be loaded. Try another one."); } } });

  /* 고르면 화면용 캔버스에 바로 그리고, 저장할 PNG 는 손을 멈춘 뒤에 만든다 */
  const breathe = () => new Promise(r => { let d = 0; const f = () => d++ || r(); requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });
  async function poster() {
    const job = ++pJob, t0 = performance.now(); store.set("poster2", po); knobs(); pBlob = null; $("pi2").hidden = true; $("pz").classList.add("wait"); $("pn").textContent = tr("그리고 있어요.", "Drawing."); $("ps").disabled = true;
    await breathe(); if (job !== pJob) return;
    try { await Promise.race([Promise.all([document.fonts.load("600 40px Pretendard", "가나2026"), document.fonts.load("500 40px Pretendard", "가나2026")]), new Promise(r => setTimeout(r, 1500))]); } catch {}
    if (job !== pJob) return;
    try {
      const c = $("pcv"); c.width = 1080; c.height = po.feed ? 1350 : 1920; if (live()) { layer2 = document.createElement("canvas"); layer2.width = c.width; layer2.height = c.height; const k = photo; photo = null; try { paint(layer2); } finally { photo = k; } compose(); } else { layer2 = null; paint(c); } drawMs = Math.round(performance.now() - t0);
      $("pz").classList.remove("wait"); $("ps").disabled = false; tell();
      setTimeout(() => { if (job === pJob) png(job).catch(() => {}); }, 250);
    } catch (e) { lastErr = String(e && e.message || e).slice(0, 120); console.error(e); $("pz").classList.remove("wait"); $("pn").textContent = tr("이 모양은 그리지 못했어요. 이 줄을 알려 주세요: ", "This style could not be drawn. Please report this line: ") + lastErr; }
  }
  const tell = (x = "") => { const P = po.style === "photo"; $("pn").classList.remove("must"); $("pn").textContent = x || (live() ? tr("끌어서 옮기고 두 손가락으로 확대해요.", "Drag to move, pinch to zoom.") : P ? tr("바탕이 투명해서 내 사진 위에 얹을 수 있어요.", "The background is transparent, so you can lay it over your own photo.") : !po.hide ? tr("집 주변이 그대로 보여요. 아래 설정에서 가릴 수 있어요.", "The area around your home is visible. You can hide it in the settings below.") : ""); };
  async function png(job) { // 길게 눌러 저장할 수 있게 그림으로도 얹어 둔다
    if (pBlob) return pBlob; const b = await new Promise(r => $("pcv").toBlob(r, "image/png")); if (job !== pJob) return null; if (!b) throw new Error("png"); pBlob = b;
    if (pUrl) URL.revokeObjectURL(pUrl); const im = $("pi2"); im.onload = () => { if (job === pJob) im.hidden = false; }; im.src = pUrl = URL.createObjectURL(b); return b;
  }
  function openPoster() { if (!Y || !Y.moves.length) return; if (play) stop(); $("pv").hidden = false; $("px").focus(); poster(); }
  $("px").onclick = () => { pJob++; $("pv").hidden = true; ask(); if (tab === "titles" || tab === "year") body(); }; document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("pv").hidden) !$("rv").hidden ? $("rx").click() : $("gv").hidden ? $("px").click() : shutTray(); });
  $("pc").addEventListener("click", e => { let b; if (b = e.target.closest("[data-k]")) { const k = b.dataset.k, v = b.dataset.v; po[k] = ["feed", "dark", "hide", "top3", "head"].includes(k) ? !!v : v; poster(); } else if (b = e.target.closest("[data-tid]")) { const x = $("g0").scrollLeft; picks[titles().key] = b.dataset.tid; store.set("titles", picks); if (po.style !== "title") po.head = true; poster(); $("g0").scrollLeft = x; } else if (b = e.target.closest("[data-ti]")) openTray(+b.dataset.ti); else if (e.target.closest("[data-pick]")) $("pf").click(); else if (e.target.closest("[data-nophoto]")) { photo = null; credit = ""; poster(); } else if (e.target.closest("[data-rec]")) openRec(); });
  $("mr").onclick = () => { more = !more; knobs(); };
  $("pf").onchange = async e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) await addPhotos(f); };
  { let w = 0; const say = () => { const t = $("pl").value.trim(); const k = po.style === "title" ? "name" : "line"; if (t !== po[k]) { po[k] = t; poster(); } }; $("pl").oninput = () => { clearTimeout(w); w = setTimeout(say, 500); }; $("pl").onchange = say; }
  $("ps").onclick = async () => { const n = $("pn"); try { await png(pJob); } catch { n.textContent = tr("그림 파일을 만들지 못했어요. 화면을 캡처해 주세요.", "The image file could not be made. Please take a screenshot."); return; } if (!pBlob) return; try { await dl.save({ filename: (po.scope === "all" && data.years.length > 1 ? `${data.years[0]}-${data.years[data.years.length - 1]}` : Y.y) + tr("-이동지도.png", "-travel-map.png"), data: pBlob }); n.textContent = tr("저장을 시작했어요. 저장되지 않으면 그림을 길게 눌러 저장하세요.", "Saving started. If nothing is saved, press and hold the image to save it."); } catch (e) { if (e.name === "AbortError") return; if (KAKAO) return kakaoFail(n); n.textContent = tr("저장하지 못했어요. 그림을 길게 눌러 저장하세요.", "It could not be saved. Press and hold the image to save it."); } };

  /* ── 파일 만드는 법 ── */
  let os = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? "iphone" : "android";
  const drawHow = () => { $("hb").innerHTML = TL.howto(os); $("hf").innerHTML = opener(tr("내 타임라인 파일 넣기", "Add my Timeline file")) + anyFile; };
  function openHow() { drawHow(); $("how").hidden = false; $("hb").scrollTop = 0; $("hx").focus(); }
  $("hx").onclick = () => { $("how").hidden = true; }; $("hb").addEventListener("click", e => { const b = e.target.closest("[data-os]"); if (b) { os = b.dataset.os; drawHow(); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("how").hidden) $("hx").click(); });

  /* ── 시작 ── */
  addEventListener("error", e => { lastErr = String(e.message).slice(0, 120); });
  const theme = () => { C = TL.colors(); base = null; if (play) play.st = {}; ask(); };
  const mo = new MutationObserver(theme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", theme);
  const ro = new ResizeObserver(() => { size(); if (Y && !play && !anim) fit(true); }); ro.observe($("map"));
  $("lang").onclick = () => changeLang(EN ? "ko" : "en");
  function changeLang(k) { if (!demo && !saved && !confirm(tr("언어를 바꾸면 페이지를 다시 열어요. 이 기기에 저장되지 않은 기록이라 파일을 다시 골라야 해요. 바꿀까요?", "Changing the language reloads the page. Your records are not saved on this device, so you will need to choose the file again. Continue?"))) return; setLang(k); }
  (async () => {
    theme();
    const J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    try {
      const [kr, world, cities, en] = await Promise.all([J("geo/kr.json"), J("geo/world.json"), J("geo/cities.json"), EN ? J("geo/names-en.json") : null]); G = TL.geo(kr, world, cities, en);
      let old = null; try { old = await box("readonly", s => s.get("data")); } catch {}
      if (old) { try { use(JSON.parse(old), false); saved = true; body(true); } catch { old = null; } }
      if (!old) await example();
      document.fonts && document.fonts.load("600 20px Pretendard", "가").then(() => { labels = null; ask(); }).catch(() => {});
    } catch (e) { $("sub").textContent = tr("지도를 불러오지 못했어요. 페이지를 다시 열어 주세요.", "The map could not be loaded. Please open the page again."); console.error(e); }
    
  })();
}
