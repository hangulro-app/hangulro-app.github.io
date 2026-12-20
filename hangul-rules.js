/*
 * 한글로 — 영어 발음(ARPAbet, CMU 발음사전) → 한글 표기 규칙 엔진
 *
 * 규칙의 뼈대는 국립국어원 「외래어 표기법」 제3장 제1절(영어의 표기)이고,
 * 국립국어원 외래어 표기 용례와 맞춰 보며 다듬었다. (rules.md 참고)
 *
 * mode:
 *   'standard' : 표기법 중심 (water → 워터)
 *   'natural'  : 실제 미국식 발음 중심 (water → 워러, twenty → 트웨니)
 *
 * 브라우저와 Node 양쪽에서 동작한다.
 */
(function (root) {
  'use strict';

  var VOWELS = { AA: 1, AE: 1, AH: 1, AO: 1, AW: 1, AY: 1, EH: 1, ER: 1, EY: 1, IH: 1, IY: 1, OW: 1, OY: 1, UH: 1, UW: 1 };
  // 단모음 → 한글 모음
  var MONO = { AA: 'ㅏ', AE: 'ㅐ', AH: 'ㅓ', AO: 'ㅗ', EH: 'ㅔ', ER: 'ㅓ', IH: 'ㅣ', IY: 'ㅣ', OW: 'ㅗ', UH: 'ㅜ', UW: 'ㅜ' };
  // 이중모음은 두 음절로 (규칙 제8항: 중모음은 각 단모음의 음가를 살려서)
  var DIPH = { AW: ['ㅏ', 'ㅜ'], AY: ['ㅏ', 'ㅣ'], EY: ['ㅔ', 'ㅣ'], OY: ['ㅗ', 'ㅣ'] };
  var Y_FORM = { 'ㅏ': 'ㅑ', 'ㅐ': 'ㅒ', 'ㅓ': 'ㅕ', 'ㅗ': 'ㅛ', 'ㅔ': 'ㅖ', 'ㅜ': 'ㅠ', 'ㅣ': 'ㅣ' };
  var W_FORM = { 'ㅏ': 'ㅘ', 'ㅐ': 'ㅙ', 'ㅓ': 'ㅝ', 'ㅗ': 'ㅝ', 'ㅔ': 'ㅞ', 'ㅣ': 'ㅟ', 'ㅜ': 'ㅜ' };
  // 첫소리
  var ONSET = {
    P: 'ㅍ', B: 'ㅂ', T: 'ㅌ', D: 'ㄷ', K: 'ㅋ', G: 'ㄱ', F: 'ㅍ', V: 'ㅂ', TH: 'ㅅ', DH: 'ㄷ',
    S: 'ㅅ', Z: 'ㅈ', SH: 'ㅅ', ZH: 'ㅈ', CH: 'ㅊ', JH: 'ㅈ', M: 'ㅁ', N: 'ㄴ', NG: 'ㅇ',
    L: 'ㄹ', R: 'ㄹ', HH: 'ㅎ', Y: 'ㅇ', W: 'ㅇ'
  };
  var CODA = { P: 'ㅂ', T: 'ㅅ', K: 'ㄱ', M: 'ㅁ', N: 'ㄴ', NG: 'ㅇ', L: 'ㄹ' };
  var SHORT = { AE: 1, EH: 1, IH: 1, UH: 1, AH: 1, AA: 1 };
  var LIQ_NASAL = { L: 1, R: 1, M: 1, N: 1 };
  var R_SCHWA = { IY: 1, IH: 1, EH: 1, UH: 1, UW: 1, AY: 1, OY: 1 };
  var INFL = { Z: 1, S: 1, D: 1 };

  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  var JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  function compose(s) {
    var c = CHO.indexOf(s.cho), v = JUNG.indexOf(s.jung), j = JONG.indexOf(s.jong || '');
    if (c < 0 || v < 0 || j < 0) return '?';
    return String.fromCharCode(0xAC00 + (c * 21 + v) * 28 + j);
  }

  function parse(pron) {
    // "K AH0 M P Y UW1 T ER0" → [{p:'K',s:-1}, {p:'AH',s:0}, ...]
    return pron.trim().split(/\s+/).map(function (t) {
      var m = /^([A-Z]+)([012])?$/.exec(t);
      return { p: m[1], s: m[2] === undefined ? -1 : +m[2] };
    });
  }

  function isV(ph, i) { return i >= 0 && i < ph.length && VOWELS[ph[i].p] === 1; }
  // i 뒤가 단어 끝이거나 굴절어미(-s, -d)만 남았는가
  function nearEnd(ph, i) {
    for (var k = i + 1; k < ph.length; k++) if (!INFL[ph[k].p]) return false;
    return true;
  }

  // 철자의 모음 묶음을 발음의 모음과 1:1로 맞춘다 (개수가 같을 때만).
  // 표준 모드에서 약모음(ə)과 [ɑ]를 철자에 맞춰 적는 데 쓴다 (monogram 모노그램, ticket 티켓).
  function alignVowels(word, ph) {
    var nV = 0; for (var k = 0; k < ph.length; k++) if (VOWELS[ph[k].p]) nV++;
    var groups = [], re = /[aeiou]+[wy]?|y(?![aeiou])/g, m;
    var w = word.replace(/^y(?=[aeiou])/, '_');
    while ((m = re.exec(w))) groups.push(m[0]);
    if (groups.length === nV + 1 && /[^aeiou]e$/.test(word)) groups.pop();          // 묵음 e (time, make)
    if (groups.length === nV + 1 && /[^aeiou]es$|[^aeiou]ed$/.test(word)) groups.splice(groups.length - 1, 1); // makes, liked
    if (groups.length !== nV) return null;
    var map = {}, g = 0;
    for (k = 0; k < ph.length; k++) if (VOWELS[ph[k].p]) map[k] = groups[g++];
    return map;
  }
  function vowelPos(ph, i) {
    var before = 0, after = 0;
    for (var k = 0; k < ph.length; k++) if (VOWELS[ph[k].p]) { if (k < i) before++; else if (k > i) after++; }
    return before === 0 ? 'first' : after === 0 ? 'last' : 'mid';
  }
  // 학습된 매개변수 (tools/learn_params.js 가 국립국어원 용례로 찾은 값)
  var PARAMS = /*PARAMS*/{"schwa":{"first_e":true,"first_i":true,"mid_e":true,"mid_i":true,"mid_o":true,"mid_y":true,"last_i":true,"last_y":true},"aaO":{"first":true,"mid":true,"last":true},"ihE":{"first":false,"mid":false,"last":false},"erO":{"first":true,"mid":false,"last":false},"yu":true,"rSchwaAO":false,"awCoda":false}/*END*/;
  var LETTER_V = { a: 'ㅏ', o: 'ㅗ', e: 'ㅔ', i: 'ㅣ', u: 'ㅓ', y: 'ㅣ' };

  /**
   * @param {string} pron  ARPAbet (CMU) 발음
   * @param {string} word  철자 (몇몇 규칙에서 철자를 참고)
   * @param {string} mode  'standard' | 'natural'
   * @returns {{text:string, syllables:Array<{text:string,stress:boolean}>}}
   */
  function toHangul(pron, word, mode) {
    word = (word || '').toLowerCase();
    mode = mode || 'standard';
    var ph = typeof pron === 'string' ? parse(pron) : pron;
    var out = [];           // {cho,jung,jong,stress}
    var onset = null;       // 다음 모음에 붙을 첫소리
    var glide = null;       // 'y' | 'w'
    var align = mode === 'standard' ? alignVowels(word, ph) : null;
    var last = function () { return out[out.length - 1]; };
    var push = function (cho, jung, stress) { out.push({ cho: cho, jung: jung, jong: '', stress: !!stress }); };
    var epenthetic = function (p) {
      // 모음 없이 남은 자음 → '으'(또는 '이')를 붙여 한 음절로 (제1~4항)
      var v = 'ㅡ';
      if (p === 'CH' || p === 'JH' || p === 'ZH') v = 'ㅣ';
      push(ONSET[p], v, false);
      last().epen = true;
    };
    var canCoda = function () { var l = last(); return l && !l.jong && !l.epen; };

    for (var i = 0; i < ph.length; i++) {
      var p = ph[i].p, st = ph[i].s;
      var nx = ph[i + 1] ? ph[i + 1].p : null;

      if (VOWELS[p]) {
        var cho = onset || 'ㅇ';
        var g = glide;
        onset = null; glide = null;
        var stressed = st === 1;
        var prev = i > 0 ? ph[i - 1].p : null;

        if (DIPH[p]) {
          var d = DIPH[p];
          // power(AW ER) → 파워, our → 아워
          if (p === 'AW' && (nx === 'ER' || (nx === 'R' && nearEnd(ph, i + 1)))) {
            push(cho, applyGlide(d[0], g, cho), stressed);
            push('ㅇ', 'ㅝ', false);
            i++;
            continue;
          }
          push(cho, applyGlide(d[0], g, cho), stressed);
          push('ㅇ', d[1], false);
          continue;
        }

        var v = MONO[p];
        // 음절성 자음: apple(AH0 L) → 애플, button(AH0 N) → 버튼, rhythm → 리듬
        if (p === 'AH' && st === 0 && i > 0 && !isV(ph, i - 1)) {
          if (nx === 'L' && nearEnd(ph, i + 1) && /(le|les|led|ling)$/.test(word)) v = 'ㅡ';
          else if (nx === 'N' && nearEnd(ph, i + 1) && { T: 1, D: 1, V: 1, Z: 1, S: 1 }[prev] && /(en|on|ain|ens|ons|ains|ened|ons)$/.test(word)) v = 'ㅡ';
          else if (nx === 'M' && nearEnd(ph, i + 1) && { S: 1, Z: 1, DH: 1, TH: 1 }[prev]) v = 'ㅡ';
        }
        // 어말의 철자 a 로 끝나는 약모음 → 아 (camera 카메라, pizza 피자)
        if (p === 'AH' && st === 0 && i === ph.length - 1 && word.length > 1 && /a$/.test(word) && !isV(ph, i - 1)) v = 'ㅏ';
        // 표준 모드: 철자에 맞춘 모음 (국립국어원 용례에서 학습한 PARAMS 표를 따른다)
        if (align && align[i] && v !== 'ㅡ') {
          var L1 = align[i], pos = vowelPos(ph, i);
          if (p === 'AH' && st === 0 && L1.length === 1 && LETTER_V[L1] && PARAMS.schwa[pos + '_' + L1]) v = LETTER_V[L1];
          else if (p === 'AA' && L1 === 'o' && PARAMS.aaO[pos]) v = 'ㅗ';
          else if (p === 'IH' && st === 0 && L1 === 'e' && PARAMS.ihE[pos]) v = 'ㅔ';
          else if (p === 'ER' && st === 0 && L1 === 'o' && PARAMS.erO[pos]) v = 'ㅗ';
          if ((p === 'UW' || p === 'UH') && !g && PARAMS.yu && /^(u|ew|eu|ue)/.test(L1) && { 'ㅌ': 1, 'ㄷ': 1, 'ㄴ': 1, 'ㅅ': 1, 'ㅈ': 1 }[cho]) g = 'y';
        }
        // w 뒤의 [ɑ]는 대부분 철자 o/a → 워 (watch 워치, want 원트)
        if (g === 'w' && p === 'AA') v = 'ㅓ';

        push(cho, applyGlide(v, g, cho), stressed);

        // ER + 모음: hurry → 허리
        if (p === 'ER' && isV(ph, i + 1)) { onset = 'ㄹ'; }
        continue;
      }

      // ── 자음 ──
      var nIsV = isV(ph, i + 1);
      var nGlideV = (nx === 'Y' || nx === 'W') && isV(ph, i + 2);

      // natural 모드: 미국식 탄설음(flap) t/d → ㄹ (water 워러, city 시리)
      if (mode === 'natural' && (p === 'T' || p === 'D') && nIsV && ph[i + 1].s === 0 &&
          i > 0 && (isV(ph, i - 1) || (ph[i - 1].p === 'R' && isV(ph, i - 2)))) {
        onset = 'ㄹ';
        continue;
      }
      // natural 모드: 모음 사이 nt 의 t 탈락 (twenty 트웨니, internet 이너넷)
      if (mode === 'natural' && p === 'T' && i > 1 && ph[i - 1].p === 'N' && isV(ph, i - 2) && nIsV && ph[i + 1].s === 0) {
        // 앞의 n 이 받침이 됐으면 첫소리로 옮긴다
        if (last() && last().jong === 'ㄴ') { last().jong = ''; onset = 'ㄴ'; }
        continue;
      }

      if (p === 'R' && nGlideV && isV(ph, i - 1)) continue;   // forward 포워드
      if (nIsV || nGlideV) {
        if (nx === 'W' && nGlideV && { L: 1, M: 1, N: 1, NG: 1 }[p] && isV(ph, i - 1) && canCoda()) {
          last().jong = CODA[p];        // always 올웨이즈, anyway 에니웨이
          continue;
        }
        // 모음 앞 자음 = 첫소리
        if (p === 'L' && i > 0 && !{ M: 1, N: 1, NG: 1 }[ph[i - 1].p] && last() && !last().jong) {
          last().jong = 'ㄹ';           // 어중 l → ㄹㄹ (slide 슬라이드)
        }
        if (p === 'NG') {                // 모음 앞 ng → ㅇ받침 + 모음 (singer 싱어)
          if (last() && !last().jong) last().jong = 'ㅇ';
          onset = 'ㅇ';
          continue;
        }
        if (nx === 'Y' && nGlideV) {
          // [dj], [lj], [nj] + ə → 디어, 리어, 니어 (제9항 3)
          if ({ D: 1, L: 1, N: 1 }[p] && ph[i + 2].p === 'AH' && ph[i + 2].s === 0) {
            push(ONSET[p], 'ㅣ', false);
            onset = 'ㅇ'; glide = null; i++;
            continue;
          }
          onset = ONSET[p]; glide = { SH: 1, CH: 1, JH: 1, ZH: 1 }[p] ? null : 'y';
          if (p === 'SH') glide = 'y';
          i++;
          continue;
        }
        if (nx === 'W' && nGlideV) {
          if ({ K: 1, G: 1, HH: 1 }[p]) { onset = ONSET[p]; glide = 'w'; i++; continue; }
          epenthetic(p);              // swing 스윙, twist 트위스트
          continue;
        }
        if (p === 'Y') { onset = 'ㅇ'; glide = 'y'; continue; }
        if (p === 'W') { onset = 'ㅇ'; glide = 'w'; continue; }
        onset = ONSET[p];
        if (p === 'SH') glide = 'y'; // shop 숍, fashion 패션
        continue;
      }

      // 모음이 따르지 않는 자음
      var pv = i > 0 ? ph[i - 1].p : null;
      if (p === 'R') {
        // 어말 [ə(r)] 류: beer 비어, chair 체어, tour 투어
        if ((R_SCHWA[pv] || (pv === 'AO' && PARAMS.rSchwaAO)) && nearEnd(ph, i)) push('ㅇ', 'ㅓ', false);
        continue;                      // 그 밖의 r 은 적지 않음 (car 카, park 파크)
      }
      if (p === 'Y' || p === 'W' || p === 'HH') continue;

      // ts → 츠, dz → 즈 (cats 캐츠, kids 키즈)
      if ((p === 'T' && nx === 'S') || (p === 'D' && nx === 'Z')) {
        if (!isV(ph, i + 2)) { push(p === 'T' ? 'ㅊ' : 'ㅈ', 'ㅡ', false); last().epen = true; i++; continue; }

      }

      if (p === 'P' || p === 'T' || p === 'K') {
        // 짧은 모음 뒤 어말, 또는 짧은 모음과 (유음·비음 아닌) 자음 사이 → 받침 (제1항)
        var shortBefore = (SHORT[pv] || (pv === 'AW' && (PARAMS.awCoda || mode === 'natural'))) && canCoda();
        var okNext = nx === null || !LIQ_NASAL[nx];
        if (shortBefore && okNext) { last().jong = CODA[p]; continue; }
        epenthetic(p);
        continue;
      }
      if (p === 'M' || p === 'N' || p === 'NG') {
        if (canCoda()) { last().jong = CODA[p]; continue; }
        if (p === 'NG') { push('ㅇ', 'ㅡ', false); last().jong = 'ㅇ'; continue; }
        epenthetic(p);
        continue;
      }
      if (p === 'L') {
        // l + 비음(어말) → ㄹ름/ㄹ른 (film 필름, helm 헬름)
        if ((nx === 'M' || nx === 'N') && nearEnd(ph, i + 1) && canCoda()) {
          last().jong = 'ㄹ';
          push('ㄹ', 'ㅡ', false);
          continue;
        }
        if (last() && !last().jong) { last().jong = 'ㄹ'; continue; }
        epenthetic(p);
        continue;
      }
      if (p === 'SH') {
        // 어말 → 시 (flash 플래시), 자음 앞 → 슈 (shrub 슈러브)
        push('ㅅ', nx === null ? 'ㅣ' : 'ㅠ', false);
        last().epen = true;
        continue;
      }
      epenthetic(p);
    }
    // 끝에 남은 첫소리(드묾)
    if (onset && onset !== 'ㅇ') { push(onset, 'ㅡ', false); }

    var syl = out.map(function (s) { return { text: compose(s), stress: s.stress }; });
    var nV = ph.filter(function (x) { return VOWELS[x.p]; }).length;
    return { text: syl.map(function (s) { return s.text; }).join(''), syllables: syl, vowels: nV };
  }

  function applyGlide(v, g, cho) {
    if (g === 'y') {
      // 치/지/시 계열 뒤에서는 ㅕ→ㅓ 등 (표기법상 '져, 쳐' 대신 '저, 처')
      if (cho === 'ㅈ' || cho === 'ㅊ') return v;
      return Y_FORM[v] || v;
    }
    if (g === 'w') return W_FORM[v] || v;
    return v;
  }

  /* ── 사전에 없는 단어: 철자로 발음을 추정 (간이 G2P) ── */
  var G2P_RULES = [
    // [철자 패턴, ARPAbet]  (긴 것부터)
    ['tion', 'SH AH0 N'], ['sion', 'ZH AH0 N'], ['ture', 'CH ER0'], ['ough', 'AO1'], ['augh', 'AO1'],
    ['igh', 'AY1'], ['tch', 'CH'], ['dge', 'JH'], ['sch', 'S K'],
    ['ck', 'K'], ['ph', 'F'], ['sh', 'SH'], ['ch', 'CH'], ['th', 'TH'], ['wh', 'W'], ['qu', 'K W'],
    ['ng', 'NG'], ['kn', 'N'], ['wr', 'R'],
    ['ee', 'IY1'], ['ea', 'IY1'], ['oo', 'UW1'], ['ai', 'EY1'], ['ay', 'EY1'], ['oa', 'OW1'],
    ['ou', 'AW1'], ['ow', 'OW1'], ['oi', 'OY1'], ['oy', 'OY1'], ['au', 'AO1'], ['aw', 'AO1'],
    ['ew', 'UW1'], ['ie', 'IY1'], ['er', 'ER0'], ['ir', 'ER1'], ['ur', 'ER1'], ['ar', 'AA1 R'], ['or', 'AO1 R'],
    ['a', 'AE1'], ['e', 'EH1'], ['i', 'IH1'], ['o', 'AA1'], ['u', 'AH1'], ['y', 'IY0'],
    ['b', 'B'], ['c', 'K'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'HH'], ['j', 'JH'], ['k', 'K'],
    ['l', 'L'], ['m', 'M'], ['n', 'N'], ['p', 'P'], ['q', 'K'], ['r', 'R'], ['s', 'S'], ['t', 'T'],
    ['v', 'V'], ['w', 'W'], ['x', 'K S'], ['z', 'Z']
  ];
  var LONG = { a: 'EY1', e: 'IY1', i: 'AY1', o: 'OW1', u: 'UW1' };
  function guessPron(word) {
    var w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return '';
    var res = [];
    // magic-e: a_e, i_e, o_e, u_e (make, time, home, cute)
    var magic = /^(.*)([aeiou])([bcdfgklmnprstvz])e(s|d)?$/.exec(w);
    var i = 0;
    while (i < w.length) {
      if (magic && i === magic[1].length && w.length > 3) {
        res.push(LONG[magic[2]]);
        i++;
        continue;
      }
      if (magic && i === w.length - 1 - (magic[4] ? 1 : 0) && w[i] === 'e') { i++; continue; }
      // c/g 앞의 e,i,y → s/j
      if (w[i] === 'c' && /[eiy]/.test(w[i + 1] || '')) { res.push('S'); i++; continue; }
      if (w[i] === 'y' && i === 0) { res.push('Y'); i++; continue; }
      if (w[i] === 'y' && i === w.length - 1 && i > 1 && !/[aeiou]/.test(w[i - 1])) { res.push(w.length <= 3 ? 'AY1' : 'IY0'); i++; continue; }
      var hit = false;
      for (var k = 0; k < G2P_RULES.length; k++) {
        var pat = G2P_RULES[k][0];
        if (w.substr(i, pat.length) === pat) {
          // 겹자음은 한 번만
          if (pat.length === 1 && i > 0 && w[i - 1] === w[i] && !/[aeiou]/.test(pat)) { hit = true; i++; break; }
          res.push(G2P_RULES[k][1]); i += pat.length; hit = true; break;
        }
      }
      if (!hit) i++;
    }
    // 강세: 첫 모음만 1, 나머지 0
    var seen = false;
    return res.join(' ').split(' ').map(function (t) {
      var m = /^([A-Z]+)([012])$/.exec(t);
      if (!m) return t;
      if (!seen) { seen = true; return m[1] + '1'; }
      return m[1] + '0';
    }).join(' ');
  }

  var api = { toHangul: toHangul, guessPron: guessPron, parse: parse, PARAMS: PARAMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HangulRules = api;
})(this);
