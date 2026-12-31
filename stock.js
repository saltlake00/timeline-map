/* 여행지 풍경 사진. 위키미디어 공용에서 저작권이 없는 사진(CC0, 퍼블릭 도메인)만 찾는다.
   밖으로 나가는 것은 사용자가 누른 지역의 영문 이름뿐이다. */
"use strict";
{
  /* 다녀온 곳: 집을 떠나 묵은 밤이 많은 순, 같으면 멀리 간 순. 한 번 간 곳도 넣는다. 그 뒤에 나라를 붙인다 */
  TL.stockPlaces = (data, G, Ys) => {
    const M = new Map, add = (w, n, km) => { if (!w.ko && w.ci < 0 && w.li < 0) return; const q = M.get(w.short) || { key: w.key, name: w.short, w, n: 0, km: 0 }; q.n += n; q.km = Math.max(q.km, km); M.set(w.short, q); }, C = new Map;
    for (const Y of Ys) for (const t of Y.trips) {
      let slept = false; for (let d = t.d0 + 1; d <= t.d1; d++) { const p = data.night.get(d), H = data.homeAt(d); if (p && H && TL.dist(p.x, p.y, H.x, H.y) > 2e4) { slept = true; add(G.where(p.x, p.y), 1, t.km); } }
      const v = [...t.v].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], w = G.where(v.x, v.y); if (!slept) add(w, 0, t.km);
      for (const q of t.v) { const z = G.where(q.x, q.y); if (!z.ko && z.li >= 0 && Y.abroad.has(z.country)) C.set(z.country, { key: "c" + z.li, name: z.country, w: { ko: false, li: z.li, ci: -1 } }); }
    }
    const L = [...M.values()].sort((a, b) => b.n - a.n || b.km - a.km).slice(0, 12); return [...L, ...[...C.values()].filter(c => !L.some(q => q.name === c.name))];
  };
  let names = null; const load = () => names || (names = fetch("geo/names-en.json").then(r => { if (!r.ok) throw new Error("names"); return r.json(); }).catch(e => { names = null; throw e; }));
  const terms = (w, E, G) => { // 자세한 이름부터
    if (w.ko) { const s = G.sgg[w.sgg], big = /구$/.test(s.k), n = big ? (G.sido[s.sido].k === "전남·광주" ? "Gwangju" : E.sido[s.sido]) : E.sgg[w.sgg].replace(/-(si|gun)$/, ""); return [n + " Korea", n]; }
    const c = w.li >= 0 ? E.land[w.li] : "", t = w.ci >= 0 ? E.city[w.ci] : ""; return [...new Set([t && c && t !== c ? t + " " + c : "", t || c].filter(Boolean))];
  };
  const GOOD = /skyline|view|landscape|panoram|scener|beach|coast|\bsea\b|ocean|island|bay|harbou?r|port|river|lake|bridge|temple|shrine|castle|palace|fortress|tower|mountain|\bmt\b|peak|volcano|crater|valley|waterfall|falls|cave|cliff|park|garden|forest|field|sunset|sunrise|night|street|market|village|old town|city|downtown|cathedral|church|square|aerial|야경|대교|공원|해변|해수욕장|바다|전경|풍경|오름|폭포|항구|산성|마을/i;
  const BAD = /coast guard|USCGC|headquarters|airport|participates|map\b|flag|logo|emblem|coat of arms|seal|sign\b|signature|diagram|chart|poster|stamp|document|letter|book|newspaper|secretary|group photo|expo\b|library|내부|convenience|store\b|bank\b|station|city hall|bicycle|butterfly|dragonfly|portrait|president|minister|ambassador|meeting|conference|ceremony|army|navy|marine|soldier|military|troops|\bUSS\b|\bwar\b|weapon|aircraft|airplane|food|dish|ramen|izakaya|restaurant|hotel|capsule|toilet|food|menu|insect|specimen|beetle|spider|fossil|skull|locomotive|train car|bus\b|interior|satellite|landsat|sentinel|iss0|hdri?\b|\b1[89]\d\d\b/i;
  const cache = new Map;
  async function ask(q) {
    const u = "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", generator: "search", gsrnamespace: "6", gsrlimit: "50", gsrsearch: q + " filetype:bitmap haslicense:unrestricted", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "330", iiextmetadatafilter: "LicenseShortName|Artist" });
    for (let k = 0; ; k++) { const r = await fetch(u, { referrerPolicy: "no-referrer" }); if (r.ok) { const j = await r.json(); if (!j.error) return j.query ? j.query.pages : []; } if (k) throw new Error("busy"); await new Promise(f => setTimeout(f, 1500)); } // 붐비면 한 번만 더 묻는다
  }
  const plain = h => (new DOMParser().parseFromString(h || "", "text/html").body.textContent || "").replace(/\s+/g, " ").trim();
  TL.stock = async p => {
    if (cache.has(p.key)) return cache.get(p.key); const T = terms(p.w, await load(), TL.G), out = new Map;
    for (const q of T) {
      for (const x of await ask(q)) {
        const i = x.imageinfo && x.imageinfo[0]; if (!i || out.has(x.title) || i.mime !== "image/jpeg" || Math.min(i.width, i.height) < 900 || Math.max(i.width, i.height) / Math.min(i.width, i.height) > 2.4) continue;
        const e = i.extmetadata || {}, lic = plain((e.LicenseShortName || {}).value), title = x.title.replace(/^File:|\.\w+$/g, ""); if (!/^(CC0|CC-?Zero|Public domain|PDM)/i.test(lic) || BAD.test(title)) continue;
        const by = plain((e.Artist || {}).value) || tr("작가 미상", "unknown"), need = Math.max(1080, 1920 * i.width / i.height), step = [960, 1280, 1920, 3840].filter(s => s < i.width), w = step.find(s => s >= need) || (i.width <= 2 * need ? 0 : step.pop()), thumb = /\/330px-/.test(i.thumburl || "");
        out.set(x.title, { title, small: i.thumburl || i.url, big: w && thumb ? i.thumburl.replace("/330px-", `/${w}px-`) : i.url, by: by.length > 40 ? by.slice(0, 39) + "…" : by, lic: /^public/i.test(lic) ? tr("퍼블릭 도메인", "public domain") : lic, good: GOOD.test(title), s: (GOOD.test(title) ? 40 : 0) + (title.toLowerCase().includes(q.split(" ")[0].toLowerCase()) ? 25 : 0) - x.index * .5 });
      }
      if (out.size >= 8) break;
    }
    const R = [...out.values()].sort((a, b) => b.s - a.s), scenic = R.filter(q => q.good), L = (scenic.length > 3 ? scenic : R).slice(0, 18); cache.set(p.key, L); return L;
  };
  TL.stockFile = async q => { for (const u of [q.big, q.small]) { try { const r = await fetch(u, { referrerPolicy: "no-referrer" }); if (r.ok) return await r.blob(); } catch {} } throw new Error("photo"); };
}
