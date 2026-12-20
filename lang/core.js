/*
 * 한글로 — 언어 공통 도구
 *  - 한글 음절 조합 (초성·중성·종성)
 *  - 음소 → 한글 음절 변환기 (스페인어·프랑스어·독일어가 함께 씀)
 *  - 언어 등록소: HangulroLangs[code] = { convert(text, mode) → [토큰] }
 *    토큰 = { orig, syllables:[{text, stress}], info, guess }
 */
(function (root) {
  'use strict';
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  var JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function compose(cho, jung, jong) {
    var c = CHO.indexOf(cho), v = JUNG.indexOf(jung), j = JONG.indexOf(jong || '');
    if (c < 0 || v < 0 || j < 0) return '?';
    return String.fromCharCode(0xAC00 + (c * 21 + v) * 28 + j);
  }
  var Y_FORM = { 'ㅏ': 'ㅑ', 'ㅐ': 'ㅒ', 'ㅓ': 'ㅕ', 'ㅗ': 'ㅛ', 'ㅔ': 'ㅖ', 'ㅜ': 'ㅠ', 'ㅣ': 'ㅣ', 'ㅡ': 'ㅡ', 'ㅚ': 'ㅚ', 'ㅟ': 'ㅟ' };
  var W_FORM = { 'ㅏ': 'ㅘ', 'ㅐ': 'ㅙ', 'ㅓ': 'ㅝ', 'ㅗ': 'ㅝ', 'ㅔ': 'ㅞ', 'ㅣ': 'ㅟ', 'ㅜ': 'ㅜ', 'ㅡ': 'ㅢ' };
  var UNY = { 'ㅑ': 'ㅏ', 'ㅒ': 'ㅐ', 'ㅕ': 'ㅓ', 'ㅖ': 'ㅔ', 'ㅛ': 'ㅗ', 'ㅠ': 'ㅜ' };
  function glide(v, g, cho) {
    if (g === 'y') { if (cho === 'ㅈ' || cho === 'ㅊ' || cho === 'ㅉ') return v; return Y_FORM[v] || v; }
    if (g === 'w') return W_FORM[v] || v;
    return v;
  }

  /* ── 음소열 → 한글 ──
   * 음소: 모음 a e i o u ue(위) eu(외) ə(으) ɐ(어)
   *       자음 p b t d k g f v s z sh zh ch dj ts h x(흐) ç(히) m n ny NG l r y w
   * 각 음소는 {p, stress?}. 언어별 차이는 opt 로 조절.
   *   opt.kCoda  : 자음 앞 k → ㄱ받침 (스페인어 acción 악시온)
   *   opt.pCoda  : 자음 앞 p → ㅂ받침
   *   opt.yFinal : 모음 뒤 어말 y → '유' (프랑스어 Marseille 마르세유) / 기본 '이'
   */
  var V = { a: 'ㅏ', e: 'ㅔ', i: 'ㅣ', o: 'ㅗ', u: 'ㅜ', ue: 'ㅟ', eu: 'ㅚ', 'ə': 'ㅡ', 'ɐ': 'ㅓ', ae: 'ㅐ' };
  var ON = { p: 'ㅍ', b: 'ㅂ', t: 'ㅌ', d: 'ㄷ', k: 'ㅋ', g: 'ㄱ', f: 'ㅍ', v: 'ㅂ', s: 'ㅅ', z: 'ㅈ', sh: 'ㅅ', zh: 'ㅈ',
    ch: 'ㅊ', dj: 'ㅈ', ts: 'ㅊ', h: 'ㅎ', x: 'ㅎ', 'ç': 'ㅎ', m: 'ㅁ', n: 'ㄴ', ny: 'ㄴ', NG: 'ㅇ', l: 'ㄹ', r: 'ㄹ', y: 'ㅇ', w: 'ㅇ' };
  function isV(ph, i) { return i >= 0 && i < ph.length && V[ph[i].p] !== undefined; }

  function phonesToHangul(ph, opt) {
    opt = opt || {};
    var out = [], onset = null, gl = null;
    var last = function () { return out[out.length - 1]; };
    var push = function (cho, jung, st) { out.push({ cho: cho, jung: jung, jong: '', stress: !!st }); return last(); };
    var free = function () { var l = last(); return l && !l.jong; };
    var epen = function (p, v) { var s = push(ON[p], v || 'ㅡ'); s.epen = true; return s; };
    for (var i = 0; i < ph.length; i++) {
      var p = ph[i].p, nx = ph[i + 1] ? ph[i + 1].p : null;
      if (V[p] !== undefined) {
        var cho = onset || 'ㅇ', v = V[p];
        if (gl === 'y' && v === 'ㅡ') v = 'ㅜ';            // sh + ə → 슈 (cheville 슈비유)
        v = glide(v, gl, cho);
        push(cho, v, ph[i].stress);
        onset = null; gl = null;
        continue;
      }
      var nV = isV(ph, i + 1), nGV = (nx === 'y' || nx === 'w') && isV(ph, i + 2);
      if (nV || nGV) {
        if (p === 'l' && i > 0 && last() && !last().jong && ph[i - 1].p !== 'n' && ph[i - 1].p !== 'm' && ph[i - 1].p !== 'NG' && ph[i - 1].p !== 'ɐ') last().jong = 'ㄹ';
        if (p === 'NG') { if (free()) last().jong = 'ㅇ'; onset = 'ㅇ'; continue; }
        if (p === 'y') { onset = 'ㅇ'; gl = 'y'; continue; }
        if (p === 'w') { onset = 'ㅇ'; gl = 'w'; continue; }
        if (nx === 'y' && nGV) { onset = ON[p]; gl = 'y'; i++; continue; }
        if (nx === 'w' && nGV) {
          if (p === 'k' || p === 'g' || p === 'h') { onset = ON[p]; gl = 'w'; i++; continue; }
          epen(p); continue;
        }
        onset = ON[p];
        if (p === 'sh' || p === 'ny') gl = 'y';
        continue;
      }
      // 모음이 따르지 않는 자음
      if (p === 'y') { if (last() && !last().epen) push('ㅇ', opt.yFinal || 'ㅣ'); continue; }
      if (p === 'w') { push('ㅇ', 'ㅜ'); continue; }
      if (p === 'h') continue;
      if (p === 'm' || p === 'n' || p === 'NG') {
        if (free() && (!last().epen || opt.nasalOnEpen !== false)) { last().jong = p === 'm' ? 'ㅁ' : p === 'n' ? 'ㄴ' : 'ㅇ'; continue; }
        if (p === 'NG') { push('ㅇ', 'ㅡ').jong = 'ㅇ'; continue; }
        epen(p); continue;
      }
      // l + 어말 비음 → ㄹ름/ㄹ른 (film 필름)
      if (p === 'l' && (nx === 'm' || nx === 'n') && i + 2 === ph.length && free()) { last().jong = 'ㄹ'; push('ㄹ', 'ㅡ'); continue; }
      if (p === 'l') { if (free()) { last().jong = 'ㄹ'; continue; } epen(p); continue; }
      if (p === 'k' && opt.kCoda && (ph[i].coda || (nx && !opt.kCodaMarked && !{ l: 1, r: 1 }[nx]) || (!nx && opt.kFinalCoda)) && free() && !last().epen) { last().jong = 'ㄱ'; continue; }
      if (p === 'p' && opt.pCoda && nx && !{ l: 1, r: 1 }[nx] && free() && !last().epen) { last().jong = 'ㅂ'; continue; }
      if (p === 'sh') { epen(p, nx === null ? (opt.shFinal || 'ㅣ') : 'ㅠ'); continue; }
      if (p === 'zh') { epen(p, opt.zhFinal || 'ㅜ'); continue; }
      if (p === 'ch' || p === 'dj') { epen(p, 'ㅣ'); continue; }
      if (p === 'ç') { epen(p, 'ㅣ'); continue; }
      if (p === 'ny') { epen(p, opt.nyFinal || 'ㅣ'); continue; }
      epen(p);
    }
    if (onset && onset !== 'ㅇ') push(onset, 'ㅡ');
    return out.map(function (s) { return { text: compose(s.cho, s.jung, s.jong), stress: s.stress }; });
  }

  // 악센트(성조) 기호 떼기
  function stripMarks(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); }

  // 라틴 문자 언어 공통: 문장을 단어/문장부호로 나눠 단어마다 변환
  function latinConvert(text, wordFn) {
    var re = /[A-Za-zÀ-ÖØ-öø-ɏḀ-ỿ'’]+|\d+|[^\sA-Za-zÀ-ÖØ-öø-ɏḀ-ỿ\d]+/g, m, out = [];
    while ((m = re.exec(text))) {
      var t = m[0];
      if (/^[A-Za-zÀ-ÖØ-öø-ɏḀ-ỿ]/.test(t)) {
        var r = wordFn(t);
        out.push({ orig: t, syllables: r.syllables, info: r.info || '', guess: !!r.guess });
      } else out.push({ orig: t, punct: true });
    }
    return out;
  }

  var api = {
    compose: compose, glide: glide, Y_FORM: Y_FORM, W_FORM: W_FORM, UNY: UNY,
    phonesToHangul: phonesToHangul, stripMarks: stripMarks, latinConvert: latinConvert,
    langs: {}
  };
  // 용례 비교용: 여러 단어를 이어 붙인 한글 (지명·인명은 붙여 씀)
  api.joinWords = function (src, wordFn) {
    return src.split(/[\s-]+/).filter(Boolean).map(function (w) {
      return wordFn(w.replace(/[’']/g, '')).syllables.map(function (s) { return s.text; }).join('');
    }).join('');
  };
  api.register = function (code, impl) { api.langs[code] = impl; };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HangulroCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
