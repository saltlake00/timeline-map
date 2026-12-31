/* 고른 사진을 찍은 날로 여행 기록과 맞춘다. 사진은 이 기기 안에서만 읽고 어디로도 보내지 않는다.
   날짜는 사진 정보(EXIF)나 카메라가 붙인 파일 이름에서만 읽는다. 고친 날짜는 찍은 날이 아닐 수 있어 쓰지 않는다. */
"use strict";
{
  const DAY = 864e5, at = (y, m, d, h = 12, n = 0, s = 0) => +y > 1999 && +m > 0 && +m < 13 && +d > 0 && +d < 32 ? { t: Date.UTC(+y, m - 1, +d, +h, +n, +s) } : null;
  const str = s => { const q = /^(\d{4})[:\-.](\d\d)[:\-.](\d\d)[ T](\d\d):(\d\d):(\d\d)/.exec(s); return q && at(...q.slice(1)); };
  function tiff(v, o) { // TIFF 머리부터 찍은 시각 찾기
    const n = v.byteLength, le = v.getUint16(o) === 0x4949; if (!le && v.getUint16(o) !== 0x4d4d) return null;
    const u2 = p => p + 2 <= n ? v.getUint16(p, le) : 0, u4 = p => p + 4 <= n ? v.getUint32(p, le) : 0, dir = (p, want) => { const r = {}, c = Math.min(200, u2(p)); for (let i = 0; i < c; i++) { const e = p + 2 + i * 12, t = u2(e); if (want.includes(t)) r[t] = u4(e + 8); } return r; };
    const txt = p => { let s = ""; for (let i = 0; i < 19 && o + p + i < n; i++) s += String.fromCharCode(v.getUint8(o + p + i)); return str(s); };
    if (u2(o + 2) !== 42) return null; const a = dir(o + u4(o + 4), [0x8769]); if (!a[0x8769]) return null; const b = dir(o + a[0x8769], [0x9003, 0x9004]); return b[0x9003] && txt(b[0x9003]) || b[0x9004] && txt(b[0x9004]) || null;
  }
  TL.shot = async f => { // {t: 그곳 시각을 UTC 처럼 적은 값} 또는 null
    try {
      const v = new DataView(await f.slice(0, 393216).arrayBuffer()), n = v.byteLength - 12;
      for (let i = 0; i < n; i++) if (v.getUint8(i) === 0x45 && v.getUint32(i) === 0x45786966 && v.getUint16(i + 4) === 0) { const r = tiff(v, i + 6); if (r) return r; }
      if (/webp|png/.test(f.type)) for (let i = 0; i < n; i++) { const q = v.getUint32(i); if (q === 0x45584946 || q === 0x65584966) { const r = tiff(v, i + (q === 0x45584946 ? 8 : 4)); if (r) return r; } }
    } catch {}
    const q = /^(?:IMG_|PXL_|MVIMG_)?(20\d\d)(\d\d)(\d\d)[_-](\d\d)(\d\d)(\d\d)/.exec(f.name || ""); return q ? at(...q.slice(1)) : null;
  };
  /* 찍은 시각 → 그때 있던 곳과 여행 */
  TL.match = (t, Ys, data, G) => {
    const d = Math.floor(t / DAY), y = TL.dateOf(d).y, Y = Ys.find(q => q.y === y); if (!Y) return { d, s: 0 };
    const v = Y.visits.find(v => v.a + v.o * 6e4 <= t && t <= v.b + v.o * 6e4), H = data.homeAt(d), near = v && H && TL.dist(H.x, H.y, v.x, v.y) < 2000;
    const trip = Y.trips.find(q => t >= q.a + q.o * 6e4 && t <= q.b + (q.o1 ?? q.o) * 6e4), w = v && !near ? G.where(v.x, v.y) : null;
    return { d, trip, y, place: near ? tr("집 근처", "Near home") : w ? w.ko ? w.short : w.name : trip ? tr(trip.name + " 여행", "Trip to " + trip.name) : "", s: trip ? 100 + 20 * Math.min(9, trip.n) + Math.min(80, trip.km / 2e4) + (v ? 5 : 0) : w ? 30 + Math.min(20, Y.km[d - Y.a] / 5e3) : near ? 5 : 10 };
  };
  /* 여행마다 하나씩 먼저, 그다음 나머지. 날짜를 모르는 사진은 뒤로 */
  TL.rank = L => { const seen = new Set, a = [], b = []; for (const p of [...L].sort((x, y) => y.m.s - x.m.s || x.i - y.i)) { const k = p.m.trip; if (k && !seen.has(k)) { seen.add(k); p.best = true; a.push(p); } else { p.best = false; b.push(p); } } return [...a, ...b]; };
}
