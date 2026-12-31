/* 칭호. 이 기기 안의 기록만 보고 정해진 규칙으로 고른다. 다른 사용자와 견준 순위는 없다.
   v 값 / t 기준: 1 이상이면 받는다. p 가 있으면 지역 이름이 들어가므로 먼저 고르지 않는다. */
"use strict";
{
  const DAY = 864e5, N = n => Math.round(n).toLocaleString("ko-KR"), K = d => d >= 1e4 ? N(d / 1000) : (Math.round(d / 100) / 10).toLocaleString("ko-KR"), P = x => Math.round(x * 100) + "%";
  // 견줄 거리와 통계. 모두 2026년 12월 30일에 출처를 열어 확인했다
  const R = TL.REF = {
    earth: { n: "지구 한 바퀴", km: 40075, s: "Caltech IPAC, 적도 둘레" }, sib: { n: "시베리아 횡단철도", km: 9288, s: "일간지 Ara, 모스크바~블라디보스토크" }, olle: { n: "제주올레 27개 코스", km: 437, s: "공공데이터포털, 2026년 9월" },
    camino: { n: "산티아고 프랑스 길", km: 772, s: "CaminoWays, 생장피에드포르 출발" }, bike: { n: "국토종주 자전거길", km: 633, s: "Korea by Bike, 인천~부산" }, gb: { n: "경부선 서울~부산", km: 441.7, s: "한국민족문화대백과사전" },
    trip: { n: "한 해 국내여행 평균", v: "6.5번", s: "2025년 국민여행조사, 만 15세 이상" }, walk: { n: "잉글랜드 한 해 걷기 평균", v: "약 346km", s: "영국 교통부 National Travel Survey 2025" }, car: { n: "비사업용 자동차 하루 평균 주행", v: "30.8km", s: "한국교통안전공단 2025년, 파이낸셜뉴스" } };
  // 사람 비율이 나온 통계. p 는 그만큼 이상인 사람의 비율(%)
  const S_ = TL.SHARE = {
    land: { who: "한국 성인", s: "Pew Research Center, 2023년 봄 조사", n: "지금까지 가 본 나라 수", b: "0곳 21%, 1곳 12%, 2곳 11%, 3~4곳 20%, 5~9곳 21%, 10곳 이상 15%" },
    out1: { who: "13세 이상 한국인", s: "국가데이터처 2025년 사회조사", n: "지난 1년 해외여행 경험", b: "31.5%" },
    outN: { who: "잉글랜드 주민", s: "영국 교통부 National Travel Survey 2025", n: "지난 1년 비행기로 외국에 나간 횟수", b: "0번 47.0%, 1번 23.7%, 2번 13.8%, 3번 6.4%, 4번 이상 9.2%" },
    fly: { who: "세계 인구", s: "Gössling·Humpe 2020, 2018년 추정", n: "한 해 비행기를 탄 사람", b: "약 11%" },
    way: { who: "한국 통근·통학자", s: "국가데이터처 2025년 인구주택총조사, 뉴스핌", n: "편도 통근·통학 시간", b: "15분 미만 21.3%, 15~30분 25.9%, 30~60분 32.5%, 60~120분 18.4%, 120분 이상 1.9%" } };
  if (EN) { for (const k in R) { const [n, s, v] = TITLES_EN.ref[k]; Object.assign(R[k], { n, s }, v ? { v } : {}); } for (const k in S_) { const [who, s, n, b] = TITLES_EN.share[k]; Object.assign(S_[k], { who, s, n, b }); } }
  const kindOf = c => EN ? TITLES_EN.kinds[c] : c;
  TL.KINDS = ["거리", "지역", "해외", "하늘", "기차", "바다와 섬", "걷기", "자전거", "운전", "버스와 지하철", "출퇴근과 등교", "새벽과 밤", "여행 방식", "집과 쉬는 날", "지난 나"].map(kindOf);

  /* 바다까지의 거리(미터쯤). 남한 해안선만 본다 */
  const sea = (G, x, y) => { const T = G.K, X = TL.mx(x), Y = TL.my(y), u = 40075016 * Math.cos(y * Math.PI / 180), r = 1500 / u; let q = 9; T.lod[1].forEach((a, i) => { if (T.cls[i]) return; const b = T.bb[i]; if (X < b[0] - r || X > b[2] + r || Y < b[1] - r || Y > b[3] + r) return; for (let k = 2; k < a.length; k += 2) { const dx = a[k] - a[k - 2], dy = a[k + 1] - a[k - 1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((X - a[k - 2]) * dx + (Y - a[k - 1]) * dy) / l)) : 0; q = Math.min(q, Math.hypot(a[k - 2] + dx * t - X, a[k - 1] + dy * t - Y)); } }); return q * u; };

  /* 자주 가는 일터나 학교: 2시간 넘게 머문 날이 기록의 1/6 이상인, 집이 아닌 곳 */
  const nearHome = (data, d, v, m = 250) => { const H = data.homeAt(d); return !!H && TL.dist(H.x, H.y, v.x, v.y) < m; };
  function routine(data, Y) { const C = new Map; for (const v of Y.visits) if (v.b - v.a > 72e5 && !nearHome(data, v.d0, v)) { let s = C.get(v.pl); if (!s) C.set(v.pl, s = new Set); s.add(v.d0); } return new Set([...C].filter(([p, s]) => s.size >= Math.max(30, Y.days / 6) || (p.ty === "WORK" && s.size >= 20)).map(q => q[0])); }

  /* 한 해(또는 여러 해)에서 뽑은 수. 출퇴근과 등교는 따로 떼어 낸다 */
  TL.facts = (data, G, L) => {
    const F = { years: L.length, y: L[0].y, py: 0, total: 0, days: 0, nights: 0, mode: {}, mon: new Float64Array(12), maxDay: 0, maxWalk: 0, flights: 0, trips: 0, dom: 0, out: 0, short: 0, dayTrips: 0, longest: 0, outs: [], island: 0, weekend: 0, off: 0, stay: 0, offAll: 0, offBus: 0, work: 0, comm: 0, way: 0, ways: 0, tripMon: 0 };
    const S = { sgg: new Set, sido: new Set, early: new Set, late: new Set, nightWork: new Set, sea: new Set }, to = new Map, town = new Map, add = (m, k) => m.set(k, (m.get(k) || 0) + 1), memo = new Map, W = [];
    for (const Y of L) {
      F.total += Y.total; F.days += Y.days; F.nights += Y.nights; Y.mon.forEach((v, i) => F.mon[i] += v); for (const k in Y.mode) F.mode[k] = (F.mode[k] || 0) + Y.mode[k];
      for (const i of Y.sgg.keys()) { S.sgg.add(i); S.sido.add(G.sgg[i].sido); }
      Y.km.forEach((v, i) => { F.maxDay = Math.max(F.maxDay, v); F.maxWalk = Math.max(F.maxWalk, Y.walk[i]); if (/[토일]/.test(TL.dateOf(Y.a + i).w)) F.weekend += v; });
      const R1 = routine(data, Y), n = Y.b - Y.a + 1, wk = new Uint8Array(n), trip = new Uint8Array(n), home = new Float64Array(n), known = new Float64Array(n), bus = new Uint8Array(n), mon = new Set;
      const spread = (v, A) => { const a = (v.a + v.o * 6e4) / DAY - Y.a, b = (v.b + v.o * 6e4) / DAY - Y.a; for (let d = Math.max(0, Math.floor(a)); d < Math.min(n, b); d++) A[d] += (Math.min(b, d + 1) - Math.max(a, d)) * 24; };
      for (const t of Y.trips) for (let d = Math.max(t.d0, Y.a); d <= Math.min(t.d1, Y.b); d++) trip[d - Y.a] = 1;
      const V = Y.visits; for (let i = 0; i < V.length; i++) { const v = V[i]; spread(v, known); if (nearHome(data, v.d0, v)) spread(v, home);
        if (R1.has(v.pl)) { for (let d = Math.max(Y.a, v.d0); d <= Math.min(Y.b, v.d1); d++) wk[d - Y.a] = 1; let j = i - 1; while (j >= 0 && V[j].b - V[j].a < 12e5) j--; const u = V[j]; if (u && nearHome(data, u.d1, u)) { const m = (v.a - u.b) / 6e4; if (m >= 3 && m <= 200) W.push(m); } } }
      // 이동이 일터나 학교로 오가는 길인지: 앞뒤 머문 곳으로 본다
      let k = 0; for (const m of Y.moves) { while (k < V.length && V[k].b <= m.a + 6e4) k++; const pv = V[k - 1], nx = V.slice(k, k + 4).find(v => v.a >= m.b - 6e4), rt = (pv && m.a - pv.b < 36e5 && R1.has(pv.pl)) || (nx && nx.a - m.b < 36e5 && R1.has(nx.pl)); spread(m, known); if (m.m === "gap") continue; if (rt && m.m !== "air" && !trip[m.dy - Y.a]) F.comm += m.d;
        if (m.m === "air") { if (m.d > 8e4) F.flights++; continue; } const i = m.dy - Y.a, h = (m.a + m.o * 6e4) % DAY / 36e5, e = (m.b + m.o * 6e4) % DAY / 36e5;
        if (m.d > 500) { if (rt) { if (h >= 22 || h < 5) S.nightWork.add(m.dy); } else { if (h >= 4 && h < 7) S.early.add(m.dy); if (e < 4) S.late.add(TL.day(m.b, m.o)); } } if ((m.m === "bus" || m.m === "metro") && i >= 0 && i < n) bus[i] = 1; }
      for (let i = 0; i < n; i++) { if (!Y.has[i]) continue; if (wk[i]) { F.work++; continue; } if (trip[i]) continue; F.offAll++; if (bus[i]) F.offBus++; if (known[i] < 20) continue; F.off++; if (home[i] >= 20 && Y.km[i] < 1000) F.stay++; }
      for (const t of Y.trips) {
        F.trips++; mon.add(TL.dateOf(Math.max(t.d0, Y.a)).m); const ab = new Map; for (const q of t.v) { const z = G.where(q.x, q.y); if (!z.ko && z.country) ab.set(z.country, (ab.get(z.country) || 0) + (q.b - q.a) / 36e5); }
        const H = data.homeAt(t.d0), hw = H && G.where(H.x, H.y); if (hw && !hw.ko) ab.delete(hw.country); const lead = [...ab].filter(q => q[1] >= 2).sort((a, b) => b[1] - a[1])[0]; lead ? (F.out++, F.outs.push([t.d0, lead[0]])) : F.dom++; if (t.n) { if (t.n < 3) F.short++; F.longest = Math.max(F.longest, t.n); } else F.dayTrips++;
        const hs = hw && hw.ko ? G.sgg[hw.sgg].sido : -1, v = [...t.v].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], w = G.where(v.x, v.y), sd = w.ko ? G.sgg[w.sgg].sido : -1;
        if (t.n) add(town, w.key); if (lead) add(to, "a" + lead[0]); else if (w.ko && sd !== hs) add(to, "k" + G.sido[sd].n);
        for (const q of t.v) if (q.b - q.a > 12e5) { const z = G.where(q.x, q.y); if (!z.ko) continue; const c = q.pl || q; if (!memo.has(c)) memo.set(c, sea(G, q.x, q.y)); if (memo.get(c) < 700) S.sea.add(q.d0); }
        for (let d = t.d0 + 1; d <= t.d1; d++) { const p = data.night.get(d); if (!p) continue; const z = G.where(p.x, p.y); if (z.ko) { const s = G.sgg[z.sgg]; if (s.sido !== hs && (G.sido[s.sido].k === "제주" || /울릉|옹진/.test(s.k))) F.island++; } }
      }
      F.tripMon += mon.size;
    }
    // 한 해의 칭호는 그해 나라만, 전체 기간의 칭호는 모든 해의 나라를 센다. 사는 나라는 뺀다
    const Hz = data.homeAt(L[0].b), hz = Hz && G.where(Hz.x, Hz.y), ld = new Set; for (const Y of L) for (const k of Y.abroad.keys()) if (!hz || k !== hz.country) ld.add(k); if (hz && !hz.ko && S.sgg.size) ld.add(tr("대한민국", "South Korea")); F.land = ld.size; F.lands = [...ld];
    F.free = F.total - F.comm; for (const k in S) F[k + "N"] = S[k].size; const best = (m, f) => [...m].filter(([k]) => !f || k[0] === f).sort((a, b) => b[1] - a[1])[0] || ["", 0];
    F.sido1 = best(to, "k"); F.land1 = best(to, "a"); F.town1 = best(town)[1]; F.sggAll = G.sgg.length; F.topMon = F.mon.indexOf(Math.max(...F.mon)); F.ways = W.length; F.way = W.length ? W.sort((a, b) => a - b)[W.length >> 1] : 0;
    F.q = Math.max(1, F.days / 365); // 여러 해를 합쳐 볼 때만 기준을 햇수만큼 올린다. 기록이 적다고 기준을 낮추지는 않는다
    if (data.years.length > 1 && L.length === 1) {
      if (!data.sum) { data.sum = new Map; const g = y => data.sum.get(y) || (data.sum.set(y, { t: 0, d: new Set }), data.sum.get(y)); for (const m of data.moves) { const q = g(TL.dateOf(m.dy).y); q.d.add(m.dy); if (m.m !== "gap") q.t += m.d; } for (const v of data.visits) g(TL.dateOf(v.d0).y).d.add(v.d0); }
      const now = data.sum.get(F.y), pv = data.sum.get(F.y - 1); if (now && pv && pv.t > 1e6 && pv.d.size > 200 && Math.abs(now.d.size / pv.d.size - 1) < .15) { F.py = F.y - 1; F.pt = pv.t; }
      const old = [...data.sum].filter(([y, q]) => y < F.y && q.d.size > 200); F.record = old.length > 1 && old.every(([, q]) => q.t < F.total) ? old.length : 0; F.recY = Math.min(...old.map(q => q[0]));
      if (old.length > 1) { const seen = new Set; for (const v of data.visits) if (TL.dateOf(v.d0).y < F.y && v.b - v.a >= 6e5) { const c = v.pl; if (c.w0 === undefined) { const w = G.where(c.x, c.y); c.w0 = w.ko ? w.sgg : -1; } seen.add(c.w0); } F.fresh = [...S.sgg].filter(i => !seen.has(i)).length; }
    }
    return F;
  };

  const md = (F, k) => F.mode[k] || 0, k_ = 1000, full = F => F.days >= 300, km = x => `${K(x)}km`;
  /* 잣대. id, 분야, 이름, 값, [[기준, 칭호], ...] 낮은 단계부터, 한 줄, 값 읽는 법, 규칙 설명, {o 첫 단계 번호, f 햇수를 곱하지 않음, p 지역 이름, sh 단계별 [비율, 통계], src 견준 자료} */
  const T = [
    ["dist", "거리", "움직인 거리", F => F.free, [[2e6, "동네 밖으로 나선 사람"], [8e6, "경부선을 숱하게 오간 셈인 사람"], [20037500, "지구 반 바퀴를 돈 사람"], [40075e3, "지구 한 바퀴 완주자"], [80150e3, "지구를 두 바퀴 돈 사람"]], F => { const a = F.comm > 1e5 ? "출퇴근과 등교를 빼고 " : ""; return F.free >= 20037500 ? `${a}${N(F.free / k_)}km, 지구를 ${(Math.floor(F.free / 4007500) / 10).toFixed(1)}바퀴 돈 거리예요` : `${a}${N(F.free / k_)}km 움직였어요`; }, km, "한 해 동안 움직인 거리에서 출퇴근과 등교를 빼고 더해요. 경부선 서울~부산은 441.7km예요", { src: R.earth.s }],
    ["month", "거리", "한 달에 몰린 정도", F => full(F) && F.total > 3e6 ? F.mon[F.topMon] / F.total : 0, [[.4, F => `${F.topMon + 1}월에 몰아 쓴 사람`], [.55, F => `${F.topMon + 1}월에 다 써 버린 사람`], [.7, F => `${F.topMon + 1}월만 산 사람`]], F => `움직인 거리의 ${P(F.mon[F.topMon] / F.total)}가 ${F.topMon + 1}월에 나왔어요`, P, "가장 많이 움직인 달이 한 해에서 차지하는 몫을 봐요", { o: 2, f: 1 }],
    ["sgg", "지역", "들른 시군구", F => F.sggN, [[10, "옆 동네까지 아는 사람"], [20, "지도 색칠 담당"], [40, "발자국 수집가"], [80, "전국구 발자국 수집가"], [125, "대한민국 절반을 밟은 사람"]], F => `시군구 ${F.sggAll}곳 중 ${F.sggN}곳에 들렀어요`, x => `${N(x)}곳`, "10분 넘게 머문 시군구를 세요", { f: 1 }],
    ["fresh", "지역", "처음 간 시군구", F => F.fresh || 0, [[3, "초행길에 나선 사람"], [8, "새 길을 찾는 사람"], [15, "초행길 전문가"], [30, "지도 빈칸 지우는 사람"]], F => `지난 기록에 없던 시군구가 ${F.fresh}곳이에요`, x => `${N(x)}곳`, "지난해들의 기록에 없던 시군구를 세요", { f: 1 }],
    ["again", "지역", "같은 고장에서 자고 온 여행", F => F.town1, [[4, "또 거기로 떠나는 사람"], [7, "두 번째 고향이 있는 사람"], [12, "반은 거기 사는 사람"]], F => `같은 고장에서 자고 온 여행이 ${F.town1}번이에요`, x => `${N(x)}번`, "같은 고장에서 하룻밤 넘게 묵은 여행을 세요", {}],
    ["sidoP", "지역", "자주 떠난 지역", F => F.sido1[1], [[4, F => `${F.sido1[0].slice(1)} 단골 여행자`], [8, F => `${F.sido1[0].slice(1)} 명예 주민`]], F => `${F.sido1[0].slice(1)} 쪽으로 떠난 여행이 ${F.sido1[1]}번이에요`, x => `${N(x)}번`, "같은 시도로 떠난 여행을 세요", { p: 1 }],
    ["land", "해외", "가 본 나라", F => F.years > 1 ? F.land : 0, [[1, "국경을 넘어 본 사람"], [3, "입국 도장 모으는 사람"], [5, "여권이 먼저 닳는 사람"], [10, "세계지도 색칠 담당"]], F => `기록 전체에서 나라 ${F.land}곳에 발을 디뎠어요`, x => `${N(x)}곳`, "전체 기간에 2시간 넘게 머문 나라를 세요. 조사는 평생 가 본 나라를 물어서, 기록보다 더 다니셨다면 실제로는 더 드물 수 있어요", { f: 1, sh: [[79, "land"], [56, "land"], [36, "land"], [15, "land"]] }],
    ["landY", "해외", "그해에 간 나라", F => F.years === 1 ? F.land : 0, [[2, "두 나라를 오간 사람"], [3, "입국 도장 모으는 사람"], [5, "여권이 먼저 닳는 사람"], [8, "세계지도 색칠 담당"]], F => `${F.y}년에 나라 ${F.land}곳에 발을 디뎠어요`, x => `${N(x)}곳`, "그해에 2시간 넘게 머문 나라를 세요", { f: 1 }],
    ["out", "해외", "해외로 떠난 여행", F => Math.floor(F.out / F.q + 1e-9), [[1, "로밍 켠 여행자"], [2, "출국장이 익숙한 사람"], [3, "환전 앱이 바쁜 사람"], [4, "공항이 환승역인 사람"]], F => F.years > 1 ? `해외로 떠난 여행이 모두 ${F.out}번이에요` : `해외로 ${F.out}번 떠났어요`, x => `${N(x)}번`, "한 해 동안 다른 나라에서 2시간 넘게 머문 여행을 세요. 2번부터는 한국 자료가 없어 영국 잉글랜드 조사와 견줘요", { f: 1, sh: [[31.5, "out1"], [29.4, "outN"], [15.6, "outN"], [9.2, "outN"]] }],
    ["landP", "해외", "자주 떠난 나라", F => F.land1[1], [[2, F => `${F.land1[0].slice(1)} 단골 여행자`], [4, F => `${F.land1[0].slice(1)} 명예 주민`]], F => `${F.land1[0].slice(1)}에 다녀온 여행이 ${F.land1[1]}번이에요`, x => `${N(x)}번`, "같은 나라로 떠난 여행을 세요", { p: 1 }],
    ["fly", "하늘", "비행기", F => F.flights, [[1, "하늘길을 아는 사람"], [4, "창가석 단골"], [8, "탑승구가 익숙한 사람"], [16, "구름 위가 편한 사람"], [30, "공항 붙박이"]], F => `비행기를 ${F.flights}번 탔어요`, x => `${N(x)}번`, "비행기로 움직인 횟수를 세요. 왕복은 두 번이에요", { note: [11, "fly"] }],
    ["train", "기차", "기차로 달린 거리", F => md(F, "train"), [[8e5, "기차표가 익숙한 사람"], [2e6, "승강장 단골"], [45e5, "승강장 붙박이"], [9288e3, "시베리아 횡단급 승객"], [2e7, "철길이 집인 사람"]], F => md(F, "train") >= 9288e3 ? `기차로 ${km(md(F, "train"))}, 시베리아 횡단철도는 9,288km예요` : `기차로 ${km(md(F, "train"))} 달렸어요`, km, "기차로 움직인 거리를 더해요. 지하철은 빼요", { src: R.sib.s }],
    ["sea", "바다와 섬", "바다 곁에 머문 날", F => F.seaN, [[2, "바다 보고 온 사람"], [6, "모래 털고 온 사람"], [12, "바다 앞에서 멈추는 사람"], [25, "밀물 시간을 아는 사람"], [50, "바다를 이웃으로 둔 사람"]], F => `여행하다 바다 곁에 머문 날이 ${F.seaN}일이에요`, x => `${N(x)}일`, "여행 중에 국내 해안 700m 안에서 20분 넘게 머문 날을 세요", {}],
    ["isle", "바다와 섬", "섬에서 잔 밤", F => F.island, [[1, "섬에서 잠든 사람"], [4, "섬에서 하루 더 묵는 사람"], [8, "섬이 편한 사람"], [15, "섬 시간으로 사는 사람"], [30, "반쯤 섬사람"]], F => `국내 섬에서 ${F.island}밤을 잤어요`, x => `${N(x)}밤`, "제주, 울릉, 옹진에서 잔 밤을 세요. 그곳에 사시면 빼요", {}],
    ["ship", "바다와 섬", "뱃길", F => md(F, "ship"), [[5e3, "갑판에 서 본 사람"], [3e4, "갑판 위의 여행자"], [1e5, "뱃멀미를 이긴 사람"], [3e5, "항로를 아는 사람"]], F => `뱃길로 ${km(md(F, "ship"))}를 건넜어요`, km, "배로 움직인 거리를 더해요", {}],
    ["walk", "걷기", "걸은 거리", F => md(F, "walk"), [[2e5, "골목을 아는 사람"], [437e3, "올레길 한 바퀴급 보행자"], [772e3, "산티아고까지 간 셈인 사람"], [15e5, "밑창이 먼저 닳는 사람"], [25e5, "어디든 걸어가는 사람"]], F => { const w = md(F, "walk"); return w >= 772e3 ? `${km(w)} 걸었어요. 산티아고 프랑스 길은 772km예요` : w >= 437e3 ? `${km(w)} 걸었어요. 제주올레 전체는 437km예요` : `${km(w)} 걸었어요`; }, km, "걷기로 기록된 거리를 더해요. 잉글랜드 조사의 한 해 평균은 약 346km예요", { src: "제주올레 " + R.olle.s + ", " + R.camino.s }],
    ["march", "걷기", "하루에 걸은 거리", F => F.maxWalk, [[8e3, "산책이 길어진 사람"], [12e3, "밥 먹고 한참 걷는 사람"], [2e4, "산책이라 우기는 행군가"], [3e4, "발바닥이 튼튼한 사람"], [42195, "마라톤 거리를 걸은 사람"]], F => `하루에 ${km(F.maxWalk)} 걸은 날이 있어요`, km, "가장 많이 걸은 하루를 봐요", { f: 1 }],
    ["bike", "자전거", "자전거로 달린 거리", F => md(F, "bike"), [[5e4, "두 바퀴로 산책하는 사람"], [2e5, "두 바퀴 유목민"], [633e3, "국토종주급 자전거꾼"], [15e5, "페달이 엔진인 사람"], [3e6, "사계절 자전거인 사람"]], F => md(F, "bike") >= 633e3 ? `자전거로 ${km(md(F, "bike"))}, 인천에서 부산까지는 633km예요` : `자전거로 ${km(md(F, "bike"))} 달렸어요`, km, "자전거로 움직인 거리를 더해요", { src: R.bike.s }],
    ["car", "운전", "차로 달린 거리", F => md(F, "car"), [[3e6, "드라이브를 아는 사람"], [8e6, "휴게소 미식가"], [16e6, "고속도로 세입자"], [25e6, "도로가 사무실인 사람"], [4e7, "계기판이 놀라는 사람"]], F => `차로 ${km(md(F, "car"))} 달렸어요`, km, "차로 움직인 거리를 더해요. 비사업용 자동차 평균은 하루 30.8km, 한 해로 치면 약 1만 1천km예요", { src: R.car.s }],
    ["ride", "버스와 지하철", "쉬는 날의 버스와 지하철", F => F.offAll >= 40 ? F.offBus / F.offAll : 0, [[.2, "환승을 아는 사람"], [.35, "맨 뒷자리 지정석"], [.5, "환승 지름길 박사"], [.65, "교통카드가 명함인 사람"], [.8, "노선도를 외운 사람"]], F => `쉬는 날 ${F.offAll}일 중 ${F.offBus}일은 버스나 지하철을 탔어요`, P, "일터나 학교에 간 날과 여행한 날을 빼고, 버스나 지하철을 탄 날의 몫을 봐요", { f: 1 }],
    ["way", "출퇴근과 등교", "편도 시간", F => F.ways >= 20 ? F.way : 0, [[60, "출근이 곧 여행인 사람"], [120, "하루를 길에서 여는 사람"]], F => `일터나 학교까지 보통 ${N(F.way)}분 걸렸어요`, x => `${N(x)}분`, "집을 나서서 일터나 학교에 닿기까지 걸린 시간의 가운데 값을 봐요. 들렀다 간 시간이 섞일 수 있어 어림값이에요", { f: 1, sh: [[20.3, "way"], [1.9, "way"]] }],
    ["same", "출퇴근과 등교", "일터나 학교에 간 날", F => F.work, [[120, "같은 길을 지킨 사람"]], F => `일터나 학교로 나선 날이 ${N(F.work)}일이에요`, x => `${N(x)}일`, "2시간 넘게 머무는 날이 많은 곳을 일터나 학교로 보고, 간 날을 세요", {}],
    ["moon", "출퇴근과 등교", "밤에 오간 출퇴근", F => F.nightWorkN, [[20, "밤에도 불 켜는 사람"], [60, "밤과 낮을 바꿔 사는 사람"], [120, "달 보고 출근하는 사람"]], F => `밤 10시부터 새벽 5시 사이에 일터나 학교를 오간 날이 ${N(F.nightWorkN)}일이에요`, x => `${N(x)}일`, "밤 10시부터 새벽 5시 사이에 일터나 학교를 오간 날을 세요", { o: 2 }],
    ["dawn", "새벽과 밤", "새벽에 나선 날", F => F.earlyN, [[4, "해보다 먼저 나선 사람"], [12, "첫차를 아는 사람"], [25, "새벽 공기 단골"], [50, "해돋이 출석왕"], [100, "새벽이 한낮인 사람"]], F => `출근과 등교를 빼고도 아침 7시 전에 나선 날이 ${N(F.earlyN)}일이에요`, x => `${N(x)}일`, "새벽 4시부터 7시 사이에 나선 날을 세요. 출퇴근과 등교는 빼요", {}],
    ["late", "새벽과 밤", "자정을 넘긴 날", F => F.lateN, [[5, "가끔 늦는 사람"], [12, "막차를 놓쳐 본 사람"], [26, "막차 이후의 주민"], [52, "야간 운행 담당"], [100, "밤이 한낮인 사람"]], F => `출퇴근을 빼고 자정 넘어 움직인 날이 ${N(F.lateN)}일이에요`, x => `${N(x)}일`, "자정부터 새벽 4시 사이에 움직인 날을 세요. 출퇴근은 빼요", {}],
    ["trips", "여행 방식", "국내여행 횟수", F => F.dom, [[4, "콧바람 쐬는 사람"], [8, "주말 계획 담당"], [13, "전국 평균 두 배 여행자"], [20, "집에 잘 없는 사람"], [30, "반쯤 길 위에 사는 사람"]], F => F.years > 1 ? `국내여행이 한 해 ${(F.dom / F.q).toFixed(1)}번꼴, 전국 평균은 6.5번이에요` : `국내여행 ${F.dom}번, 전국 평균은 한 해 6.5번이에요`, x => `${N(x)}번`, "자던 곳에서 45km 넘게 떨어지거나 20km 넘는 곳에서 자고 온 때를 세요. 조사와 세는 방법이 달라요", { src: R.trip.s }],
    ["nights", "여행 방식", "집 밖에서 잔 밤", F => F.nights, [[3, "가방 하나면 되는 사람"], [10, "캐리어가 늘 나와 있는 사람"], [25, "캐리어를 안 푸는 사람"], [50, "체크아웃이 익숙한 사람"], [100, "집이 여러 채인 듯한 사람"]], F => `집 밖에서 ${N(F.nights)}밤을 잤어요`, x => `${N(x)}밤`, "집에서 20km 넘게 떨어져 잔 밤을 세요", {}],
    ["long", "여행 방식", "가장 긴 여행", F => F.longest, [[3, "연차를 붙여 쓰는 사람"], [5, "일주일을 비운 사람"], [8, "한 번 가면 안 오는 여행자"], [15, "보름을 살고 온 사람"], [30, "한 달 살기 수료자"]], F => `가장 긴 여행이 ${F.longest}박이에요`, x => `${N(x)}박`, "가장 길게 떠난 여행을 봐요", { f: 1 }],
    ["short", "여행 방식", "1박이나 2박 여행", F => F.short, [[3, "1박 2일을 아는 사람"], [6, "1박 2일 단골"], [10, "1박 2일 상습 여행자"], [18, "세면도구가 늘 싸여 있는 사람"]], F => `1박이나 2박으로 떠난 여행이 ${F.short}번이에요`, x => `${N(x)}번`, "1박이나 2박으로 다녀온 여행을 세요", {}],
    ["oneday", "여행 방식", "당일치기", F => F.dayTrips, [[3, "저녁은 집에서 먹는 여행자"], [7, "당일치기 단골"], [13, "당일치기 장인"], [25, "하루가 48시간인 사람"]], F => `하루 만에 다녀온 먼 길이 ${F.dayTrips}번이에요`, x => `${N(x)}번`, "45km 넘게 떨어진 곳을 하루 만에 다녀온 날을 세요. 통근처럼 잦은 길은 빼요", {}],
    ["every", "여행 방식", "여행을 떠난 달", F => F.years === 1 ? F.tripMon : 0, [[6, "두 달에 한 번은 떠나는 사람"], [9, "달력에 여행부터 적는 사람"], [12, "열두 달 개근 여행자"]], F => `여행을 떠난 달이 ${F.tripMon}달이에요`, x => `${N(x)}달`, "여행을 한 번이라도 떠난 달을 세요", { f: 1 }],
    ["stay", "집과 쉬는 날", "집에서 보낸 쉬는 날", F => F.off >= 40 ? F.stay / F.off : 0, [[.4, "쉬는 날은 쉬는 사람"], [.55, "소파와 친한 사람"], [.7, "이불 밖은 신중한 사람"], [.8, "집이 제일 좋은 사람"], [.9, "현관문이 낯선 사람"]], F => `쉬는 날 ${F.off}일 중 ${F.stay}일을 집에서 보냈어요`, P, "일터나 학교에 간 날과 여행한 날을 빼고, 하루가 거의 다 기록된 쉬는 날만 봐요. 집에 20시간 넘게 있고 1km도 안 움직인 날이 집에서 보낸 날이에요", { f: 1 }],
    ["up", "지난 나", "지난해보다 는 정도", F => F.py ? F.total / F.pt : 0, [[1.2, "작년보다 조금 더 나간 사람"], [1.5, "작년의 나를 앞지른 사람"], [2, "작년의 두 배를 산 사람"], [3, "작년의 세 배를 산 사람"]], F => `${F.py}년보다 ${km(F.total - F.pt)} 더 다녔어요`, x => `${x.toFixed(1)}배`, "바로 앞 해와 움직인 거리를 견줘요. 두 해 모두 기록이 200일을 넘을 때만 봐요", { f: 1 }],
    ["down", "지난 나", "지난해보다 준 정도", F => F.py ? F.pt / F.total : 0, [[1.25, "숨 고르는 여행자"], [1.7, "쉬어 가는 해를 보낸 사람"]], F => `${F.py}년보다 ${km(F.pt - F.total)} 덜 다니고 쉬어 갔어요`, x => `${x.toFixed(1)}배`, "바로 앞 해와 움직인 거리를 견줘요. 두 해 모두 기록이 200일을 넘을 때만 봐요", { f: 1 }],
    ["best", "지난 나", "가장 많이 다닌 해", F => F.record || 0, [[2, "요즘 부쩍 다니는 사람"], [4, "기록을 새로 쓴 사람"], [8, "인생 최다 이동 보유자"]], F => `${F.recY}년부터의 기록에서 가장 많이 다닌 해예요`, x => `지난 ${N(x)}해`, "견줄 지난해가 많을수록 단계가 올라가요", { f: 1, o: 2 }],
    ["log", "거리", "기록이 남은 날", F => F.days, [[1, "드문드문 남긴 사람"], [120, "틈틈이 남긴 사람"], [330, "거의 매일 남긴 사람"]], F => `기록이 남은 날이 ${N(F.days)}일이에요`, x => `${N(x)}일`, "이동이나 머문 곳이 기록된 날을 세요", { z: 1 }]
  ].map(([id, c, m, v, st, l, u, why, o]) => {
    const e = EN && TITLES_EN.t[id], pct = u === P, times = id === "up" || id === "down"; if (!e) return { id, c, m, v, st, l, u, why, pct, times, ...o };
    if (e[1].length !== st.length) throw new Error("titles-en " + id); return { id, c: kindOf(c), m: e[0], v, st: st.map((q, i) => [q[0], e[1][i]]), l: e[2], u: e[3], why: e[4], pct, times, ...o };
  });

  /* 넘긴 단계의 칭호를 모두 주고, 잣대마다 가장 높은 단계를 앞에 둔다.
     대표 차례: ① 통계로 20% 이하인 칭호, 낮은 비율부터 ② 비율 자료가 없지만 3단계 이상, 높은 단계부터 ③ 50% 이하 ④ 2단계 ⑤ 나머지 */
  TL.titles = F => {
    const got = [], near = [], nm = q => typeof q[1] === "function" ? q[1](F) : q[1];
    for (const r of T) {
      const v = r.v(F), k = r.f ? 1 : F.q; if (!(v > 0)) continue; let i = -1; r.st.forEach((q, j) => { if (v >= q[0] * k * .99999) i = j; }); const nx = r.st[i + 1], left = nx && (r.pct || r.times ? tr(r.u(nx[0]) + "부터", "from " + r.u(nx[0])) : r.id === "best" ? "" : r.u(/km$/.test(r.u(1e6)) ? nx[0] * k - v : Math.ceil(nx[0] * k - v)) + tr(" 더", " more"));
      if (i < 0) { if (nx && v / nx[0] / k > .6 && left && !r.p) near.push({ c: r.c, n: nm(nx), u: `${r.m}${EN ? ":" : ""} ${left}`, s: v / nx[0] / k }); continue; }
      const last = r.st.length - 1; for (let j = i; j >= 0; j--) { const step = j + (r.o || 1), sh = r.sh && r.sh[j]; const t = sh ? sh[0] : 0, g = r.p ? 9 : r.z ? 8 : j < i ? 7 : t && t <= 20 ? 1 : !t && step > 2 ? 2 : t && t <= 50 ? 3 : !t && step > 1 ? 4 : 5;
        got.push({ id: r.id + (j === i ? "" : ":" + j), rid: r.id, top: j === i, c: r.c, m: r.m, n: nm(r.st[j]), l: r.l(F), p: r.p, step, src: sh ? S_[sh[1]].s : r.src && (r.id !== "train" || step > 3) && (r.id !== "bike" || step > 2) && (r.id !== "walk" || step > 1) ? r.src : "", sh: t ? { p: t, ...S_[sh[1]] } : null, note: r.note ? { p: r.note[0], ...S_[r.note[1]] } : null, why: EN ? `${r.why}.${F.q > 1.01 && r.id === "out" ? " Several years are viewed as a yearly average." : F.q > 1.01 && !r.f ? " When several years are combined, the bar rises with the number of years." : ""} You need ${r.u(r.st[j][0] * k)} and you have ${r.u(v)}.${r.id === "out" ? ` Trips on record: ${F.outs.slice(0, 6).map(([d, c]) => { const x = TL.dateOf(d); return `${c} (${MON[x.m - 1]} ${x.d}${F.years > 1 ? ", " + x.y : ""})`; }).join(", ")}${F.outs.length > 6 ? " and more" : ""}.` : r.id === "land" || r.id === "landY" ? ` Countries on record: ${F.lands.slice(0, 12).join(", ")}${F.lands.length > 12 ? " and more" : ""}.` : ""}` : `${r.why}.${F.q > 1.01 && r.id === "out" ? " 여러 해는 한 해 평균으로 봐요." : F.q > 1.01 && !r.f ? " 여러 해를 합쳐 볼 때는 기준도 햇수만큼 올려요." : ""} 기준은 ${r.u(r.st[j][0] * k)}, 내 기록은 ${r.u(v)}${/[번곳일밤박분달]$/.test(r.u(v)) ? "이에요" : "예요"}.${r.id === "out" ? ` 기록된 여행: ${F.outs.slice(0, 6).map(([d, c]) => { const x = TL.dateOf(d); return `${F.years > 1 ? x.y + "년 " : ""}${x.m}월 ${x.d}일 ${c}`; }).join(", ")}${F.outs.length > 6 ? " 등" : ""}.` : r.id === "land" || r.id === "landY" ? ` 기록된 나라: ${F.lands.slice(0, 12).join(", ")}${F.lands.length > 12 ? " 등" : ""}.` : ""}`, of: r.st.length - 1 + (r.o || 1), all: r.st.map((q, x) => [nm(q), r.u(q[0] * k), x <= i, r.id + (x === i ? "" : ":" + x), r.sh && r.sh[x] ? r.sh[x][0] + "%" : ""]), next: j === i && nx ? [nm(nx), left] : null, g, k: g * 1e4 + (g === 1 || g === 3 ? t * 10 : 500 - step * 100 - Math.min(90, 20 * Math.log2(v / (r.st[j][0] * k) + 1e-9))) }); }
    }
    got.sort((a, b) => a.k - b.k); return { got, near: near.sort((a, b) => b.s - a.s).slice(0, 4) };
  };
  /* 다른 기록과 견주기 */
  TL.versus = F => {
    const X = (d, r) => { const x = d / 1000 / r.km; return x >= 1 ? (Math.floor(x * 10) / 10).toFixed(1) + tr("배", "×") : Math.floor(x * 100) + "%"; }, w = md(F, "walk"), t = md(F, "train"), b = md(F, "bike"), L = [];
    L.push([`${tr("전체", "Total")} ${N(F.total / k_)}km`, R.earth, X(F.total, R.earth)]);
    if (w > 5e4) L.push([`${tr("걸은", "Walked")} ${N(w / k_)}km`, w > 772e3 ? R.camino : R.olle, X(w, w > 772e3 ? R.camino : R.olle)]);
    if (t > 2e5) L.push([`${tr("기차", "By train")} ${N(t / k_)}km`, t > 4e6 ? R.sib : R.gb, X(t, t > 4e6 ? R.sib : R.gb)]);
    if (b > 6e4) L.push([`${tr("자전거", "By bike")} ${N(b / k_)}km`, R.bike, X(b, R.bike)]);
    return L;
  };
}
