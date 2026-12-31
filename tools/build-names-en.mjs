// 영문 지명 표(geo/names-en.json)를 만든다. 순서는 geo/*.json 의 목록과 같다.
// 쓰는 법: node tools/build-names-en.mjs <ne_10m_populated_places.geojson>
// 나라: 브라우저 표준 지역 이름(Intl) + 아래 표 · 도시: Natural Earth NAME_EN · 한국 행정구역: 로마자 표기법
import fs from "node:fs";
const J = p => JSON.parse(fs.readFileSync(p, "utf8")), dir = new URL("../geo/", import.meta.url);
const kr = J(new URL("kr.json", dir)), world = J(new URL("world.json", dir)), cities = J(new URL("cities.json", dir)), ne = J(process.argv[2]);

/* 로마자 표기법 */
const ON = ["g","kk","n","d","tt","r","m","b","pp","s","ss","","j","jj","ch","k","t","p","h"], VO = ["a","ae","ya","yae","eo","e","yeo","ye","o","wa","wae","oe","yo","u","wo","we","wi","yu","eu","ui","i"];
const CO = ["","k","k","k","n","n","n","t","l","k","m","l","l","l","p","l","m","p","p","t","t","ng","t","t","k","t","p","t"];
const LINK = { 1:"g",2:"kk",3:"ks",4:"n",5:"nj",6:"n",7:"d",8:"r",9:"lg",10:"lm",11:"lb",12:"ls",13:"lt",14:"lp",15:"r",16:"m",17:"b",18:"ps",19:"s",20:"ss",21:"ng",22:"j",23:"ch",24:"k",25:"t",26:"p",27:"" };
function run(s) {
  const a = [...s].map(c => { const n = c.charCodeAt(0) - 0xac00; return [Math.floor(n / 588), Math.floor(n % 588 / 28), n % 28]; }); let r = "";
  a.forEach(([o, v, c], i) => {
    if (!i) r += o === 5 ? "r" : ON[o];
    r += VO[v]; const nx = a[i + 1]; if (!nx) { r += CO[c]; return; }
    const n = nx[0]; let k = CO[c], t = ON[n];
    if (c && n === 11) { r += LINK[c]; return; }
    if (n === 2 || n === 6) { if (k === "k") k = "ng"; else if (k === "t") k = "n"; else if (k === "p") k = "m"; else if (k === "l" && n === 2) t = "l"; }
    else if (n === 5) { if (k === "n" || k === "l") { k = "l"; t = "l"; } else if (k) { t = "n"; if (k === "k") k = "ng"; else if (k === "t") k = "n"; else if (k === "p") k = "m"; } }
    r += k + t;
  });
  return r;
}
const cap = s => s[0].toUpperCase() + s.slice(1), SUF = { 동:"dong", 읍:"eup", 면:"myeon", 구:"gu", 시:"si", 군:"gun", 가:"ga" };
function rom(n) {
  if (/ /.test(n)) { const [a, ...b] = n.split(" "); return rom(b.join(" ")) + ", " + rom(a); } // "장안구 파장동"
  let tail = "", s = n; for (let i = 0; i < 2; i++) { const e = s.at(-1); if (s.length > 1 && SUF[e] && (i === 0 || (e === "가" && /\d가$/.test(s)))) { tail = "-" + SUF[e] + tail; s = s.slice(0, -1); } else break; }
  const p = s.match(/[가-힣]+|[^가-힣]+/g).map((x, i, l) => /[가-힣]/.test(x) ? (i && /[·.]$/.test(l[i - 1]) ? cap(run(x)) : i ? "-" + run(x) : cap(run(x))) : /^\d/.test(x) ? " " + x : x);
  return p.join("") + tail;
}
const SIDO = { 서울특별시:"Seoul", 부산광역시:"Busan", 대구광역시:"Daegu", 인천광역시:"Incheon", 전남광주통합특별시:"Jeonnam·Gwangju", 대전광역시:"Daejeon", 울산광역시:"Ulsan", 세종특별자치시:"Sejong", 경기도:"Gyeonggi", 강원특별자치도:"Gangwon", 충청북도:"Chungbuk", 충청남도:"Chungnam", 경상북도:"Gyeongbuk", 경상남도:"Gyeongnam", 제주특별자치도:"Jeju", 전북특별자치도:"Jeonbuk" };

/* 나라 */
const LAND = { "데켈리아 지역":"Dhekelia", 중화인민공화국:"China", 팔레스타인:"Palestine", 소말릴란드:"Somaliland", 조선민주주의인민공화국:"North Korea", "콩고 공화국":"Republic of the Congo", "콩고 민주 공화국":"DR Congo", "남아프리카 공화국":"South Africa", 터키:"Türkiye", "중앙아프리카 공화국":"Central African Republic", 에리트레아:"Eritrea", "관타나모만 해군 기지":"Guantanamo Bay", "브라질리안 아일랜드":"Brazilian Island", 홍콩:"Hong Kong", 북키프로스:"Northern Cyprus", "유엔 키프로스 완충 지대":"Cyprus UN Buffer Zone", "시아첸 빙하":"Siachen Glacier", 바이코누르:"Baikonur", 아크로티리:"Akrotiri", "사우던 파타고니안 아이스 필드":"Southern Patagonian Ice Field", "비르 타윌":"Bir Tawil", 남극:"Antarctica", 누벨칼레도니:"New Caledonia", 중화민국:"Taiwan", "프랑스령 남방 및 남극":"French Southern and Antarctic Lands", "세인트빈센트 그레나딘":"Saint Vincent and the Grenadines", "도미니카 연방":"Dominica", "미국령 군소 제도":"U.S. Minor Outlying Islands", 몬트세랫:"Montserrat", 저지섬:"Jersey", 건지섬:"Guernsey", "호주령 인도양 지역":"Australian Indian Ocean Territories", "왈리스 푸투나":"Wallis and Futuna", "미크로네시아 연방":"Micronesia", 아메리칸사모아:"American Samoa", "북마리아나 제도":"Northern Mariana Islands", "산호해 제도":"Coral Sea Islands", 웨이크섬:"Wake Island", 마카오:"Macao", "애시모어 카르티에 제도":"Ashmore and Cartier Islands", "바호 누에보 뱅크":"Bajo Nuevo Bank", "세라냐 뱅크":"Serranilla Bank", "스카버러 암초":"Scarborough Shoal" };
{ const c = new Intl.DisplayNames("ko", { type: "region" }), e = new Intl.DisplayNames("en", { type: "region" }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const k = String.fromCharCode(a, b), n = c.of(k); if (n !== k && !LAND[n]) LAND[n] = e.of(k); } }
const CITY = { 알타이: "Altai", 다르항: "Darkhan", 리즈번: "Lisburn", "시에라 모자다": "Sierra Mojada", 주이나: "Juína" };
const land = world.c.map(([n]) => LAND[n] || (console.log("나라 이름 없음:", n), n));

/* 도시: 좌표와 한국어 이름이 같은 곳 */
const at = new Map; for (const f of ne.features) { const p = f.properties, [x, y] = f.geometry.coordinates, k = Math.round(x * 10) + "," + Math.round(y * 10); at.has(k) || at.set(k, []); at.get(k).push({ x, y, ko: p.NAME_KO, en: p.NAME_EN || p.NAME }); }
let exact = 0, near = 0; const none = [];
const city = cities.map(([n, x, y]) => { let L = []; for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) L.push(...at.get(Math.round(x * 10) + i + "," + (Math.round(y * 10) + j)) || []); L = L.map(q => ({ ...q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d); const m = L.find(q => q.ko === n && q.d < .4) || null; if (m) { exact++; return m.en; } if (L[0] && L[0].d < .02) { near++; return L[0].en; } none.push(n); return CITY[n] || ""; });
const out = { sido: kr.sido.map(([n]) => SIDO[n]), sgg: kr.sgg.map(([n]) => n === "세종시" ? "Sejong" : rom(n)), emd: kr.emd.map(([n]) => rom(n)), land, city };
fs.writeFileSync(new URL("names-en.json", dir), JSON.stringify(out));
console.log({ 도시_이름일치: exact, 도시_좌표일치: near, 도시_못맞춤: none.length }, none.slice(0, 10));
const bad = Object.entries(out).map(([k, l]) => [k, l.length, l.filter(s => !s || /[가-힣]|undefined/.test(s)).length]); console.log("목록, 개수, 빈칸·한글", bad);
const show = w => { const i = kr.emd.findIndex(q => q[0] === w); return w + "=" + (i < 0 ? rom(w) + "(목록밖)" : out.emd[i]); };
console.log(["신림동","공릉1동","종로1·2·3·4가동","왕십리도선동","청량리동","역삼1동","금호2·3가동","을지로동","독립문동","압구정동","묵호동","별내동"].map(show).join(" "));
console.log(out.sgg.join(" ")); console.log("특이:", kr.emd.map((q, i) => [q[0], out.emd[i]]).filter(q => /[^가-힣0-9]/.test(q[0])).slice(0, 40).map(q => q.join("=")).join(" "));
