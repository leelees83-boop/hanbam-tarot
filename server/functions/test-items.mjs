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
console.log("결과: " + pass + " 통과 · " + fail + " 실패"); process.exit(fail ? 1 : 0);
