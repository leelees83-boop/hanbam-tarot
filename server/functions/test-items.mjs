/* test-items.mjs — 서버 없이 달파편 구매 확인 계산을 검사: node server/functions/test-items.mjs */
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..", "..");
const K = require(path.join(root, "dalcore.js")), CATALOG = require(path.join(root, "catalog.js")), I = require("./items.js");
const SJ = I.parseSajuProducts(fs.readFileSync(path.join(root, "saju/js/saju-products.js"), "utf8"));
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
const who = "a".repeat(64), now = Date.now();
ok(Object.keys(SJ).length === 8 && SJ.month_deep.price === 7 && SJ.luck.price === 10, "사주 가격표 8개 읽기");
// 1 사주: 충분 → 차감, 같은 범위 다시 → 0
let w = K.blank(now); w.paid = 10; let ent = {}, sj = {};
let r = I.resolve({ item: "saju_month_deep", scope: "2027-01", who, n: 1 }, CATALOG, SJ);
ok(r.ok && r.price === 7, "화면이 n=1로 보내도 서버 가격 7");
let o = I.buy(K, w, ent, sj, r, now); ok(o.ok && o.charged === 7 && w.paid === 3, "첫 구매 7 차감");
o = I.buy(K, w, ent, sj, r, now); ok(o.ok && o.charged === 0 && o.already && w.paid === 3, "두 번 눌러도 0");
// 2 모자람
r = I.resolve({ item: "saju_year_deep", scope: "2027", who }, CATALOG, SJ); o = I.buy(K, w, ent, sj, r, now);
ok(!o.ok && o.status === 402 && o.need === 12 && w.paid === 3, "모자라면 402, 잔액 그대로");
// 3 보너스·무료 달은 안 씀
w = K.blank(now); w.paid = 0; w.bonus = 50; r = I.resolve({ item: "saju_day_deep", scope: "2027-01-01", who }, CATALOG, SJ);
o = I.buy(K, w, {}, {}, r, now); ok(!o.ok && w.bonus === 50, "보너스 달로는 못 삼");
// 4 잘못된 요청
ok(!I.resolve({ item: "saju_nope", scope: "x", who }, CATALOG, SJ).ok, "없는 풀이 거절");
ok(!I.resolve({ item: "saju_luck", scope: "all", who: "1990.1.1" }, CATALOG, SJ).ok, "생년월일 원문 거절");
ok(!I.resolve({ item: "saju_luck", scope: "<script>", who }, CATALOG, SJ).ok, "이상한 범위 거절");
ok(!I.resolve({ item: "dal100" }, CATALOG, SJ).ok, "달파편 상품은 달로 못 삼");
ok(!I.resolve({ item: "deck_dalbit" }, CATALOG, SJ).ok, "기본 덱 거절");
// 5 상점 덱
const deck = CATALOG.items ? CATALOG.items.find((x) => x.kind === "deck" && x.dalPrice > 0 && !x.base) : null;
r = I.resolve({ item: deck.id, n: 0.1 }, CATALOG, SJ); w = K.blank(now); w.paid = 30; ent = {};
o = I.buy(K, w, ent, {}, r, now); ok(o.ok && o.charged === deck.dalPrice && ent.decks.includes(deck.grant.decks[0]), "덱 구매 → 이용권");
o = I.buy(K, w, ent, {}, r, now); ok(o.charged === 0 && w.paid === 30 - deck.dalPrice, "가진 덱 다시 0");
// 6 환불 = 쓴 만큼 빼고 남은 유료 달만 (01-01 님 "1번")
const day = 864e5, ord = { dal: 100, amount: 10000, refundedDal: 0, approvedAt: new Date(now - day).toISOString() };
let q = I.refundQuote({ paid: 75 }, ord, now); ok(q.dal === 75 && q.won === 7500 && q.fee === 0, "100개 사서 25개 덱 → 75개 7,500원 (7일 안)");
q = I.refundQuote({ paid: 75 }, Object.assign({}, ord, { approvedAt: new Date(now - 9 * day).toISOString() }), now); ok(q.dal === 75 && q.won === 6750 && q.fee === 750, "7일 지나면 10% 빼고 6,750원");
q = I.refundQuote({ paid: 300 }, ord, now); ok(q.dal === 100 && q.won === 10000, "다른 결제로 잔액이 많아도 이 주문 100개까지만");
q = I.refundQuote({ paid: 40 }, Object.assign({}, ord, { refundedDal: 80 }), now); ok(q.dal === 20 && q.won === 2000, "이미 80개 돌려줬으면 20개만");
q = I.refundQuote({ paid: 0 }, ord, now); ok(q.dal === 0 && q.won === 0, "다 썼으면 0원");
console.log("결과: " + pass + " 통과 · " + fail + " 실패"); process.exit(fail ? 1 : 0);
