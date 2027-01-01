/* items.js — 달파편으로 얻는 것(상점 꾸미기·덱, 한밤사주 유료 풀이)을 서버에서 확인하는 계산.
   2027-01-01 L4-B 시안. 아직 배포 안 함 (Blaze 요금제 + 님 승인 후).
   원칙
   - 가격은 화면이 보낸 숫자를 믿지 않고 서버 표에서 다시 읽음 (상점 = catalog.js dalPrice, 사주 = saju-prices.json)
   - 이미 가진 것은 다시 차감하지 않음 (두 번 누름·새로고침·다른 기기에서 같은 것 = 0개)
   - 차감은 유료 달파편에서만 (dalcore spendItem, 보너스·무료 달은 리딩 전용)
   - 생년월일은 서버로 안 보냄: 화면이 SHA-256으로 바꾼 64자 열쇠만 받음
   이 파일은 Firebase 없이도 돌아가서 test-items.mjs 로 바로 검사할 수 있음 */
"use strict";

const SAJU_SCOPE = /^[0-9A-Za-z:_\-]{1,40}$/;   /* 2027-01-01, 2027, all, 2027-01-01:move … */
const WHO = /^[0-9a-f]{64}$/;                    /* 화면에서 만든 SHA-256 (생년월일 원문 아님) */

/** 무엇을 사려는지 서버 표로 확인. 반환 { ok, kind, id, price, key, grant } 또는 { ok:false, status, message } */
function resolve(req, catalog, sajuPrices) {
  const item = String(req.item || "");
  if (item.indexOf("saju_") === 0) {
    const id = item.slice(5), p = sajuPrices[id];
    if (!p || p.status !== "open" || !(p.price > 0)) return { ok: false, status: 400, message: "없는 풀이야" };
    const scope = String(req.scope || ""), who = String(req.who || "");
    if (!SAJU_SCOPE.test(scope)) return { ok: false, status: 400, message: "범위가 이상해" };
    if (!WHO.test(who)) return { ok: false, status: 400, message: "사람 열쇠가 이상해" };
    return { ok: true, kind: "saju", id, price: p.price, key: id + "|" + scope + "|" + who };
  }
  const it = catalog && catalog.get ? catalog.get(item) : null;
  if (!it || ["deck", "frame", "back"].indexOf(it.kind) < 0) return { ok: false, status: 400, message: "없는 물건이야" };
  if (it.base) return { ok: false, status: 400, message: "기본으로 주는 거야" };
  if (!(it.dalPrice > 0)) return { ok: false, status: 400, message: "달파편으로는 못 얻어" };
  return { ok: true, kind: "item", id: it.id, price: it.dalPrice, grant: it.grant || {} };
}

/** 이미 가졌나 */
function owned(r, ent, sajuEnt) {
  if (r.kind === "saju") return !!(sajuEnt && sajuEnt[r.key]);
  const g = r.grant || {};
  const f = ["decks", "frames", "backs"].filter((k) => (g[k] || []).length);
  return f.length > 0 && f.every((k) => g[k].every((x) => ((ent && ent[k]) || []).indexOf(x) >= 0));
}

/** 지갑 w 에서 차감하고 이용권을 붙임. w·ent·sajuEnt 를 직접 고침.
    반환 { ok:true, charged, already } 또는 { ok:false, status:402, need } */
function buy(K, w, ent, sajuEnt, r, now) {
  if (owned(r, ent, sajuEnt)) return { ok: true, charged: 0, already: true };
  const s = K.spendItem(w, r.price, now);
  if (!s.ok) return { ok: false, status: 402, need: s.need || r.price };
  if (r.kind === "saju") sajuEnt[r.key] = { at: now, n: r.price };
  else ["decks", "frames", "backs"].forEach((k) => (r.grant[k] || []).forEach((x) => { ent[k] = ent[k] || []; if (ent[k].indexOf(x) < 0) ent[k].push(x); }));
  return { ok: true, charged: r.price, already: false };
}

/** saju/js/saju-products.js 의 PRODUCTS 표를 읽어 { id: {price, status} } 로 (sync.js 가 배포 전에 씀) */
function parseSajuProducts(src) {
  const out = {}, re = /(\w+):\s*Object\.freeze\(\{\s*id:\s*'(\w+)'[^}]*?price:\s*(\d+(?:\.\d+)?)[^}]*?status:\s*'(\w+)'/g;
  let m; while ((m = re.exec(src))) out[m[2]] = { price: Number(m[3]), status: m[4] };
  return out;
}

/** 01-01 님 "1번으로 가" (환불 = 쓴 만큼 빼고 남은 유료 달만 부분 취소).
    order = { dal, amount(원), refundedDal, approvedAt(ISO) }. 남은 유료 달 = min(지갑 유료 잔액, 이 주문에서 아직 안 돌려준 달).
    산 물건(덱·꾸미기·사주 풀이)과 리딩에 쓴 달은 '사용분'이라 안 돌려줌 → 이용권은 회수하지 않음.
    결제 7일 안: 수수료 0 / 7일 지나면 10% (약관 청약철회·환불). 반환 { dal, won, fee } */
function refundQuote(w, order, now) {
  const left = Math.max(0, (order.dal || 0) - (order.refundedDal || 0));
  const dal = Math.max(0, Math.min(Math.floor((w.paid || 0) * 10 + 1e-6) / 10, left));
  if (!(dal > 0) || !(order.amount > 0) || !(order.dal > 0)) return { dal: 0, won: 0, fee: 0 };
  const paidAt = Date.parse(order.approvedAt || "") || 0, late = !paidAt || now - paidAt > 7 * 864e5;
  const base = Math.floor(order.amount * dal / order.dal), fee = late ? Math.ceil(base * 0.1) : 0;
  return { dal, won: base - fee, fee };
}

module.exports = { resolve, owned, buy, parseSajuProducts, refundQuote };
