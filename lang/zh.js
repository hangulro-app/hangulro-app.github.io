/*
 * 중국어 → 한글
 *  1) 한자 → 병음: 오픈소스 pinyin-pro (MIT, 낱말 단위로 다음자(多音字) 구분)
 *  2) 병음 → 한글: 국립국어원 「외래어 표기법」 중국어 표기법 (주음 부호와 한글 대조표)
 *  성조는 한글로 적지 않고, 단어를 누르면 병음(성조 포함)을 보여 준다.
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');
  var P = root.pinyinPro || (typeof require !== 'undefined' ? require('../vendor/pinyin-pro.js') : null);

  var INI = { b: 'ㅂ', p: 'ㅍ', m: 'ㅁ', f: 'ㅍ', d: 'ㄷ', t: 'ㅌ', n: 'ㄴ', l: 'ㄹ', g: 'ㄱ', k: 'ㅋ', h: 'ㅎ',
    j: 'ㅈ', q: 'ㅊ', x: 'ㅅ', zh: 'ㅈ', ch: 'ㅊ', sh: 'ㅅ', r: 'ㄹ', z: 'ㅉ', c: 'ㅊ', s: 'ㅆ' };
  // 운모 → [첫 모음, 받침, 뒤따르는 음절들]  (첫 모음이 성모와 합쳐진다)
  var FIN = {
    a: ['ㅏ'], o: ['ㅗ'], e: ['ㅓ'], 'ê': ['ㅔ'], ai: ['ㅏ', '', '이'], ei: ['ㅔ', '', '이'], ao: ['ㅏ', '', '오'], ou: ['ㅓ', '', '우'],
    an: ['ㅏ', 'ㄴ'], en: ['ㅓ', 'ㄴ'], ang: ['ㅏ', 'ㅇ'], eng: ['ㅓ', 'ㅇ'], er: ['ㅓ', 'ㄹ'], ong: ['ㅜ', 'ㅇ'],
    i: ['ㅣ'], ia: ['ㅑ'], ie: ['ㅖ'], iao: ['ㅑ', '', '오'], iu: ['ㅠ'], ian: ['ㅖ', 'ㄴ'], 'in': ['ㅣ', 'ㄴ'], iang: ['ㅑ', 'ㅇ'],
    ing: ['ㅣ', 'ㅇ'], iong: ['ㅠ', 'ㅇ'],
    u: ['ㅜ'], ua: ['ㅘ'], uo: ['ㅝ'], uai: ['ㅘ', '', '이'], ui: ['ㅜ', '', '이'], uan: ['ㅘ', 'ㄴ'], un: ['ㅜ', 'ㄴ'], uang: ['ㅘ', 'ㅇ'],
    'ü': ['ㅟ'], 'üe': ['ㅞ'], 'üan': ['ㅟ', '', '안'], 'ün': ['ㅟ', 'ㄴ']
  };
  // 성모 없는 음절 (y, w 로 시작)
  var ZERO = {
    yi: ['ㅣ'], ya: ['ㅑ'], ye: ['ㅖ'], yao: ['ㅑ', '', '오'], you: ['ㅠ'], yan: ['ㅖ', 'ㄴ'], yin: ['ㅣ', 'ㄴ'], yang: ['ㅑ', 'ㅇ'],
    ying: ['ㅣ', 'ㅇ'], yong: ['ㅠ', 'ㅇ'], yu: ['ㅟ'], yue: ['ㅞ'], yuan: ['ㅟ', '', '안'], yun: ['ㅟ', 'ㄴ'],
    wu: ['ㅜ'], wa: ['ㅘ'], wo: ['ㅝ'], wai: ['ㅘ', '', '이'], wei: ['ㅞ', '', '이'], wan: ['ㅘ', 'ㄴ'], wen: ['ㅝ', 'ㄴ'],
    wang: ['ㅘ', 'ㅇ'], weng: ['ㅝ', 'ㅇ']
  };
  var UNY = C.UNY;

  // 성조 없는 병음 한 음절 → 한글 음절 배열
  function syl(py) {
    py = py.toLowerCase().replace(/v/g, 'ü').replace(/u:/g, 'ü');
    var f, ini = null;
    if (ZERO[py]) f = ZERO[py];
    else if (FIN[py]) f = FIN[py];                    // a, o, e, er, ai… (성모 없음)
    else {
      var m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])(.+)$/.exec(py);
      if (!m) return null;
      ini = m[1]; var fin = m[2];
      if ((ini === 'j' || ini === 'q' || ini === 'x') && fin.charAt(0) === 'u') fin = 'ü' + fin.slice(1);   // ju = jü
      if (/^(zh|ch|sh|r|z|c|s)$/.test(ini) && fin === 'i') fin = '_i';                                         // zhi 즈, si 쓰
      f = fin === '_i' ? ['ㅡ'] : FIN[fin];
      if (!f) return null;
    }
    var cho = ini ? INI[ini] : 'ㅇ', v = f[0];
    if (cho === 'ㅈ' || cho === 'ㅊ' || cho === 'ㅉ') v = UNY[v] || v;      // ㅈ·ㅉ·ㅊ 뒤 ㅑㅖㅛㅠ → ㅏㅔㅗㅜ (jia 자, qiu 추)
    if (ini && f === FIN.ui) v = 'ㅜ';                                          // gui 구이
    var out = [C.compose(cho, v, f[1] || '')];
    if (f[2]) out.push(f[2]);
    // üan 은 '위안', 성모 + üe 는 '웨' 그대로
    return out;
  }

  // 성조 부호가 붙은 병음 문자열 → 음절 목록 (용례 비교용)
  var ALL = null;
  function allSyllables() {
    if (ALL) return ALL;
    ALL = Object.keys(ZERO).concat(Object.keys(FIN));
    Object.keys(INI).forEach(function (i) {
      Object.keys(FIN).concat(['_i']).forEach(function (f) { if (f !== '_i') ALL.push(i + f); });
      ALL.push(i + 'i');
    });
    ALL.sort(function (a, b) { return b.length - a.length; });
    return ALL;
  }
  function splitPinyin(s) {
    s = s.normalize('NFD').replace(/[\u0300\u0301\u0304\u0306\u030c]/g, '').normalize('NFC').toLowerCase();
    var out = [];
    var set = {}; allSyllables().forEach(function (x) { set[x] = 1; });
    s.split(/[^a-zü]+/).forEach(function (part) {
      // 가장 적은 음절 수로 나누는 동적 계획법 (Tiananmen → tian an men)
      var best = [[]];
      for (var i = 1; i <= part.length; i++) {
        best[i] = null;
        for (var L = 1; L <= 6 && L <= i; L++) {
          var piece = part.slice(i - L, i);
          if (set[piece] && best[i - L] && (!best[i] || best[i - L].length + 1 < best[i].length)) best[i] = best[i - L].concat([piece]);
        }
      }
      if (best[part.length]) out = out.concat(best[part.length]);
    });
    return out;
  }

  var HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
  function convert(text) {
    var out = [];
    if (!P) return [{ orig: text, punct: true }];
    var seg = P.segment(text, { format: P.OutputFormat.AllSegment });
    seg.forEach(function (s) {
      var orig = s.origin;
      if (!HAN.test(orig)) {
        if (/^\s+$/.test(orig)) return;
        // 섞여 있는 영문·숫자·문장부호
        out.push({ orig: orig, punct: true });
        return;
      }
      var arr = P.pinyin(orig, { type: 'array', toneType: 'none' });
      var marks = P.pinyin(orig, { type: 'array' });
      if (orig === '了') { arr = ['le']; marks = ['le']; }   // 혼자 쓰인 了 는 대부분 le (丢了 듀러)
      var hs = [];
      arr.forEach(function (py) { var h = syl(py); if (h) h.forEach(function (t) { hs.push({ text: t, stress: false }); }); });
      out.push({ orig: orig, syllables: hs, info: '병음: ' + marks.join(' ') });
    });
    return out;
  }

  var impl = {
    name: '중국어', convert: convert, syl: syl,
    refConvert: function (src) {
      return splitPinyin(src).map(function (p) { var h = syl(p); return h ? h.join('') : ''; }).join('');
    }
  };
  C.register('zh', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
