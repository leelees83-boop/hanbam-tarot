/* saju-visual.js — 그림으로 보는 내 사주 (01-01 님 OK: draft/saju-visual.html 시안을 정통 사주·만세력·오행 결과 맨 위에).
   님이 만든 육십갑자 60개·음양오행 6개·상생상극 그림을 그대로 잘라 만든 스프라이트(assets/saju/icons/)만 씀. 다시 그린 것 없음.
   글씨 대신 그림: 기둥 하나 = 60갑자 아이콘 한 장 + "해 · 호랑이", 다섯 기운 = 오행 아이콘 + 점 개수, 한자 낱말은 한글로. */
const STEM = { 갑: ['큰 나무', '곧게 자라는 큰 나무'], 을: ['풀꽃', '휘어져도 살아나는 풀꽃'], 병: ['해', '환하게 비추는 해'], 정: ['촛불', '곁을 데우는 촛불'], 무: ['큰 산', '든든한 큰 산'], 기: ['논밭', '무엇이든 길러 내는 논밭'], 경: ['바위', '단단한 바위·쇠'], 신: ['보석', '반짝이는 보석'], 임: ['큰 바다', '넓은 바다'], 계: ['빗물', '촉촉한 빗물'] };
const AN = { 자: '쥐', 축: '소', 인: '호랑이', 묘: '토끼', 진: '용', 사: '뱀', 오: '말', 미: '양', 신: '원숭이', 유: '닭', 술: '개', 해: '돼지' };
const EN = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const OI = { 목: 0, 화: 1, 토: 2, 금: 3, 수: 4 };
const KEY = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const TIP = { 목: '초록 옷·산책·식물 키우기', 화: '햇볕 쬐기·밝은 색·사람 만나기', 토: '규칙적인 밥·정리 정돈·흙 만지기', 금: '흰색·정리된 책상·마무리 습관', 수: '물 마시기·푹 자기·조용히 생각하기' };
const POS = [['hour', '태어난 시'], ['day', '태어난 날 · 나'], ['month', '태어난 달'], ['year', '태어난 해']];
const STEMS = '갑을병정무기경신임계', BRS = '자축인묘진사오미신유술해';

function gzNo(p) { const a = STEMS.indexOf(p.stem), b = BRS.indexOf(p.branch); for (let n = 0; n < 60; n++) if (n % 10 === a && n % 12 === b) return n + 1; return 0; }
const gzPos = (n) => 'background-position:calc(var(--s)*' + (-((n - 1) % 10)) + ') calc(var(--s)*' + (-Math.floor((n - 1) / 10)) + ')';
const ohPos = (i) => 'background-position:calc(var(--s)*-' + i + ') 0';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** 결과 맨 위에 붙일 그림 요약 HTML. 계산 결과(me)가 이상하면 빈 글자 (결과 화면은 그대로) */
export function visualTop(me) {
  try {
    const P = me && me.pillars, E = me && me.elements; if (!P || !P.day || !E) return '';
    let h = '<section class="sv" aria-label="그림으로 보는 내 사주"><h3 class="sv-h">내 여덟 글자<small>기둥 하나 = 그림 하나</small></h3><div class="sv-pil">';
    for (const [k, lab] of POS) {
      const p = P[k], n = p && gzNo(p);
      if (!p || !n) { h += '<div class="sv-col"><p>' + lab + '</p><span class="sv-gz sv-none" aria-hidden="true"></span><b>?</b><small>시간 모름</small></div>'; continue; }
      h += '<div class="sv-col' + (k === 'day' ? ' me' : '') + '"><p>' + lab + '</p><span class="sv-gz" role="img" aria-label="' + esc(p.kor) + '" style="' + gzPos(n) + '"></span><b>' + esc(p.kor) + '</b><small>' + esc((STEM[p.stem] || [''])[0] + ' · ' + (AN[p.branch] || '')) + '</small></div>';
    }
    h += '</div><p class="sv-lg">위 색 = 위 글자의 기운 · 동물 = 띠 · 노란 빛 = 나를 뜻하는 자리</p>';
    const ks = ['wood', 'fire', 'earth', 'metal', 'water'], mx = Math.max(...ks.map((k) => E[k] || 0));
    h += '<h3 class="sv-h">다섯 기운<small>점 하나 = 글자 하나</small></h3><div class="sv-five">';
    for (const k of ks) {
      const ko = KEY[k], n = E[k] || 0;
      h += '<div class="sv-fv sv-' + k + '">' + (n === mx && n > 0 ? '<em class="hi">많아요</em>' : n === 0 ? '<em class="lo">비었어요</em>' : '') + '<span class="sv-oh" aria-hidden="true" style="' + ohPos(OI[ko]) + '"></span><b>' + EN[ko] + '</b><span class="sv-dots" aria-label="' + n + '개">' + '<i></i>'.repeat(Math.min(n, 8)) + '</span></div>';
    }
    h += '</div><img class="sv-wheel" src="/assets/saju/icons/ohaeng-wheel.webp" width="240" height="240" alt="오행이 서로 돕고(초록 화살표) 누르는(분홍 화살표) 그림" loading="lazy" decoding="async"><p class="sv-lg c">초록 화살표 = 도와줘요 · 분홍 화살표 = 눌러 줘요</p>';
    const d = P.day, dEl = d.element && d.element.stem, dom = (E.dominant || [])[0], lack = (E.lacking || [])[0];
    const card = (i, main, sub) => '<div class="sv-sc"><span class="sv-oh" aria-hidden="true" style="' + ohPos(i) + '"></span><p>' + main + '<small>' + sub + '</small></p></div>';
    h += '<div class="sv-sum">' +
      (dEl in OI ? card(OI[dEl], '나는 <b>' + esc((STEM[d.stem] || ['', ''])[1]) + '</b> 같은 사람', '태어난 날 위 글자가 나를 뜻해요') : '') +
      (dom in OI ? card(OI[dom], '<b>' + EN[dom] + '</b> 기운이 가장 힘이 세요', '잘하는 일도, 지치는 이유도 여기서 와요') : '') +
      (lack in OI ? card(OI[lack], '<b>' + EN[lack] + '</b> 기운을 채우면 편해져요', TIP[lack]) : card(5, '다섯 기운이 <b>고르게</b> 있어요', '비어 있는 기운이 없어요')) +
      '</div></section>';
    return h;
  } catch (_) { return ''; }
}
/** 01-02 님 "풀이 읽어주기는 그림으로 나온 것까지 전부 풀어서": 위 그림 요약을 말로 (읽어주기 전용, 화면엔 안 씀) */
export function visualSpeech(me) {
  try {
    const P = me && me.pillars, E = me && me.elements; if (!P || !P.day || !E) return '';
    const out = ['그림으로 보는 내 사주. 내 여덟 글자예요. 기둥 하나가 그림 하나예요.'];
    for (const [k, lab] of POS) {
      const p = P[k], n = p && gzNo(p);
      if (!p || !n) { out.push(lab.replace(' · 나', '') + ' 기둥은 시간을 몰라서 비워 뒀어요.'); continue; }
      out.push(lab.replace(' · 나', '') + ' 기둥은 ' + p.kor + '. ' + '그림은 ' + (STEM[p.stem] || [''])[0] + ', ' + (AN[p.branch] || '') + '.' + (k === 'day' ? ' 노란 빛이 도는 이 자리가 바로 나예요.' : ''));
    }
    const ks = ['wood', 'fire', 'earth', 'metal', 'water'], mx = Math.max(...ks.map((k) => E[k] || 0));
    out.push('다섯 기운. 점 하나가 글자 하나예요. ' + ks.map((k) => { const ko = KEY[k], n = E[k] || 0; return EN[ko] + ' ' + n + '개' + (n === mx && n > 0 ? ', 가장 많아요' : n === 0 ? ', 비었어요' : ''); }).join('. ') + '.');
    out.push('둥근 그림은 다섯 기운이 서로 돕고 누르는 모습이에요. 초록 화살표는 도와주는 사이, 분홍 화살표는 눌러 주는 사이예요. 나무는 불을, 불은 흙을, 흙은 쇠를, 쇠는 물을, 물은 나무를 도와줘요.');
    const d = P.day, dEl = d.element && d.element.stem, dom = (E.dominant || [])[0], lack = (E.lacking || [])[0];
    if (dEl in OI) out.push('나는 ' + (STEM[d.stem] || ['', ''])[1] + ' 같은 사람이에요. 태어난 날 위 글자가 나를 뜻해요.');
    if (dom in OI) out.push(EN[dom] + ' 기운이 가장 힘이 세요. 잘하는 일도, 지치는 이유도 여기서 와요.');
    out.push(lack in OI ? EN[lack] + ' 기운을 채우면 편해져요. ' + TIP[lack] + '가 도움이 돼요.' : '다섯 기운이 고르게 있어요. 비어 있는 기운이 없어요.');
    return out.join('\n');
  } catch (_) { return ''; }
}
export default { visualTop, visualSpeech };
