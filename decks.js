/* 한밤타로 덱 목록 (2026-12-27 님: "신규덱이 앞에와서 자동 디폴트")
   새 덱을 넣을 땐 여기에 한 줄만 추가하고 added(올린 날)만 적으면 됨.
   - 목록은 added가 최근인 덱이 맨 앞
   - 기본 덱 = 맨 앞(가장 새 덱)
   - 사용자가 직접 고른 덱은 계속 존중. 단, 고른 뒤 더 새 덱이 나오면 그 새 덱으로 한 번 바뀜
   12-28 님 "황금달밤 기본 디폴트 덱으로": 기본 덱 = 황금 달밤(base) 고정. 직접 고른 적 없으면 늘 황금 달밤, 새 덱이 나와도 자동으로 안 바뀜(NEW 표시만). */
(function () {
  var L = [
    { id: "dalbit", name: "황금 달밤", added: "2026-12-24", desc: "달빛 아래 하루 풍경", art: [19, 76], base: true },
    { id: "hanbam", name: "보랏빛 연서", added: "2026-12-25a", desc: "보랏빛 한밤의 인물들", art: [6, 19] },
    { id: "mimiel", name: "백합 궁정", added: "2026-12-25b", desc: "아르누보 금테 그림", art: [0, 6] },
    { id: "fantasy", name: "별빛 동화", added: "2026-12-26a", desc: "동화풍 캐릭터 그림", art: [6, 19] },
    { id: "purple", name: "자정의 은선", added: "2026-12-26b", desc: "보랏빛 바탕에 은빛 선화", art: [6, 19] },
    { id: "dark", name: "그믐 왕국", added: "2026-12-27", desc: "은빛 테두리의 어두운 왕국 그림", art: [6, 19] },
    /* 12-29 님 "2덱 드라이브 올라감 라이브 적용해": 드라이브 '백야'·'소금별' 폴더 78장+뒷면, 사이트 카드 순서로 번호 맞춤 */
    { id: "sogeum", name: "소금별", added: "2026-12-29a", desc: "소금 결정 행성의 수채 그림", art: [6, 19] },
    { id: "baekya", name: "백야", added: "2026-12-29b", desc: "한지 종이극장 입체 그림", art: [6, 19] },
    /* 01-01 님 "신규덱 2개 올려" + "둘다 9800원": 드라이브 '로맨틱 감성 타로 WebP' 78장+뒷면 그대로, 사이트 카드 순서로 번호 맞춤 */
    { id: "romance", name: "로맨틱 감성", added: "2027-01-01a", desc: "장미빛 수채화 속 연인들", art: [6, 25] },
    /* 01-02 님 "덱붙이기시작 신규덱2개": 드라이브 '시네마틱 스트리트 타로' WebP 640×960 78장+뒷면 그대로, 사이트 카드 순서로 번호 맞춤 (9,800원) */
    { id: "cinema", name: "시네마틱 스트리트", added: "2027-01-02a", desc: "노을빛 도시 거리의 영화 같은 장면", art: [6, 19] },
    /* 01-02 님 "완성덱 14종 구글 드라이브 저장 완료": 아직 사이트에 없던 5종. 드라이브 WebP 640×960 78장+뒷면 그대로, 사이트 카드 순서로 번호 맞춤. 가격 미정(Coming soon) */
    { id: "garden", name: "한밤의 정원", added: "2027-01-02b", desc: "꽃 핀 밤 정원의 수채 그림", art: [6, 19] },
    { id: "retro", name: "레트로 일러스트", added: "2027-01-02c", desc: "크림빛 테두리의 레트로 일러스트", art: [6, 19] },
    { id: "silverfoil", name: "보라은박 심볼", added: "2027-01-02d", desc: "보랏빛 바탕에 은박 상징 선화", art: [6, 19] },
    { id: "sfruin", name: "초현실 SF 폐허", added: "2027-01-02e", desc: "무너진 미래 도시 속 사람들", art: [6, 19] },
    { id: "surreal", name: "초현실 채색", added: "2027-01-02f", desc: "꿈 같은 풍경을 진하게 채색한 그림", art: [6, 19] }
  ];
  L.sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
  var by = {}; L.forEach(function (d, i) { d.dir = "/assets/packs/" + d.id + "/"; d.isNew = i === 0; by[d.id] = d; });
  /* 01-02 님 "고쳐": 안 산 덱 그림(상점·홈 카드팩 등)은 공개 5장 안에서만 (free.js previewOf) */
  try { if (window.HB_FREE && HB_FREE.previewOf) L.forEach(function (d) { if (!d.base) { var p = HB_FREE.previewOf(d.id); d.art = [p[0], p[1]]; } }); } catch (e) {}
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var NEW = L[0].id, DEF = (L.filter(function (d) { return d.base; })[0] || L[0]).id, ids = L.map(function (d) { return d.id; });
  /* 01-02 님 "2는 잠가": 안 산 유료 덱은 뽑기·장착에 못 씀 (덱 페이지 구경은 그대로). 보유 목록은 auth.js 가 이용권을 읽을 때마다 mtOwnDecks 에 적어 둠 */
  function mine() { var a = []; try { a = JSON.parse(g("mtOwnDecks") || "[]") || []; } catch (e) { a = []; } return a; }
  /* 01-02 님 "관리자는 전부 열어": 운영자 계정(free.js HB_FREE.admin)이면 모든 덱 */
  function adm() { try { return !!(window.HB_FREE && HB_FREE.admin && HB_FREE.admin()); } catch (e) { return false; } }
  function owned(id) { return id === DEF || (!!by[id] && (adm() || mine().indexOf(id) >= 0)); }
  /* 12-27 님 "카드장착은 내메뉴에서 선택한거 랜덤 /로테이션": 장착 방식 3가지
     pick = 고른 덱 하나 / random = 뽑을 때마다 무작위(바로 전과 다른 덱) / rotate = 뽑을 때마다 목록 순서대로 다음 덱
     random·rotate 는 다음에 쓸 덱을 mtDeckNow 에 미리 정해 둬서, 위쪽 장착 카드와 실제 뽑기가 항상 같음 */
  function mode() { var m = g("mtDeckMode"); return m === "random" || m === "rotate" ? m : "pick"; }
  /* 12-27 님 "랜덤이나 로테이션 선택하면 복수 선택 가능": 고른 덱 묶음(pool, 2개 이상) 안에서만 랜덤·로테이션 */
  function pool() { var own = ids.filter(owned), p = (g("mtDeckPool") || "").split(",").filter(function (x) { return by[x] && owned(x); }); p = own.filter(function (x) { return p.indexOf(x) >= 0; }); return p.length >= 2 ? p : own; }
  function rnd(not) { var p = pool(); if (p.length < 2) return p[0]; var x; do { x = p[Math.floor(Math.random() * p.length)]; } while (x === not); return x; }
  function nextOf(id) { var p = pool(), i = p.indexOf(id); if (i < 0) { var j = ids.indexOf(id); for (var k = 1; k <= ids.length; k++) { var c = ids[(j + k) % ids.length]; if (p.indexOf(c) >= 0) return c; } return p[0]; } return p[(i + 1) % p.length]; }
  function ping() { try { dispatchEvent(new Event("hb:deck")); } catch (e) {} }
  window.HB_DECKS = {
    list: L, by: by, newest: NEW, base: DEF, mode: mode, pool: pool, owned: owned,
    setOwned: function (arr) { var v = JSON.stringify((arr || []).filter(function (x) { return by[x]; })); if (g("mtOwnDecks") === v) return; s("mtOwnDecks", v); ping(); },
    /* 지금 쓸 덱. 직접 고른 덱(mtDeckPick) 없으면 기본 덱(황금 달밤) */
    current: function () {
      if (mode() === "pick" || pool().length < 2) { var k = g("mtDeck"); return g("mtDeckPick") === "1" && owned(k) ? k : DEF; }
      var n = g("mtDeckNow"), p = pool(); return p.indexOf(n) >= 0 ? n : p[0];
    },
    choose: function (id) { if (!owned(id)) return false; s("mtDeck", id); s("mtDeckPick", "1"); s("mtDeckMode", "pick"); s("mtDeckSeen", NEW); ping(); return true; },
    /* 같은 방식을 다시 누르면 끄고(지금 덱 하나로), 다른 방식을 누르면 그 방식으로 */
    setMode: function (m) {
      if (m !== "random" && m !== "rotate") return false;
      if (mode() !== m && ids.filter(owned).length < 2) return false; /* 01-02 보유 덱이 2개 이상일 때만 랜덤·로테이션 */
      var cur = this.current();
      if (mode() === m) { this.choose(cur); return; }
      s("mtDeckMode", m); s("mtDeckSeen", NEW); if (!g("mtDeckPool")) s("mtDeckPool", ids.join(","));
      var p = pool(); s("mtDeckNow", m === "random" ? rnd(cur) : (p.indexOf(cur) >= 0 ? cur : p[0])); ping();
    },
    /* 묶음에 넣기/빼기. 2개보다 적어지면 안 뺌(false) */
    togglePool: function (id) {
      if (!owned(id)) return false; var p = pool(), i = p.indexOf(id);
      if (i >= 0) { if (p.length <= 2) return false; p.splice(i, 1); } else p.push(id);
      s("mtDeckPool", ids.filter(function (x) { return p.indexOf(x) >= 0; }).join(","));
      var n = g("mtDeckNow"); if (pool().indexOf(n) < 0) s("mtDeckNow", mode() === "random" ? rnd(null) : nextOf(n));
      ping(); return true;
    },
    /* 뽑기를 시작할 때 부름: 이번 덱을 썼다고 적고, 랜덤·로테이션이면 다음 덱을 미리 정함 */
    used: function (id) {
      var m = mode(), fresh = g("mtDeckSeen") !== NEW; if (m === "pick" && !fresh) return;
      s("mtDeckSeen", NEW);
      if (m === "pick") { ping(); return; }
      if (fresh && owned(NEW)) { var p = pool(); if (p.indexOf(NEW) < 0) { p.push(NEW); s("mtDeckPool", ids.filter(function (x) { return p.indexOf(x) >= 0; }).join(",")); } }
      s("mtDeckNow", m === "rotate" ? nextOf(id) : rnd(id)); ping();
    }
  };
})();
