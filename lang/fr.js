/*
 * 프랑스어 → 한글 (국립국어원 「외래어 표기법」 프랑스어 표기 세칙 기반)
 * 철자 → 음소: 묵음 어말 자음, 비모음(an/on/in), 모음 조합(eau, ou, oi, eu…)을 규칙으로 처리.
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');
  var VOW = 'aeiouyàâäéèêëîïôöùûüœæ';
  function isVow(ch) { return !!ch && VOW.indexOf(ch) >= 0; }
  // 철자 규칙으로는 안 되는 자주 쓰는 단어 (음소를 직접 적음)
  var EXC = {
    est: 'e', et: 'e', les: 'l e', des: 'd e', mes: 'm e', ces: 's e', ses: 's e', tes: 't e',
    vous: 'v u', nous: 'n u', sont: 's o NG', ont: 'o NG', aux: 'o', eux: 'eu', monsieur: 'm ə s y eu',
    femme: 'f a m', oui: 'w i', fils: 'f i s', plus: 'p l ue', tous: 't u', tout: 't u', toute: 't u t',
    ville: 'v i l', mille: 'm i l', tranquille: 't r a NG k i l', mer: 'm e r', fer: 'f e r', hiver: 'i v e r',
    cher: 'sh e r', chère: 'sh e r', hier: 'i y e r', avec: 'a v e k', club: 'k l eu b', parle: 'p a r l',
    second: 's ə g o NG', seconde: 's ə g o NG d', pays: 'p e i', sept: 's e t', huit: 'ue i t', dix: 'd i s', six: 's i s',
    il: 'i l', ils: 'i l', elle: 'e l', elles: 'e l', je: 'zh u', le: 'l ə', de: 'd ə', ne: 'n ə', que: 'k ə', me: 'm ə', se: 's ə', te: 't ə', ce: 's ə'
  };
  var KEEP_FINAL_ER = { mer: 1, fer: 1, hiver: 1, cher: 1, amer: 1, enfer: 1, super: 1 };

  function prep(w) {
    // 어말 묵음 처리 → 발음되는 철자만 남긴다
    w = w.replace(/^(l|d|j|n|m|s|t|c|qu)['’]/, '$1');   // l'école → lécole
    if (w.length > 2 && /(er|ez)$/.test(w) && !KEEP_FINAL_ER[w]) w = w.slice(0, -2) + 'é';   // parler 파를레, Xavier 그자비에
    if (w.length > 2 && /et$/.test(w)) w = w.slice(0, -2) + 'è';
    w = w.replace(/(aient|ais|ait)$/, 'è');
    while (w.length > 2 && /[sx]$/.test(w)) w = w.slice(0, -1);                        // 어말 s, x 묵음
    if (w.length > 2 && /[tdpgz]$/.test(w) && !/st$/.test(w)) w = w.slice(0, -1);      // grand 그랑, Mont 몽
    if (w.length > 2 && /[^aeiouyé]e$/.test(w)) w = w.slice(0, -1) + '#';             // 어말 e 묵음 (#: 앞 자음은 발음)
    else if (w.length > 2 && /[aeiouyé]e$/.test(w)) w = w.slice(0, -1);                  // -ée, -ie, -ue
    return w;
  }

  function toPhones(word) {
    var lw = word.toLowerCase();
    if (EXC[lw]) return EXC[lw].split(' ').map(function (p) { return { p: p }; });
    var w = prep(lw), ph = [], i = 0;
    var add = function (p) { ph.push({ p: p }); };
    var nasalNext = function (k) { // 비모음 여부: n/m 다음이 모음·n·m 이 아니면 비모음
      var c = w[k + 1] || '';
      return (w[k] === 'n' || w[k] === 'm') && !isVow(c) && c !== 'n' && c !== 'm' && c !== '#';
    };
    while (i < w.length) {
      var c = w[i], n = w[i + 1] || '', n2 = w[i + 2] || '', s3 = w.substr(i, 3), s2 = w.substr(i, 2);
      if (c === '#') { i++; continue; }
      // ── 모음 ──
      if (s3 === 'eau') { add('o'); i += 3; continue; }
      if (s3 === 'ain' || s3 === 'ein') { if (nasalNext(i + 2)) { add('ae'); add('NG'); i += 3; continue; } }
      if (s3 === 'oin' && nasalNext(i + 2)) { add('u'); add('ae'); add('NG'); i += 3; continue; }   // loin 루앵
      if (s3 === 'ien' && nasalNext(i + 2)) { add('i'); add('ae'); add('NG'); i += 3; continue; }   // bien 비앵
      if (s2 === 'au') { add('o'); i += 2; continue; }
      if (s2 === 'ou' || s2 === 'où' || s2 === 'oû') { add('u'); i += 2; continue; }
      if (s2 === 'oi' || s2 === 'oî') { add('u'); add('a'); i += 2; continue; }        // roi 루아
      if (s2 === 'ai' || s2 === 'ei' || s2 === 'aî') { add('e'); i += 2; continue; }
      if (s2 === 'ey' && !isVow(n2)) { add('e'); i += 2; continue; }
      if (s2 === 'eu' || s2 === 'œu' || s2 === 'eû') { add('eu'); i += 2; continue; }
      if (c === 'œ') { add('eu'); i++; continue; }
      if (s2 === 'ui') { add('ue'); add('i'); i += 2; continue; }                        // puis 퓌
      if ((c === 'a' || c === 'e') && nasalNext(i + 1)) { add('a'); add('NG'); i += 2; continue; }   // an, en 앙
      if (c === 'o' && nasalNext(i + 1)) { add('o'); add('NG'); i += 2; continue; }      // on 옹
      if ((c === 'i' || c === 'y' || c === 'u') && nasalNext(i + 1)) { add('ae'); add('NG'); i += 2; continue; } // in, un 앵
      if ((s3 === 'ill') && ph.length && { a: 1, e: 1, o: 1, u: 1, eu: 1, ue: 1 }[ph[ph.length - 1].p] && !/^qu/.test(w.slice(i - 2))) { add('y'); i += 3; if (w[i] === '#') i++; continue; } // Marseille 마르세유
      if (s3 === 'ill' && !/^(vill|mill|tranquill)/.test(w.slice(i - 1))) { add('i'); add('y'); i += 3; if (w[i] === '#') i++; continue; } // fille 피유
      if ('aàâä'.indexOf(c) >= 0) { add('a'); i++; continue; }
      if ('éèêë'.indexOf(c) >= 0) { add('e'); i++; continue; }
      if (c === 'e') {
        // e: 뒤에 자음이 둘이거나 발음되는 어말 자음이 오면 '에', 아니면 약모음 '으'
        var rest = w.slice(i + 1).replace('#', '');
        var cons = /^[^aeiouyàâäéèêëîïôöùûü]*/.exec(rest)[0].replace(/ch|ph|th|gn|qu/g, 'X');
        if (isVow(n) && i > 0) { i++; continue; }            // Jean 장, Georges 조르주 (e 묵음)
        if (i === 0 || isVow(w[i - 1]) || cons.length >= 2 || (cons.length === 1 && rest.length === 1) || cons === 'x') add('e'); else add('ə');
        i++; continue;
      }
      if ('iîïy'.indexOf(c) >= 0) { add(c === 'y' && isVow(n) && (i === 0 || isVow(w[i - 1])) ? 'y' : 'i'); i++; continue; }
      if ('oôö'.indexOf(c) >= 0) { add('o'); i++; continue; }
      if ('uûü'.indexOf(c) >= 0) { add('ue'); i++; continue; }
      // ── 자음 ──
      if (s2 === 'ch') { add('sh'); i += 2; continue; }
      if (s2 === 'ck') { add('k'); i += 2; continue; }
      if (s2 === 'ph') { add('f'); i += 2; continue; }
      if (s2 === 'th') { add('t'); i += 2; continue; }
      if (s2 === 'gn') { add('ny'); i += 2; continue; }
      if (s2 === 'qu') { add('k'); i += 2; continue; }
      if (s2 === 'gu' && 'eéèêiîy'.indexOf(n2) >= 0) { add('g'); i += 2; continue; }
      if (s3 === 'tio' && i > 0) { add('s'); i++; continue; }                          // nation 나시옹
      if (c === 'c') { add('eéèêiîy#'.indexOf(n) >= 0 && n ? 's' : 'k'); i++; if (n === 'c') i++; continue; }
      if (c === 'ç') { add('s'); i++; continue; }
      if (c === 'g' && ph.length && ph[ph.length - 1].p === 'NG' && !isVow(n) && n !== '#') { i++; continue; } // Longchamp 롱샹
      if (c === 'g') { add('eéèêiîy#'.indexOf(n) >= 0 && n ? 'zh' : 'g'); i++; if (n === 'g') i++; continue; }
      if (c === 'j') { add('zh'); i++; continue; }
      if (c === 'h') { i++; continue; }
      if (c === 's') {
        if (n === 's') { add('s'); i += 2; continue; }
        add(i > 0 && isVow(w[i - 1]) && (isVow(n) || n === '#') ? 'z' : 's'); i++; continue;        // maison 메종
      }
      if (c === 'x') { if (i === 0) { add('g'); add('z'); } else { add('k'); add('s'); } i++; continue; } // Xavier 그자비에
      if (c === 'w') { add('v'); i++; continue; }
      if (c === n && 'bdfklmnprt'.indexOf(c) >= 0) { i++; continue; }                 // 겹자음 → 하나
      if (/[bdfklmnprtvz]/.test(c)) { add(c); i++; continue; }
      i++;
    }
    return ph;
  }

  function word(w) {
    var ph = toPhones(w);
    // 마지막 모음에 강세 (프랑스어는 단어 끝 음절이 강함) — 한 음절 이상일 때만 의미 있음
    for (var k = ph.length - 1; k >= 0; k--) if ({ a: 1, e: 1, i: 1, o: 1, u: 1, ue: 1, eu: 1, ae: 1 }[ph[k].p]) { ph[k].stress = true; break; }
    return { syllables: C.phonesToHangul(ph, { yFinal: 'ㅠ', zhFinal: 'ㅜ', shFinal: 'ㅠ', nyFinal: 'ㅠ', kCoda: false, pCoda: true, kFinalCoda: false }), info: '' };
  }

  var impl = {
    name: '프랑스어', word: word,
    convert: function (text) { return C.latinConvert(text, word); },
    refConvert: function (src) { return C.joinWords(src, word); }
  };
  C.register('fr', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
