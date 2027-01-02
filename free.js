/* free.js — 01-02 님 작업지시서 "일부 무료 공개 + 나머지 흐림 잠금"
   무료로 선명하게 보여 줄 범위를 여기 한 곳에서만 정해. 숫자만 바꾸면 사이트 전체가 따라 바뀜.
   · 잠긴 카드는 40×60 흐린 그림(…/b/번호.webp)만 불러와. 선명한 원본 주소는 화면 코드에 안 넣음.
   · 정적 호스팅이라 원본 파일 자체를 숨길 수는 없음(주소를 알면 열림) → 완전 차단은 서버 붙인 뒤. */
(function () {
  var F = window.HB_FREE = {
    /* 한밤타로 유료 덱: 덱 페이지에서 선명하게 보여 줄 카드. 01-02 님 "덱 5장씩만 공개": 0 바보 · 1 마법사 · 6 연인 · 18 달 · 19 태양 */
    tarotPreview: [0, 1, 6, 18, 19],
    /* 01-02 님 "관리자는 전부 열어 3장7장도 열고": 운영자 구글 계정 uid 의 SHA-256 값(16진수)만 적음. uid 자체·비밀값은 안 적음.
       이 목록에 든 계정으로 로그인하면 이 기기에서 모든 덱 78장 + 3장·7장 리딩이 열림(달파편은 안 줌, 화면에 관리자 표시 없음). */
    adminHash: ["2ec02987e6a5c93764ad7833d36e3359790dc9a623f789e3b48545fcd5c11c7f", "8b8f47e5faaa831d2dcb0b432770233472544afaf02c1718229a5b16b5c27a92"],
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
  /* 01-02 님(통화) "22장 중에 5장 랜덤으로 공개하고 공개된 걸 맨 앞으로": 덱마다 메이저 0~21번 중 5장을 고름.
     덱 이름으로 정해지는 고정 랜덤이라 새로고침해도 안 바뀜(다시 눌러 다른 카드를 더 보는 건 안 됨). */
  F.previewOf = function (id) {
    var h = 2166136261, n = F.tarotPreview.length || 5, a = [], i;
    for (i = 0; i < String(id).length; i++) { h ^= String(id).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    function rnd() { h = (h + 0x6D2B79F5) >>> 0; var t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    for (i = 0; i < 22; i++) a.push(i);
    for (i = 21; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, n).sort(function (x, y) { return x - y; });
  };
  F.ownDeck = function (id) { if (F.admin()) return true; try { return JSON.parse(g("mtOwnDecks") || "[]").indexOf(id) >= 0; } catch (e) { return false; } };
  /* 운영자 계정인지: 로그인할 때 auth.js 가 checkAdmin(uid) 를 불러 이 기기에 표시(mtAdm)를 남김. 로그아웃·다른 계정이면 지움.
     화면 쪽 확인이라 기기에서 조작할 수 있음 → 진짜 잠금은 서버(운영자 표시가 붙은 계정만 통과) 붙인 뒤 */
  F.admin = function () { var h = g("mtAdm"); return !!h && F.adminHash.indexOf(h) >= 0; };
  F.checkAdmin = function (uid) {
    var was = F.admin();
    function set(v) { try { if (v) localStorage.setItem("mtAdm", v); else localStorage.removeItem("mtAdm"); } catch (e) {} if (was !== F.admin()) { try { dispatchEvent(new Event("hb:deck")); dispatchEvent(new Event("hb:admin")); } catch (e) {} } }
    if (!uid || !F.adminHash.length || !(window.crypto && crypto.subtle && window.TextEncoder)) { set(""); return; }
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(uid))).then(function (b) {
      var h = Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("");
      set(F.adminHash.indexOf(h) >= 0 ? h : "");
    }, function () { set(""); });
  };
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
