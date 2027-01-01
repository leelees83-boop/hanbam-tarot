/* index.js — 한밤타로 서버 (Cloud Functions 2세대, 서울 asia-northeast3). 아직 배포 안 함.
   배포 순서: server/README.md. 비밀 키는 코드에 쓰지 말고 `firebase functions:secrets:set TOSS_SECRET_KEY`.
   계산 규칙은 dalcore.js (화면과 같은 파일, 배포 때 sync.js 가 복사), 상품표는 catalog.js.

   함수 3개
   1) confirmPayment  결제 승인: 로그인 확인 → 상품표 가격 대조 → 토스 승인 → 달파편이면 wallets/{uid}.paid 에 더함 (같은 주문 한 번)
   2) dalApi          달파편 지갑: state / spend / record / attend / friend / invite_join / spend_item / saju_ent  (잔액·칸·보상·이용권은 여기서만 바뀜)
   2-1) refundOrder   운영자 환불 (01-01 님 "1번"): 남은 유료 달만큼만 토스 부분 취소 → 지갑 차감. 산 물건·사용분은 안 돌려주고 이용권도 안 거둠
   3) tossWebhook     토스 결제 취소 알림 → 토스에 다시 물어 확인 → 취소된 만큼 잔액·달 칸 차감
   5) killBilling     예산 초과 알림 → 결제 연결 끊기 (guard.js). 모든 함수: App Check · 사용자별 횟수 제한 · 최대 인스턴스 수 제한
   4) pushApi · dailyPush · dailySajuPush · pushTest   매일 아침 7시 웹 푸시 (push.js, 2026-12-30)

   Firestore 모양
   wallets/{uid}            { paid, freeB, freeLast, cells, cycle, friend, stars, inviteCode, devices[], createdAt, updatedAt }  본인 읽기만
   wallets/{uid}/log/{id}   차감·충전·보상·환불 기록                                                                              본인 읽기만
   sajuEnt/{uid}            { keys: { "풀이|범위|사람열쇠": {at, n} } }  한밤사주 유료 풀이 (01-01 L4-B)                                본인 읽기만
   orders/{orderId}         { uid, itemId, amount, status, dal, refundedDal }                                                       본인 읽기만
   invites/{초대받은uid}     { inviterUid, code, device, joinedAt, firstDrawAt, inviteeRewarded, inviterRewarded }                   두 사람 읽기만
   inviteCodes/{code}       { uid }                                                                                                 서버만
   devices/{deviceId}       { uids[], inviteUsedBy }                                                                                서버만  */
const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
setGlobalOptions({ region: "asia-northeast3", maxInstances: 5 });   /* 01-01 보안: 공격받아도 함수가 한없이 늘지 않게 (함수별로 더 낮게 따로 씀) */
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const CATALOG = require("./catalog.js");
const K = require("./dalcore.js");
const ITEMS = require("./items.js");   /* 01-01 L4-B: 상점 꾸미기·덱 + 한밤사주 유료 풀이를 서버에서 확인 */
const SAJU_PRICES = require("./saju-prices.json");   /* 없으면 시작부터 멈춤 (sync.js 가 배포 전에 만듦) */
admin.initializeApp();
const db = admin.firestore();
const GUARD = require("./guard.js"), G = GUARD.make(admin, db);   /* 01-01 보안: App Check · 요청 횟수 제한 · 예산 초과 차단 */
const FV = admin.firestore.FieldValue;
const TOSS_SECRET_KEY = defineSecret("TOSS_SECRET_KEY");
const REGION = "asia-northeast3";
const ALLOW_ORIGIN = "https://hanbamtarot.com";
const NEW_ACCOUNT_MS = 30 * 60 * 1000;   /* 가입 후 30분 안에만 '새로 가입'으로 인정 */

function cors(req, res) {
  res.set("Access-Control-Allow-Origin", ALLOW_ORIGIN);
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Firebase-AppCheck");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") { res.status(204).send(""); return true; }
  if (req.method !== "POST") { res.status(405).json({ message: "POST only" }); return true; }
  return false;
}
async function who(req) {
  const token = (req.get("Authorization") || "").replace(/^Bearer /, "");
  if (!token) throw Object.assign(new Error("로그인 필요"), { status: 401 });
  return admin.auth().verifyIdToken(token);
}
function fail(status, message, extra) { return Object.assign(new Error(message), { status, extra: extra || {} }); }
/* 지갑 읽기(거래 안에서). 없으면 새로: 오늘 무료 2개부터 */
async function wallet(t, uid) {
  const ref = db.collection("wallets").doc(uid), snap = await t.get(ref), now = Date.now();
  const w = snap.exists ? snap.data() : Object.assign(K.blank(now), { createdAt: now, isNewDoc: true });
  K.tick(w, now);
  return { ref, w };
}
function pub(w) {   /* 화면에 돌려줄 값 */
  return { paid: w.paid, bonus: w.bonus || 0, freeB: w.freeB, freeLast: w.freeLast, cells: w.cells, cycle: w.cycle, friend: w.friend, stars: w.stars || {}, inviteCode: w.inviteCode || "" };
}
function clean(w) { const o = Object.assign({}, w); delete o.isNewDoc; o.updatedAt = Date.now(); return o; }
function log(t, uid, row) { t.set(db.collection("wallets").doc(uid).collection("log").doc(), Object.assign({ at: FV.serverTimestamp() }, row)); }
function newCode() { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = "m"; for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }

/* ── 1) 결제 승인 ── */
exports.confirmPayment = onRequest({ region: REGION, secrets: [TOSS_SECRET_KEY], maxInstances: 3 }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    await G.appCheck(req);
    const user = await who(req);
    await G.limit("pay_" + user.uid, 10, 60);   /* 결제 승인 1분에 10번까지 */
    const { paymentKey, orderId, amount, itemId } = req.body || {};
    const item = CATALOG.get(itemId);
    if (!item || !paymentKey || !/^[A-Za-z0-9\-_=]{6,64}$/.test(orderId || "")) return res.status(400).json({ message: "잘못된 요청" });
    if (Number(amount) !== item.price) return res.status(400).json({ message: "금액 불일치" });

    const orderRef = db.collection("orders").doc(orderId);
    const prev = await orderRef.get();
    if (prev.exists && prev.data().status === "DONE") return res.json({ ok: true, again: true });
    if (prev.exists && prev.data().uid && prev.data().uid !== user.uid) return res.status(403).json({ message: "다른 계정의 주문" });

    const r = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64"), "Content-Type": "application/json", "Idempotency-Key": orderId },
      body: JSON.stringify({ paymentKey, orderId, amount: item.price })
    });
    const pay = await r.json();
    if (!r.ok || pay.status !== "DONE") {
      await orderRef.set({ uid: user.uid, itemId, amount: item.price, status: "FAILED", toss: { code: pay.code || null, message: pay.message || null }, at: FV.serverTimestamp() }, { merge: true });
      return res.status(400).json({ message: pay.message || "승인 실패", code: pay.code });
    }
    const g = item.grant || {};
    let state = null;
    await db.runTransaction(async (t) => {
      const o = await t.get(orderRef);
      if (o.exists && o.data().status === "DONE") return;
      const { ref, w } = await wallet(t, user.uid);
      if (g.dal) { w.paid += g.dal; t.set(ref, clean(w)); log(t, user.uid, { type: "charge", paid: g.dal, order: orderId }); state = pub(w); }
      const ent = {};
      ["decks", "frames", "backs"].forEach((f) => { if (g[f] && g[f].length) ent[f] = FV.arrayUnion(...g[f]); });
      if (Object.keys(ent).length) t.set(db.collection("entitlements").doc(user.uid), Object.assign(ent, { updatedAt: FV.serverTimestamp() }), { merge: true });
      t.set(orderRef, { uid: user.uid, itemId, amount: item.price, dal: g.dal || 0, refundedDal: 0, status: "DONE", paymentKey, method: pay.method || null, approvedAt: pay.approvedAt || null, at: FV.serverTimestamp() }, { merge: true });
    });
    return res.json({ ok: true, state });
  } catch (e) {
    return res.status(e.status || 500).json({ message: e.status ? e.message : "서버 오류" });
  }
});

/* ── 2) 달파편 지갑 ── */
exports.dalApi = onRequest({ region: REGION, maxInstances: 5 }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    await G.appCheck(req);
    const user = await who(req), uid = user.uid, b = req.body || {}, act = b.action;
    await G.limit("dal_" + uid, 60, 60);   /* 한 사람 1분에 60번까지 */
    if (act === "spend_item" || act === "invite_join") await G.limit(act + "_" + uid, 10, 60);   /* 사기·초대는 1분에 10번까지 */
    const device = /^d[a-z0-9]{6,24}$/.test(b.device || "") ? b.device : "";
    let result = null, state = null;

    if (act === "state") {
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        let code = w.inviteCode;
        if (!code) { for (let i = 0; i < 5 && !code; i++) { const c = newCode(), s = await t.get(db.collection("inviteCodes").doc(c)); if (!s.exists) code = c; } if (code) { w.inviteCode = code; t.set(db.collection("inviteCodes").doc(code), { uid }); } }
        if (device) {
          w.devices = Array.from(new Set([].concat(w.devices || [], [device]))).slice(-10);
          t.set(db.collection("devices").doc(device), { uids: FV.arrayUnion(uid) }, { merge: true });
        }
        t.set(ref, clean(w)); state = pub(w);
      });
    } else if (act === "spend") {
      const type = String(b.type || "");
      if (!(type in K.C.COST) || !K.C.COST[type]) throw fail(400, "잘못된 리딩");
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        const r = K.spend(w, type, Date.now());
        state = pub(w);
        if (!r.ok) throw fail(402, "달빛이 모자라요", { need: r.need, state });
        t.set(ref, clean(w)); log(t, uid, { type: "spend", reading: type, paid: r.paid, free: r.free, cells: r.cells });
        result = r; state = pub(w);
      });
    } else if (act === "record") {
      const ok = (n) => Number.isInteger(n) && n >= 0 && n <= 77;
      const card = Number(b.card), type = String(b.type || "today"), extra = Array.isArray(b.extra) ? b.extra.map(Number).filter(ok).slice(0, 10) : [];
      if (!(type in K.C.COST)) throw fail(400, "잘못된 리딩");
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid), now = Date.now();
        const invRef = db.collection("invites").doc(uid), inv = await t.get(invRef);
        let inviter = null;
        if (inv.exists && !inv.data().firstDrawAt && ok(card)) inviter = await wallet(t, inv.data().inviterUid);   /* 읽기를 쓰기보다 먼저 */
        if (ok(card)) K.starIn(w, card, type, now);
        extra.forEach((c) => { if (c !== card) K.starIn(w, c, type, now); });
        t.set(ref, clean(w));
        if (inviter && inviter.w && inv.data().inviterUid !== uid) {   /* 초대받은 친구의 첫 카드 → 초대한 사람 +5 */
          inviter.w.bonus = (inviter.w.bonus || 0) + K.C.INVITE_INVITER; t.set(inviter.ref, clean(inviter.w));   /* 12-29 님 "보너스로 바꿔": 유료와 섞지 않음 */
          t.update(invRef, { firstDrawAt: now, inviterRewarded: true });
          log(t, inv.data().inviterUid, { type: "invite_inviter", bonus: K.C.INVITE_INVITER, invitee: uid });
          result = { inviterRewarded: true };
        }
        state = pub(w);
      });
    } else if (act === "attend") {   /* 12-30 출석 7일마다 보너스 달파편 (dalcore attend, 하루 한 번) */
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid), r = K.attend(w, Date.now());
        if (!r.already) t.set(ref, clean(w));
        if (r.got) log(t, uid, { type: "att_bonus", bonus: r.got, run: r.run });
        result = r; state = pub(w);
      });
    } else if (act === "friend") {
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        if (!K.friendUse(w, Date.now())) { state = pub(w); throw fail(429, "친구 뽑아 주기는 하루 5번까지야", { state }); }
        t.set(ref, clean(w)); result = { left: K.friendLeft(w) }; state = pub(w);
      });
    } else if (act === "invite_join") {
      const code = String(b.code || "").toLowerCase();
      if (!/^m[a-z0-9]{3,16}$/.test(code)) throw fail(400, "초대 코드가 이상해");
      const u = await admin.auth().getUser(uid), made = Date.parse(u.metadata.creationTime || "");
      if (!(Date.now() - made < NEW_ACCOUNT_MS)) throw fail(409, "새로 가입한 계정만 받을 수 있어");
      await db.runTransaction(async (t) => {
        const cs = await t.get(db.collection("inviteCodes").doc(code));
        if (!cs.exists) throw fail(404, "없는 초대 코드야");
        const inviterUid = cs.data().uid;
        if (inviterUid === uid) throw fail(409, "내 링크로는 못 받아");
        const invRef = db.collection("invites").doc(uid), inv = await t.get(invRef);
        if (inv.exists) throw fail(409, "이미 받았어");
        let devRef = null;
        if (device) {
          devRef = db.collection("devices").doc(device);
          const d = await t.get(devRef), dd = d.exists ? d.data() : {};
          if (dd.inviteUsedBy) throw fail(409, "이 기기에서는 이미 초대 선물을 받았어");
          if ((dd.uids || []).includes(inviterUid)) throw fail(409, "초대한 사람과 같은 기기라서 안 돼");   /* 본인 계정끼리 막기 */
        }
        const { ref, w } = await wallet(t, uid);
        if ((w.devices || []).length && !w.isNewDoc && w.paid > 0) throw fail(409, "새로 가입한 계정만 받을 수 있어");
        w.bonus = (w.bonus || 0) + K.C.INVITE_JOIN; t.set(ref, clean(w));   /* 12-29 님 "보너스로 바꿔" */
        t.set(invRef, { inviterUid, code, device: device || null, joinedAt: Date.now(), firstDrawAt: null, inviteeRewarded: true, inviterRewarded: false });
        if (devRef) t.set(devRef, { inviteUsedBy: uid, uids: FV.arrayUnion(uid) }, { merge: true });
        log(t, uid, { type: "invite_join", bonus: K.C.INVITE_JOIN, inviter: inviterUid });
        result = { got: K.C.INVITE_JOIN }; state = pub(w);
      });
    } else if (act === "spend_item") {   /* 01-01 L4-B: 화면 dal.js spendItemAsync 가 부르던 것. 가격은 서버 표에서, 이미 가진 건 0개 */
      const r = ITEMS.resolve(b, CATALOG, SAJU_PRICES);
      if (!r.ok) throw fail(r.status, r.message);
      await db.runTransaction(async (t) => {
        const entRef = db.collection("entitlements").doc(uid), sjRef = db.collection("sajuEnt").doc(uid);
        const es = await t.get(entRef), ss = await t.get(sjRef);   /* 읽기를 쓰기보다 먼저 */
        const { ref, w } = await wallet(t, uid), now = Date.now();
        const ent = es.exists ? es.data() : {}, sj = (ss.exists && ss.data().keys) || {};
        const out = ITEMS.buy(K, w, ent, sj, r, now);
        state = pub(w);
        if (!out.ok) throw fail(402, "유료 달이 모자라요", { need: out.need, state });
        if (out.charged) {
          t.set(ref, clean(w));
          if (r.kind === "saju") t.set(sjRef, { keys: sj, updatedAt: now }, { merge: true });
          else t.set(entRef, Object.assign({}, ent, { updatedAt: FV.serverTimestamp() }), { merge: true });
          log(t, uid, { type: "spend_item", item: String(b.item), paid: out.charged });
        }
        result = { ok: true, paid: out.charged, already: out.already, n: r.price, ts: now }; state = pub(w);
      });
    } else if (act === "saju_ent") {   /* 01-01 L4-B: 다른 기기에서 로그인해도 연 풀이를 다시 안 받게, 내 열쇠 목록 */
      const ss = await db.collection("sajuEnt").doc(uid).get();
      result = { keys: Object.keys((ss.exists && ss.data().keys) || {}) };
    } else {
      throw fail(400, "모르는 요청");
    }
    return res.json({ ok: true, result, state });
  } catch (e) {
    return res.status(e.status || 500).json(Object.assign({ message: e.status ? e.message : "서버 오류" }, e.extra || {}));
  }
});

/* ── 3) 토스 결제 취소 알림 ── 개발자센터 > 웹훅에 이 주소 등록 (PAYMENT_STATUS_CHANGED)
   알림 내용은 믿지 않고 토스에 paymentKey 로 다시 물어서 확인 */
/* ── 2-1) 운영자 환불: 남은 유료 달만 부분 취소 (01-01 님 "1번으로 가") ──
   운영자 계정(커스텀 클레임 admin=true)만. 토스 콘솔에서 직접 전액 취소하지 말고 이걸로 해야 '쓴 만큼 빼고'가 지켜짐.
   dryRun=true 면 얼마 돌려줄지만 보여 줌. 실결제 전(테스트 키)에는 테스트 결제에서만 움직임 */
exports.refundOrder = onRequest({ region: REGION, secrets: [TOSS_SECRET_KEY], maxInstances: 1 }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    const user = await who(req);
    if (!user.admin) throw fail(403, "운영자만");
    await G.limit("refund_" + user.uid, 20, 3600);
    const b = req.body || {}, orderId = String(b.orderId || ""), reason = String(b.reason || "고객 요청 환불").slice(0, 100);
    if (!/^[A-Za-z0-9\-_=]{6,64}$/.test(orderId)) throw fail(400, "주문 번호가 이상해");
    const orderRef = db.collection("orders").doc(orderId), o = await orderRef.get();
    if (!o.exists || o.data().status !== "DONE" && o.data().status !== "PARTIAL_CANCELED") throw fail(404, "환불할 수 있는 주문이 아니야");
    const od = o.data(), ws = await db.collection("wallets").doc(od.uid).get();
    const q = ITEMS.refundQuote(ws.exists ? ws.data() : { paid: 0 }, od, Date.now());
    if (b.dryRun || !q.won) return res.json({ ok: true, quote: q, dryRun: !!b.dryRun });
    const r = await fetch("https://api.tosspayments.com/v1/payments/" + encodeURIComponent(od.paymentKey) + "/cancel", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64"), "Content-Type": "application/json", "Idempotency-Key": "rf-" + orderId + "-" + ((od.refundedDal || 0) * 10) },
      body: JSON.stringify({ cancelReason: reason, cancelAmount: q.won })
    });
    const pay = await r.json();
    if (!r.ok) throw fail(400, pay.message || "토스 취소 실패");
    let out = null;
    await db.runTransaction(async (t) => {
      const o2 = await t.get(orderRef), od2 = o2.data();
      if ((od2.refundedDal || 0) !== (od.refundedDal || 0)) return;   /* 웹훅이 먼저 처리함 */
      const { ref, w } = await wallet(t, od.uid), back = Math.min(q.dal, w.paid);
      w.paid = K.r1(w.paid - back); t.set(ref, clean(w));
      t.update(orderRef, { status: pay.status || "PARTIAL_CANCELED", refundedDal: K.r1((od2.refundedDal || 0) + q.dal) });
      log(t, od.uid, { type: "refund", paid: -back, won: q.won, fee: q.fee, order: orderId, by: user.uid });
      out = { back, won: q.won, fee: q.fee };
    });
    return res.json({ ok: true, result: out });
  } catch (e) {
    return res.status(e.status || 500).json({ message: e.status ? e.message : "서버 오류" });
  }
});

/* ── 3) 토스 취소 알림 ── */
exports.tossWebhook = onRequest({ region: REGION, secrets: [TOSS_SECRET_KEY], maxInstances: 2 }, async (req, res) => {
  try {
    const d = (req.body && req.body.data) || {}, paymentKey = d.paymentKey;
    if (!paymentKey || !/^[A-Za-z0-9\-_=]{6,200}$/.test(paymentKey)) return res.status(200).send("ignored");
    const r = await fetch("https://api.tosspayments.com/v1/payments/" + encodeURIComponent(paymentKey), { headers: { Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64") } });
    const pay = await r.json();
    if (!r.ok || !/CANCELED/.test(pay.status || "")) return res.status(200).send("ok");
    const orderRef = db.collection("orders").doc(pay.orderId);
    await db.runTransaction(async (t) => {
      const o = await t.get(orderRef); if (!o.exists) return;
      const od = o.data(); if (!od.dal || !od.uid) { t.update(orderRef, { status: pay.status }); return; }
      const canceled = (pay.cancels || []).reduce((a, c) => a + (c.cancelAmount || 0), 0);
      const target = Math.min(od.dal, Math.round(od.dal * canceled / od.amount)), delta = target - (od.refundedDal || 0);
      if (delta <= 0) return;
      const { ref, w } = await wallet(t, od.uid);
      const over = delta > w.paid;   /* 01-01: 토스 콘솔에서 남은 달보다 많이 취소한 경우 → 운영자 확인용 표시 (이용권은 안 거둠) */
      const rf = K.refund(w, delta);
      t.set(ref, clean(w));
      t.update(orderRef, { status: pay.status, refundedDal: target });
      log(t, od.uid, { type: "refund", paid: -rf.back, cells: -rf.cut, order: pay.orderId, overRefund: over });
    });
    return res.status(200).send("ok");
  } catch (e) {
    return res.status(500).send("error");
  }
});

/* ── 매일 아침 7시 웹 푸시 (push.js): pushApi · dailyPush · dailySajuPush · pushTest ── */
const PUSH = require("./push.js");
exports.pushApi = PUSH.pushApi;
exports.dailyPush = PUSH.dailyPush;
exports.dailySajuPush = PUSH.dailySajuPush;
exports.pushTest = PUSH.pushTest;

/* 옛 추가 뽑기(이전 상품) 차감 — 남겨 둠 */
exports.useCredit = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "로그인 필요");
  const ref = db.collection("entitlements").doc(req.auth.uid);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref), n = (s.exists && s.data().credits) || 0;
    if (n < 1) throw new HttpsError("failed-precondition", "추가 뽑기 없음");
    t.update(ref, { credits: n - 1, updatedAt: FV.serverTimestamp() });
    return { credits: n - 1 };
  });
});

/* 01-01 보안: 예산 알림이 한도를 넘으면 결제 연결을 끊음 (guard.js · README-blaze.md) */
exports.killBilling = GUARD.killBillingFn(REGION);

/* 01-01 네이버 로그인 (naver.js) */
Object.assign(exports, require("./naver.js"));
