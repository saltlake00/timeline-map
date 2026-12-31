/* 타임라인 파일 내보내기 안내. 화면 그림은 메뉴 순서를 보여 주려고 새로 그린 것이다. */
"use strict";
{
  const scr = (t, rows, hit) => `<div class="scr" aria-hidden="true"><div>${t}</div>${rows.map((r, i) => `<div${i === hit ? ' class="hit"' : ""}>${r}${i === hit ? `<span>${tr("누르기", "Tap")}</span>` : ""}</div>`).join("")}</div>`;
  const step = (n, h, p, s = "") => `<li><em>${n}</em><div><h3>${h}</h3><p>${p}</p></div>${s}</li>`;
  const LAST = (n, t, f) => step(n, "이 페이지에서 그 파일을 열어요", "아래 단추를 누르면 JSON 파일만 나와요. 방금 저장한 파일을 누르면 끝이에요. 안 보이면 단추 밑의 ‘파일이 안 보이거나 여러 개예요’를 눌러 주세요.", scr(t, [f], 0));
  const STEPS_KO = {
    android: [
      step(1, "휴대폰 설정에서 위치를 열어요", "구글지도 앱이 아니라 휴대폰의 설정 앱이에요.", scr("설정", ["연결", "위치", "보안 및 개인정보 보호"], 1)),
      step(2, "위치 서비스, 타임라인으로 들어가요", "안 보이면 설정 위쪽 검색창에 ‘타임라인’을 쳐 보세요.", scr("위치 서비스", ["지진 알림", "타임라인", "Google 위치 정확도"], 1)),
      step(3, "타임라인 데이터 내보내기를 눌러요", "계속을 누르면 화면 잠금을 한 번 더 확인할 수 있어요.", scr("타임라인", ["타임라인 데이터 내보내기", "타임라인 데이터 삭제"], 0)),
      step(4, "다운로드 폴더에 저장해요", "‘내보내기 완료’ 알림이 뜨면 된 거예요. 이름은 보통 Timeline.json이고, 오래 쓰셨다면 수십 MB가 될 수 있어요."),
      LAST(5, "최근", "Timeline.json")].join(""),
    iphone: [
      step(1, "구글지도 앱에서 설정을 열어요", "오른쪽 위 프로필 사진을 누르면 설정이 나와요.", scr("프로필 사진", ["내 타임라인", "설정", "도움말 및 의견"], 1)),
      step(2, "개인 콘텐츠로 들어가요", "앱 버전에 따라 ‘위치 및 개인 정보 보호’로 나오기도 해요.", scr("설정", ["알림", "개인 콘텐츠", "내비게이션"], 1)),
      step(3, "타임라인 데이터 내보내기를 눌러요", "‘위치 설정’ 묶음 안에 있어요.", scr("위치 설정", ["타임라인 데이터 자동 삭제", "타임라인 데이터 내보내기"], 1)),
      step(4, "파일에 저장을 골라요", "공유 화면에서 ‘파일에 저장’을 누르고 폴더를 고르세요. 파일 이름은 location-history.json이에요."),
      LAST(5, "최근 항목", "location-history.json")].join("")
  };
  const Q_KO = [
    ["백업 화면이 나왔어요", "구름 그림이 있는 백업 화면에서는 파일을 만들 수 없어요. 거기 있는 건 새 휴대폰으로 옮길 때 쓰는 암호화된 사본이에요. 뒤로 나와서 위 순서대로 들어가 주세요."],
    ["구글 계정만 연결하면 안 되나요?", "안 돼요. 타임라인 기록은 구글 계정이 아니라 휴대폰에 저장돼 있어서, 휴대폰에서 파일로 꺼내야 해요. 컴퓨터에서도 꺼낼 수 없어요."],
    ["기록이 비어 있거나 최근 것만 있어요", "타임라인은 처음에 꺼져 있고, 켠 뒤부터 기록돼요. 자동 삭제를 3개월로 두셨다면 그 전 기록은 지워져서 되살릴 수 없어요. 구글지도에서 프로필 사진, 내 타임라인을 누르면 기록이 있는지 볼 수 있어요."],
    ["이 파일을 열어도 안전한가요?", "파일은 이 페이지를 연 기기 안에서만 읽고 어디로도 보내지 않아요. 페이지를 만든 사람도 볼 수 없어요. 파일에는 집과 다닌 곳이 들어 있으니 다른 사람에게 보내지 말고, 다 쓰면 지우세요."]
  ];
  const LAST_EN = (n, t, f) => step(n, "Open the file on this page", "The button below lists JSON files only. Tap the file you just saved and you are done. If it is missing, tap “I can't see my file, or I have several” under the button.", scr(t, [f], 0));
  const STEPS_EN = {
    android: [
      step(1, "Open Location in your phone's Settings", "This is the phone's own Settings app, not Google Maps.", scr("Settings", ["Connections", "Location", "Security and privacy"], 1)),
      step(2, "Go to Location services, then Timeline", "If you can't find it, search for “Timeline” at the top of Settings.", scr("Location services", ["Earthquake alerts", "Timeline", "Google Location Accuracy"], 1)),
      step(3, "Tap Export Timeline data", "After you tap Continue, the phone may ask for your screen lock again.", scr("Timeline", ["Export Timeline data", "Delete Timeline data"], 0)),
      step(4, "Save it to your Downloads folder", "You are set when the “Export complete” notice appears. The file is usually named Timeline.json and can be tens of MB if you have used Timeline for years."),
      LAST_EN(5, "Recent", "Timeline.json")].join(""),
    iphone: [
      step(1, "Open Settings in the Google Maps app", "Tap your profile picture at the top right to find Settings.", scr("Profile picture", ["Your Timeline", "Settings", "Help & feedback"], 1)),
      step(2, "Go to Personal content", "Some versions call it “Location & privacy”.", scr("Settings", ["Notifications", "Personal content", "Navigation"], 1)),
      step(3, "Tap Export Timeline data", "It is in the Location settings group.", scr("Location settings", ["Automatically delete Timeline data", "Export Timeline data"], 1)),
      step(4, "Choose Save to Files", "In the share sheet, tap Save to Files and pick a folder. The file is named location-history.json."),
      LAST_EN(5, "Recents", "location-history.json")].join("")
  };
  const Q_EN = [
    ["I ended up on a backup screen", "The backup screen with the cloud icon can't make a file. It holds an encrypted copy for moving to a new phone. Go back and follow the steps above."],
    ["Can't I just connect my Google account?", "No. Timeline is stored on your phone, not in your Google account, so you have to export it from the phone. A computer can't export it either."],
    ["My Timeline is empty or only has recent days", "Timeline is off at first and records only after you turn it on. If auto-delete is set to 3 months, older records are gone and can't be restored. To check, open Google Maps, tap your profile picture and then Your Timeline."],
    ["Is it safe to open this file here?", "The file is read only on the device where you opened this page and is never sent anywhere. The person who made this page can't see it either. It contains your home and the places you went, so don't share it, and delete it when you are done."]
  ];
  const STEPS = EN ? STEPS_EN : STEPS_KO, Q = EN ? Q_EN : Q_KO;
  TL.howto = os => `<h1>${tr("휴대폰에서 파일 하나만 꺼내면 돼요", "You only need one file from your phone")}</h1><p class="small">${tr("구글지도 타임라인이 켜져 있던 동안의 길이 파일에 담겨요.", "It holds the routes recorded while Google Maps Timeline was on.")}</p><div class="seg"><button class="pill" data-os="android" aria-pressed="${os === "android"}">${tr("안드로이드", "Android")}</button><button class="pill" data-os="iphone" aria-pressed="${os === "iphone"}">${tr("아이폰", "iPhone")}</button></div>
    <ol class="steps">${STEPS[os]}</ol><p class="small" style="margin-top:18px">${tr("그림은 순서를 보여 주려고 그린 거예요. 메뉴 이름과 차례는 휴대폰과 앱 버전에 따라 조금 달라요.", "The pictures are drawings that show the order. Menu names and order vary a little by phone and app version.")}</p><h2>${tr("막히셨나요?", "Stuck?")}</h2>${Q.map(([q, a], i) => `<details class="faq"${i ? "" : " open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}`;
}
