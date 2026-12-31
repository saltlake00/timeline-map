/* 언어. 처음에는 기기 언어를 따르고, 고르면 이 기기에 기억한다. 주소에 ?lang=en 이나 ?lang=ko 를 붙이면 그 언어로 연다. */
"use strict";
const LANG_PICK = (() => { try { return localStorage.getItem("tl:lang") || ""; } catch { return ""; } })();
const LANG = (() => {
  const ok = x => x === "ko" || x === "en" ? x : "", q = ok(new URLSearchParams(location.search).get("lang")) || ok(LANG_PICK); if (q) return q;
  for (const l of navigator.languages || [navigator.language || ""]) { const k = ok(String(l).toLowerCase().slice(0, 2)); if (k) return k; }
  return "en";
})();
const EN = LANG === "en", tr = (ko, en) => EN ? en : ko;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const plu = (n, one, many = one + "s") => `${typeof n === "number" ? n.toLocaleString("en-US") : n} ${+String(n).replace(/,/g, "") === 1 ? one : many}`;
const SAMPLE = tr("지어낸 예시 기록", "Made-up sample data");
document.documentElement.lang = LANG;

/* 고른 언어로 다시 연다. pick: "ko" · "en" · "" (기기 언어) */
function setLang(pick) {
  try { pick ? localStorage.setItem("tl:lang", pick) : localStorage.removeItem("tl:lang"); } catch {}
  const u = new URL(location.href); u.searchParams.delete("lang"); let kept = ""; try { kept = localStorage.getItem("tl:lang") || ""; } catch {}
  if (pick && kept !== pick) u.searchParams.set("lang", pick); // 저장이 막힌 브라우저
  u.href === location.href ? location.reload() : location.replace(u.href);
}

/* index.html 의 글을 영어로 바꾼다 */
function translatePage() {
  if (!EN) return;
  const D = {
    "나의 이동지도": "My Travel Map", "이동 지도": "Travel map", "다닌 길과 머문 곳을 그린 지도": "Map of the routes you took and the places you stayed", "연도 고르기": "Choose a year", "지도를 불러오고 있어요": "Loading the map",
    "전체 보기": "Fit everything", "확대": "Zoom in", "축소": "Zoom out", "파일을 읽고 있어요": "Reading your file", "읽은 정도": "Reading progress", "재생": "Play", "날짜 옮기기": "Move through the year", "지도 크게 보기": "Enlarge the map",
    "한 해": "Year", "칭호": "Titles", "여행": "Trips", "장소": "Places", "저장·설정": "Settings", "정산 이미지": "Recap image", "저장하기": "Save", "닫기": "Close", "다닌 길과 거리를 한 장으로 정리한 이미지": "A one-page recap of your routes and distance",
    "모양": "Style", "사진": "Photo", "색": "Color", "글": "Text", "이미지에 넣을 한마디": "A line to put on the image", "한마디 (비워 두면 안 들어가요)": "Add a line (optional)", "더 보기": "More", "맞추기": "Adjust", "크기": "Size", "기간": "Period", "여행지": "Places", "집 주변": "Home",
    "사진 고르기": "Choose a photo", "고른 사진. 옆으로 넘겨요": "Chosen photos. Swipe sideways", "더 넣기": "Add more", "이 사진 쓰기": "Use this photo", "파일 만드는 법": "How to get the file", "여기에 놓으면 지도를 그려요": "Drop it to draw your map",
    "여행지 사진 찾기": "Find travel photos", "저작권이 없는 사진(CC0·퍼블릭 도메인)만 찾아요. 누른 지역 이름만 위키미디어 공용에 보내고, 이동 기록은 보내지 않아요.": "Only copyright-free photos (CC0 or public domain) are shown. Only the place name you tap is sent to Wikimedia Commons, never your records."
  };
  document.title = D["나의 이동지도"];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { const t = n.nodeValue.trim(); if (D[t] && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.nodeValue = n.nodeValue.replace(t, D[t]); }
    else for (const a of ["aria-label", "placeholder", "alt"]) { const t = n.getAttribute(a); if (t && D[t]) n.setAttribute(a, D[t]); }
  }
}
