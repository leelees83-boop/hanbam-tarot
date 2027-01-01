/* test-guard.mjs — 요금 폭탄·공격 막기 계산 검사: node server/functions/test-guard.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const G = require("./guard.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
ok(G.overBudget({ costAmount: 10001, budgetAmount: 10000 }), "한도 넘으면 끊기");
ok(G.overBudget({ costAmount: 10000, budgetAmount: 10000 }), "딱 한도면 끊기");
ok(!G.overBudget({ costAmount: 5000, budgetAmount: 10000 }), "절반이면 그대로");
ok(!G.overBudget({}), "이상한 메시지는 그대로");
ok(!G.overBudget({ costAmount: 1, budgetAmount: 0 }), "예산 0원 메시지는 무시");
let d = null, t = 1e6, n = 0;
for (let i = 0; i < 60; i++) { const r = G.step(d, t + i, 60, 60000); if (r.ok) { n++; d = r.next; } }
ok(n === 60, "1분에 60번까지 통과");
let r = G.step(d, t + 100, 60, 60000); ok(!r.ok && r.retryMs > 0, "61번째는 막힘");
r = G.step(d, t + 60001, 60, 60000); ok(r.ok && r.next.n === 1, "1분 지나면 다시 1번부터");
console.log("결과: " + pass + " 통과 · " + fail + " 실패"); process.exit(fail ? 1 : 0);
