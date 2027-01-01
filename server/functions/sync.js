/* sync.js — 배포 전에 화면 쪽 catalog.js · dalcore.js · config.js(푸시 공개 키) · content.js(카드 이름·한 줄) 를 functions/ 로 복사 (firebase.json predeploy 가 자동으로 부름) */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "..");
["catalog.js", "dalcore.js", "config.js", "content.js"].forEach((f) => { fs.copyFileSync(path.join(root, f), path.join(__dirname, f)); console.log("copied", f); });

/* 01-01 L4-B: 한밤사주 유료 풀이 가격표를 화면 파일(saju/js/saju-products.js)에서 그대로 읽어 saju-prices.json 으로. 가격은 한 곳에서만 고침 */
const SJSRC = fs.readFileSync(path.join(root, "saju", "js", "saju-products.js"), "utf8");
const SJ = require("./items.js").parseSajuProducts(SJSRC), want = (SJSRC.match(/Object\.freeze\(\{\s*id:/g) || []).length;
if (!want || Object.keys(SJ).length !== want) { console.error("사주 가격표를 다 못 읽음: " + Object.keys(SJ).length + " / " + want); process.exit(1); }   /* 01-01 검수: 조용히 빠지지 않게 */
fs.writeFileSync(path.join(__dirname, "saju-prices.json"), JSON.stringify(SJ, null, 1)); console.log("saju prices", Object.keys(SJ).length);
