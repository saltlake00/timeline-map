/* 타임라인 파일 내보내기 안내. 기종마다 화면이 달라 눌러야 할 메뉴 이름을 순서대로 보여 주고,
   화면 그림은 실제 화면으로 확인한 것만 기종을 밝혀 그린다. 갤럭시 메뉴 순서: samsungsvc.co.kr/solution/618896 (2026-10-02 판)과 실제 갤럭시 한국어 화면(2026-12-31).
   메뉴 이름은 구글 도움말(support.google.com/maps/answer/6258979) 한국어판·영어판을 따른다. */
"use strict";
{
  const OR = tr("또는", "or");
  const scr = (t, rows, hit) => `<figure class="scr" aria-hidden="true"><figcaption>갤럭시 예시</figcaption><div>${t}</div>${rows.map((r, i) => `<div${i === hit ? ' class="hit"' : ""}>${r}${i === hit ? "<span>누르기</span>" : ""}</div>`).join("")}</figure>`;
  const tap = (...names) => `<p class="tap">${names.map(n => [].concat(n).map(x => `<b>${x}</b>`).join(`<span>${OR}</span>`)).join('<i aria-hidden="true">›</i>')}</p>`;
  const step = (n, h, p, s = "", pic = "") => `<li><em>${n}</em><div><h3>${h}</h3>${s}<p>${p}</p>${pic}</div></li>`;
  const LAST = (n, f) => step(n, "이 페이지에서 그 파일을 열어요", "아래 단추를 누르면 JSON 파일만 나와요. 방금 저장한 파일을 누르면 끝이에요. 안 보이면 단추 밑의 ‘파일이 안 보이거나 여러 개예요’를 눌러 주세요.", tap(f));
  const STEPS_KO = {
    android: [
      step(1, "휴대폰의 설정 앱에서 위치를 찾아요", "구글지도 앱이 아니라 휴대폰의 설정 앱이에요. 갤럭시는 ‘보안 및 개인정보 보호’ 아래에 있어요. 안 보이면 설정 화면의 검색(돋보기)으로 ‘위치’를 찾아보세요.", tap("설정", "위치"), scr("설정", ["보안 및 개인정보 보호", "위치", "안전 및 긴급"], 1)),
      step(2, "위치 서비스에서 타임라인을 찾아요", "‘개인’과 ‘보안 폴더’로 나뉘어 있으면 ‘개인’에서 찾으세요. 없으면 설정 화면의 검색(돋보기)으로 ‘타임라인’을 찾아보세요.", tap("위치 서비스", "타임라인"), scr("위치", ["앱 권한", "위치 서비스"], 1) + scr("위치 서비스", ["지진 알림", "타임라인", "Google 위치 공유"], 1)),
      step(3, "타임라인 데이터를 내보내요", "화면을 조금 내리면 있어요. 바로 아래 ‘타임라인 데이터 삭제하기’는 기록을 지우는 메뉴이니 누르지 않게 조심하세요. 중간에 화면 잠금을 한 번 더 확인할 수 있어요.", tap("타임라인 데이터 내보내기", "계속"), scr("타임라인", ["내 타임라인 보기", "타임라인 데이터 내보내기", "타임라인 데이터 삭제하기"], 1)),
      step(4, "저장할 폴더를 고르고 저장해요", "다운로드 폴더가 찾기 쉬워요. ‘내보내기 완료’ 알림이 뜨면 된 거예요. 이름은 보통 Timeline.json이고 휴대폰 언어에 따라 다를 수 있어요. 오래 쓰셨다면 수십 MB가 될 수 있어요.", tap("저장")),
      LAST(5, "Timeline.json")].join(""),
    iphone: [
      step(1, "구글지도 앱에서 설정을 열어요", "아이폰의 설정 앱이 아니라 구글지도 앱이에요. 프로필 사진은 오른쪽 위에 있어요.", tap("프로필 사진", "설정")),
      step(2, "위치와 개인 정보 메뉴로 들어가요", "앱 버전에 따라 이름이 달라요. 둘 중 보이는 쪽을 누르세요.", tap(["위치 및 개인 정보 보호", "개인 콘텐츠"])),
      step(3, "타임라인 데이터를 내보내요", "‘타임라인’이나 ‘위치 설정’ 부분에 있어요. 안 보이면 화면을 내려 보세요.", tap("타임라인 데이터 내보내기")),
      step(4, "파일에 저장을 골라요", "공유 화면에서 고르고 폴더를 정하세요. 파일 이름은 Timeline.json이나 location-history.json이에요.", tap("파일에 저장", "저장")),
      LAST(5, ["Timeline.json", "location-history.json"])].join("")
  };
  const Q_KO = [
    ["설정에 타임라인이 안 보여요", "먼저 구글지도 앱을 최신 버전으로 업데이트해 주세요. 안드로이드는 11.106, 아이폰은 6.93 이상이어야 해요. 저사양 기기용인 안드로이드 Go에서는 타임라인을 쓸 수 없어요."],
    ["백업 화면이 나왔어요", "구름 그림이 있는 백업 화면에서는 파일을 만들 수 없어요. 거기 있는 건 새 휴대폰으로 옮길 때 쓰는 암호화된 사본이에요. 뒤로 나와서 위 순서대로 들어가 주세요."],
    ["구글 계정만 연결하면 안 되나요?", "안 돼요. 타임라인 기록은 구글 계정이 아니라 휴대폰에 저장돼 있어서, 휴대폰에서 파일로 꺼내야 해요. 컴퓨터에서도 꺼낼 수 없어요."],
    ["기록이 비어 있거나 최근 것만 있어요", "타임라인은 처음에 꺼져 있고, 켠 뒤부터 기록돼요. 자동 삭제를 3개월로 두셨다면 그 전 기록은 지워져서 되살릴 수 없어요. 구글지도에서 프로필 사진, 내 타임라인을 누르면 기록이 있는지 볼 수 있어요."],
    ["이 파일을 열어도 안전한가요?", "파일은 이 페이지를 연 기기 안에서만 읽고 어디로도 보내지 않아요. 페이지를 만든 사람도 볼 수 없어요. 파일에는 집과 다닌 곳이 들어 있으니 다른 사람에게 보내지 말고, 다 쓰면 지우세요."]
  ];
  const LAST_EN = (n, f) => step(n, "Open the file on this page", "The button below lists JSON files only. Tap the file you just saved and you are done. If it is missing, tap “I can't see my file, or I have several” under the button.", tap(f));
  const STEPS_EN = {
    android: [
      step(1, "Find Location in your phone's Settings app", "This is the phone's own Settings app, not Google Maps. If you don't see it, use the search in Settings to look for “Location”.", tap("Settings", "Location")),
      step(2, "Find Timeline in Location services", "It may be near the bottom, so scroll all the way down. If you see Personal and Secure Folder tabs, look under Personal. If it is still missing, search for “Timeline” in Settings.", tap("Location services", "Timeline")),
      step(3, "Export your Timeline data", "Scroll down a little to find it. Be careful not to tap Delete Timeline data just below, which erases your records. The phone may ask for your screen lock again.", tap("Export Timeline data", "Continue")),
      step(4, "Choose a folder and save", "Downloads is easy to find later. You are set when the “Export complete” notice appears. The file is usually named Timeline.json, though the name can differ by phone language. It can be tens of MB if you have used Timeline for years.", tap("Save")),
      LAST_EN(5, "Timeline.json")].join(""),
    iphone: [
      step(1, "Open Settings in the Google Maps app", "This is inside Google Maps, not the iPhone's own Settings. Your profile picture is at the top right.", tap("Profile picture", "Settings")),
      step(2, "Go to Location & privacy", "The name depends on the app version. Tap whichever you see.", tap(["Location & privacy", "Personal content"])),
      step(3, "Export your Timeline data", "It is under the Timeline heading. Scroll down if you don't see it.", tap("Export Timeline data")),
      step(4, "Choose Save to Files", "Pick it in the share sheet, then choose a folder. The file is named Timeline.json or location-history.json.", tap("Save to Files", "Save")),
      LAST_EN(5, ["Timeline.json", "location-history.json"])].join("")
  };
  const Q_EN = [
    ["I can't find Timeline in Settings", "First update the Google Maps app. You need version 11.106 or later on Android, or 6.93 or later on iPhone. Timeline is not available on Android Go devices."],
    ["I ended up on a backup screen", "The backup screen with the cloud icon can't make a file. It holds an encrypted copy for moving to a new phone. Go back and follow the steps above."],
    ["Can't I just connect my Google account?", "No. Timeline is stored on your phone, not in your Google account, so you have to export it from the phone. A computer can't export it either."],
    ["My Timeline is empty or only has recent days", "Timeline is off at first and records only after you turn it on. If auto-delete is set to 3 months, older records are gone and can't be restored. To check, open Google Maps, tap your profile picture and then Your Timeline."],
    ["Is it safe to open this file here?", "The file is read only on the device where you opened this page and is never sent anywhere. The person who made this page can't see it either. It contains your home and the places you went, so don't share it, and delete it when you are done."]
  ];
  const STEPS = EN ? STEPS_EN : STEPS_KO, Q = EN ? Q_EN : Q_KO;
  TL.howto = os => `<h1>${tr("휴대폰에서 파일 하나만 꺼내면 돼요", "You only need one file from your phone")}</h1><p class="small">${tr("구글지도 타임라인이 켜져 있던 동안의 길이 파일에 담겨요.", "It holds the routes recorded while Google Maps Timeline was on.")}</p><div class="seg"><button class="pill" data-os="android" aria-pressed="${os === "android"}">${tr("안드로이드", "Android")}</button><button class="pill" data-os="iphone" aria-pressed="${os === "iphone"}">${tr("아이폰", "iPhone")}</button></div><p class="note">${tr("휴대폰 기종과 앱 버전에 따라 화면 모양과 메뉴 이름이 조금 달라요. 아래 이름과 비슷한 메뉴를 차례로 찾아 누르세요.", "Screens and menu names vary a little by phone and app version. Look for menus with names like these and tap them in order.")}</p>
    <ol class="steps">${STEPS[os]}</ol><h2>${tr("막히셨나요?", "Stuck?")}</h2>${Q.map(([q, a], i) => `<details class="faq"${i ? "" : " open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}`;
}
