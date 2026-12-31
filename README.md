# 나의 이동지도 · My Travel Map

**https://saltlake00.github.io/timeline-map/**

구글지도 타임라인 파일을 열어 한 해 동안 다닌 길을 지도, 정산 이미지, 영상으로 만드는 웹페이지입니다.

- 파일은 연 기기 안에서만 읽고 서버로 보내지 않습니다.
- 화면은 기기 언어에 따라 한국어나 영어로 열리고, 오른쪽 위 단추로 바꿀 수 있습니다. 주소에 `?lang=ko`나 `?lang=en`을 붙여도 됩니다.
- 「여행지 사진 찾기」에서 지역을 누르면 그 지역 이름만 위키미디어 공용에 보내 저작권이 없는 사진을 찾습니다.
- 처음 보이는 기록은 지어낸 예시입니다.

Open your Google Maps Timeline file and turn a year of travel into a map, a recap image and a short video.

- The file is read only on your device and never uploaded.
- The page follows your device language (Korean or English). Use the button at the top right to switch, or add `?lang=ko` or `?lang=en` to the address.
- "Find travel photos" sends only the place name you tap to Wikimedia Commons and shows copyright-free photos.
- The records shown at first are made up.

## 실행 · Run locally

```
python -m http.server 8000
```

## 파일 · Files

| 파일 | 하는 일 |
| --- | --- |
| `i18n.js` | 언어 고르기, `index.html` 영문 |
| `parser.js` | 타임라인 파일 읽기 (안드로이드, 아이폰, 예전 테이크아웃) |
| `analyze.js` `map.js` | 지명 찾기와 한 해 정리, 지도 그리기 |
| `titles.js` `titles-en.js` | 칭호 규칙과 한국어 글, 영어 글 |
| `poster.js` `photos.js` `stock.js` | 정산 이미지, 내 사진 맞추기, 여행지 사진 찾기 |
| `howto.js` `app.js` | 파일 만드는 법, 화면 |
| `tools/build-names-en.mjs` | 영문 지명 표 `geo/names-en.json` 만들기 |

색은 흰색·회색 바탕에 파랑 하나만 강조색으로 씁니다. 화면 색은 `index.html`의 `:root`, 정산 이미지 색은 `poster.js`의 `TL.INKS`에 있습니다.

## 자료 · Data

- 한국 행정구역 경계: 통계청 SGIS(공공누리 제1유형), [vuski/admdongkor](https://github.com/vuski/admdongkor)(CC BY 4.0), 단순화함
- 세계 경계와 도시: [Natural Earth](https://www.naturalearthdata.com/)(퍼블릭 도메인)
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard)(SIL Open Font License 1.1)
