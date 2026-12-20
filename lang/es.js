/*
 * 스페인어 → 한글 (국립국어원 「외래어 표기법」 에스파냐어 표기 세칙 기반)
 * 스페인어는 철자대로 읽으므로 철자 → 음소 규칙으로 처리한다. 강세 규칙도 적용.
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');
  var VOW = 'aeiouáéíóúü';
  var STRONG = 'aeoáéó', ACC = 'áéíóú';
  function isVow(ch) { return ch && VOW.indexOf(ch) >= 0; }

  function toPhones(word) {
    var w = word.toLowerCase(), ph = [], i = 0;
    var add = function (p, src) { ph.push({ p: p, src: src }); };
    while (i < w.length) {
      var c = w[i], n = w[i + 1] || '', n2 = w[i + 2] || '';
      if (c === 'c' && n === 'h') { add('ch'); i += 2; continue; }
      if (c === 'l' && n === 'l') { add('y'); i += 2; continue; }
      if (c === 'r' && n === 'r') { add('r'); i += 2; continue; }
      if (c === 'q' && n === 'u') { add('k'); i += 2; continue; }
      if (c === 'g' && n === 'u' && 'eéií'.indexOf(n2) >= 0) { add('g'); i += 2; continue; }      // guerra 게라
      if (c === 'g' && n === 'ü') { add('g'); add('w'); i += 2; continue; }                      // pingüino
      if ((c === 'c' || c === 'g') && n === 'u' && 'aá'.indexOf(n2) >= 0) { add(c === 'c' ? 'k' : 'g'); add('w'); i += 2; continue; } // Ecuador 에콰도르
      if (c === n && 'bcdfgkmnpstvz'.indexOf(c) >= 0 && !(c === 'c' && 'eéií'.indexOf(n2) >= 0)) { i++; continue; } // 겹자음은 하나로 (Montt)
      if (c === 'c') { add('eéiíy'.indexOf(n) >= 0 && n ? 's' : 'k'); i++; continue; }
      if (c === 'g') { add('eéiíy'.indexOf(n) >= 0 && n ? 'h' : 'g'); i++; continue; }
      if (c === 'j') { add(isVow(n) ? 'h' : 'x'); i++; continue; }   // 어말 j → 흐 (Panabaj 파나바흐)
      if (c === 'h') { i++; continue; }                     // 묵음
      if (c === 'z') { add('s'); i++; continue; }
      if (c === 'v' || c === 'b') { add('b'); i++; continue; }
      if (c === 'ñ') { add('ny'); i++; continue; }
      if (c === 'x') { if (i === 0) add('s'); else { add('k'); add('s'); } i++; continue; }
      if (c === 'w') { add('w'); i++; continue; }
      if (c === 'y') {
        if (isVow(n)) add('y'); else ph.push({ p: 'i', src: i });   // 어말·자음 앞 y = 모음 i (rey 레이)
        i++; continue;
      }
      if (c === 'n' && (n === 'c' && 'eéiíyh'.indexOf(n2) < 0 || n === 'q' || n === 'k' || n === 'g' || n === 'j')) {
        add('NG'); i++; continue;                         // blanco 블랑코, tengo 텡고
      }
      if (isVow(c)) {
        var v = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u' }[c] || c;
        ph.push({ p: v, src: i }); i++; continue;
      }
      if (/[a-z]/.test(c)) { add(c === 'k' ? 'k' : c); }
      i++;
    }
    return ph;
  }

  // 강세: 악센트 표시 > 모음·n·s로 끝나면 끝에서 둘째 음절 > 그 밖에는 마지막 음절
  function stressIndex(word) {
    var w = word.toLowerCase(), groups = [], cur = null;
    for (var i = 0; i < w.length; i++) {
      var ch = w[i];
      if (ch === 'u' && i > 0 && (w[i - 1] === 'q' || w[i - 1] === 'g') && 'eéií'.indexOf(w[i + 1] || '') >= 0) { cur = null; continue; }
      if (isVow(ch) || (ch === 'y' && i === w.length - 1 && i > 0)) {
        var strong = STRONG.indexOf(ch) >= 0 || ACC.indexOf(ch) >= 0;
        if (cur && !(strong && cur.strong)) {           // 이중모음은 한 음절
          cur.idx.push(i); if (strong) { cur.strong = true; cur.main = i; }
        } else { cur = { idx: [i], strong: strong, main: i }; groups.push(cur); }
        if (ACC.indexOf(ch) >= 0) cur.acc = i;
      } else cur = null;
    }
    if (!groups.length) return -1;
    for (var g = 0; g < groups.length; g++) if (groups[g].acc !== undefined) return groups[g].acc;
    var target = /[aeiouns]$/.test(w) && groups.length > 1 ? groups[groups.length - 2] : groups[groups.length - 1];
    return target.main;
  }

  function word(w) {
    var ph = toPhones(w), si = stressIndex(w);
    ph.forEach(function (x) { if (x.src === si) x.stress = true; });
    // k: t·s 앞이나 어말이면 ㄱ받침 (Victoria 빅토리아, Tehuantepec 테우안테펙), l·r·n 앞은 '크' (Tacna 타크나)
    ph.forEach(function (x, k) { var nx = ph[k + 1]; if (x.p === 'k' && (!nx || nx.p === 't' || nx.p === 's')) x.coda = true; });
    var syl = C.phonesToHangul(ph, { kCoda: true, kCodaMarked: true, pCoda: true });
    return { syllables: syl, info: '' };
  }

  var impl = {
    name: '스페인어', word: word,
    convert: function (text) { return C.latinConvert(text, word); },
    refConvert: function (src) { return C.joinWords(src, word); }
  };
  C.register('es', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
