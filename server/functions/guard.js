/* guard.js — 요금 폭탄·공격 막기 (2027-01-01 님 "보안 철저하게 구성하는 거 준비해서 진행"). 아직 배포 안 함.
   1) killBilling  예산 알림(Pub/Sub 주제 billing-budget)이 한도를 넘었다고 오면 이 프로젝트의 결제 연결을 끊음 → 모든 유료 기능이 멈춤
      (Google 안내: 결제를 끊으면 리소스가 바로 멈추고, 일부는 복구가 안 될 수 있음. 다시 켜는 법은 README-blaze.md)
   2) appCheck     우리 사이트(App Check 토큰)에서 온 요청만 통과. APP_CHECK_MODE=monitor 면 기록만, enforce 면 막음
   3) limit        사용자별 요청 횟수 제한 (Firestore rl/{키} 한 칸, 서버만 읽고 씀)
   계산은 Firebase 없이도 돌아가게 나눔 → test-guard.mjs 로 검사 */
"use strict";

/** 예산 알림 메시지가 '한도 넘음'인지. Cloud Billing 예산 알림 본문 { costAmount, budgetAmount, ... } */
function overBudget(msg) {
  const c = Number(msg && msg.costAmount), b = Number(msg && msg.budgetAmount);
  return Number.isFinite(c) && Number.isFinite(b) && b > 0 && c >= b;
}

/** 창(window) 안 요청 횟수 계산. doc = { n, t0 } 또는 null. 반환 { ok, next } (next = 새로 쓸 값) */
function step(doc, now, max, windowMs) {
  if (!doc || !(now - doc.t0 < windowMs)) return { ok: true, next: { n: 1, t0: now } };
  if (doc.n >= max) return { ok: false, next: doc, retryMs: doc.t0 + windowMs - now };
  return { ok: true, next: { n: doc.n + 1, t0: doc.t0 } };
}

function make(admin, db) {
  const { defineString } = require("firebase-functions/params");
  const MODE = defineString("APP_CHECK_MODE", { default: "monitor" });

  async function appCheck(req) {
    const tok = req.get("X-Firebase-AppCheck") || "";
    let ok = false;
    if (tok) { try { await admin.appCheck().verifyToken(tok); ok = true; } catch (_) { ok = false; } }
    if (!ok) {
      if (MODE.value() === "enforce") throw Object.assign(new Error("우리 사이트에서 온 요청이 아니야"), { status: 401 });
      console.warn("appcheck-miss", { path: req.path, hasToken: !!tok });   /* monitor: 막지 않고 기록만 */
    }
    return ok;
  }

  /** key 마다 windowSec 동안 max 번까지. 넘으면 429 */
  async function limit(key, max, windowSec) {
    const ref = db.collection("rl").doc(String(key).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 120));
    const now = Date.now();
    const r = await db.runTransaction(async (t) => {
      const s = await t.get(ref), out = step(s.exists ? s.data() : null, now, max, windowSec * 1000);
      if (out.ok) t.set(ref, Object.assign({}, out.next, { exp: new Date(now + windowSec * 2000) }));
      return out;
    });
    if (!r.ok) throw Object.assign(new Error("잠깐만, 너무 자주 눌렀어. " + Math.ceil(r.retryMs / 1000) + "초 뒤에 다시 해 줘"), { status: 429 });
  }
  return { appCheck, limit };
}

/** 예산 초과 → 결제 끊기 (Pub/Sub). 서비스 계정에 '결제 계정 관리자' 권한이 있어야 동작 (README-blaze.md 4번) */
function killBillingFn(REGION) {
  const { onMessagePublished } = require("firebase-functions/v2/pubsub");
  return onMessagePublished({ topic: "billing-budget", region: REGION, maxInstances: 1 }, async (event) => {
    const msg = (event.data && event.data.message && event.data.message.json) || {};
    if (!overBudget(msg)) { console.log("budget ok", msg.costAmount, msg.budgetAmount); return; }
    const projectId = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
    const { CloudBillingClient } = require("@google-cloud/billing");
    const billing = new CloudBillingClient(), name = "projects/" + projectId;
    const [info] = await billing.getProjectBillingInfo({ name });
    if (!info.billingEnabled) { console.log("billing already off"); return; }
    await billing.updateProjectBillingInfo({ name, projectBillingInfo: { billingAccountName: "" } });
    console.error("BILLING DISABLED: 예산 초과", msg.costAmount, msg.budgetAmount);
  });
}

module.exports = { overBudget, step, make, killBillingFn };
