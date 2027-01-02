/* free.js — 01-02 님 작업지시서 "일부 무료 공개 + 나머지 흐림 잠금"
   무료로 선명하게 보여 줄 범위를 여기 한 곳에서만 정해. 숫자만 바꾸면 사이트 전체가 따라 바뀜.
   · 잠긴 카드는 40×60 흐린 그림(…/b/번호.webp)만 불러와. 선명한 원본 주소는 화면 코드에 안 넣음.
   · 정적 호스팅이라 원본 파일 자체를 숨길 수는 없음(주소를 알면 열림) → 완전 차단은 서버 붙인 뒤. */
(function () {
  var F = window.HB_FREE = {
    /* 한밤타로 유료 덱: 덱 페이지에서 선명하게 보여 줄 카드 (0 바보 · 18 달 · 19 태양) */
    tarotPreview: [0, 18, 19],
    /* 한밤사주 60갑자: 누구나 선명하게 보는 대표 샘플 (1 갑자 · 44 정미 = 2027년 카드) */
    sajuSamples: [1, 44],
    /* 유료 상세 풀이 미리보기: 선명하게 보여 줄 요약 줄 수 */
    deepLines: 3,
    /* 결제·잠금 해제 버튼 바로 위 한 줄 */
    notice: "디지털 콘텐츠 특성상 열람·이용이 시작되면 청약철회가 제한됩니다. 미리보기와 동일한 구성으로 제공됩니다."
  };
  var MINE = "hb.sjMine";
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* 오늘의 일진 카드 번호 (한국 시각 자정에 바뀜). 기준: 2026-12-30 = 무인(15번) */
  F.sajuToday = function () {
    var k = new Date(Date.now() + 9 * 36e5), n = Math.round(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) / 864e5 - Date.UTC(2026, 11, 30) / 864e5);
    return ((14 + n) % 60 + 60) % 60 + 1;
  };
  /* 내 일주 카드 (영구 소장): 처음 펼친 내 사주 또는 이 기기에 저장한 내 사주의 일주 */
  F.sajuMine = function () { var v = +g(MINE); return v >= 1 && v <= 60 ? v : 0; };
  F.setMine = function (no, force) { no = +no; if (!(no >= 1 && no <= 60)) return; if (!force && F.sajuMine()) return; try { localStorage.setItem(MINE, String(no)); } catch (e) {} };
  F.sajuFree = function (no) { no = +no; return F.sajuSamples.indexOf(no) >= 0 || no === F.sajuToday() || no === F.sajuMine(); };
  /* 한밤타로 덱: 가진 덱인지 (로그인 때 auth.js 가 mtOwnDecks 에 적음) */
  F.ownDeck = function (id) { try { return JSON.parse(g("mtOwnDecks") || "[]").indexOf(id) >= 0; } catch (e) { return false; } };
  /* 서재 글처럼 미리 만든 페이지: data-gz 붙은 잠긴 카드 중 무료인 것만 원본으로 바꿔 끼움 */
  F.unlockSaju = function (root) {
    var a = (root || document).querySelectorAll("[data-gz]");
    for (var i = 0; i < a.length; i++) {
      var el = a[i], no = +el.getAttribute("data-gz"); if (!F.sajuFree(no)) continue;
      var im = el.querySelector("img"); if (im) im.src = "/assets/saju/cards/" + (no < 10 ? "0" : "") + no + ".webp";
      el.removeAttribute("data-gz"); el.classList.remove("gzl");
    }
  };
})();
