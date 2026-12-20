/*
 * 독일어 → 한글 (국립국어원 「외래어 표기법」 독일어 표기 세칙 기반)
 * sch·ch·ei·eu·z·w·v, 어말 무성화(b d g → p t k), -er → 어 등을 규칙으로 처리.
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');
  var VOW = 'aeiouyäöü';
  function isVow(ch) { return !!ch && VOW.indexOf(ch) >= 0; }

  function toPhones(word) {
    var w = word.toLowerCase().replace(/ß/g, 'ss'), ph = [], i = 0;
    var add = function (p, src) { ph.push({ p: p, src: src }); };
    var lastP = function () { return ph.length ? ph[ph.length - 1].p : null; };
    var vowelGroups = 0;
    while (i < w.length) {
      var c = w[i], n = w[i + 1] || '', n2 = w[i + 2] || '', s2 = w.substr(i, 2), s3 = w.substr(i, 3), s4 = w.substr(i, 4);
      var atEnd = function (k) { return k >= w.length || !isVow(w[k]) && (k + 1 >= w.length); };
      // ── 모음 ──
      if (isVow(c)) {
        vowelGroups++;
        if (w.slice(i) === 'ase' && i > 1) { add('a'); add('a'); add('z'); add('e'); i += 3; continue; } // Lipase 리파아제 (효소명 관례)
        if (w.slice(i) === 'ium' && i > 0) { add('y'); add('u'); add('m'); i += 3; continue; }   // Natrium 나트륨
        if (s2 === 'ei' || s2 === 'ai' || s2 === 'ey' || s2 === 'ay') { add('a'); add('i'); i += 2; continue; }
        if (s2 === 'eu' || s2 === 'äu') { add('o'); add('i'); i += 2; continue; }
        if (s2 === 'au') { add('a'); add('u'); i += 2; continue; }
        if (s2 === 'ie') { add('i'); i += 2; continue; }
        if (s2 === 'aa' || s2 === 'ee' || s2 === 'oo') { add(c); i += 2; continue; }
        if (s2 === 'oe') { add('eu'); i += 2; continue; }
        if (s2 === 'ue' && i > 0 && !isVow(w[i - 1])) { add('ue'); i += 2; continue; }
        // -er / -ern / -ers (첫 음절이 아닌 약한 er) → 어 (Fischer 피셔)
        if (c === 'e' && n === 'r' && vowelGroups > 1 && (i + 2 === w.length || w.slice(i + 2) === 's' ||
            (!isVow(n2) && n2 !== 'r' && isVow(w[i + 3])))) {   // Liedertafel 리더타펠, Matterhorn 마터호른
          add('ɐ'); i += 2; continue;
        }
        add({ 'ä': 'e', 'ö': 'eu', 'ü': 'ue', 'y': 'i' }[c] || c); i++;
        if (w[i] === 'h') i++;                                // 모음 뒤 h 묵음 (Kuh 쿠, sehen 제엔)
        if (w[i] === 'r' && i + 1 === w.length && i > 1 && (vowelGroups === 1 || w.substr(i - 2, 2) === 'ie')) { add('ɐ'); i++; }   // 한 음절 단어·ie 뒤 어말 r → 어 (Bier 비어, der 데어)
        continue;
      }
      // ── 자음 ──
      if (s4 === 'tsch') { add('ch'); i += 4; continue; }
      if (s3 === 'sch') { add('sh'); i += 3; continue; }
      if ((s2 === 'sp' || s2 === 'st') && (i === 0 || /^s[tp]r/.test(w.slice(i)) ||
          (!isVow(w[i - 1]) && (isVow(n2)) && w.length - i >= 4 && !/^st(e|en|er|es|em)$/.test(w.slice(i))))) {
        add('sh'); i++; continue;                              // Stein 슈타인, Ingolstadt 잉골슈타트, Poccistraße
      }
      if (s2 === 'dt') { add('t'); i += 2; continue; }        // Stadt 슈타트
      if (s3 === 'chs' && /^(nä|hö)$/i.test(w.slice(i - 2, i))) { add('ç'); i += 2; continue; }  // nächste 네히스테, höchst
      if (s4 === 'tion') { add('ts'); i++; continue; }          // Station 슈타치온
      if (s3 === 'chs') { add('k'); add('s'); i += 3; continue; }
      if (s2 === 'ch') {
        if (i === 0) add('k');                                   // Christ 크리스트
        else { var pv = lastP(); add(pv === 'a' || pv === 'o' || pv === 'u' ? 'x' : 'ç'); }
        i += 2; continue;
      }
      if (s2 === 'ck') { add('k'); i += 2; continue; }
      if (s2 === 'ph') { add('f'); i += 2; continue; }
      if (s2 === 'th') { add('t'); i += 2; continue; }
      if (s2 === 'tz') { add('ts'); i += 2; continue; }
      if (s2 === 'pf' && i === 0) { add('f'); i += 2; continue; }               // Pflug 플루크
      if (s2 === 'rh') { add('r'); i += 2; continue; }
      if (s2 === 'pf' && !isVow(n2)) { add('p'); i += 2; continue; }           // Kopf 코프, Kopfschmerzen
      if (s2 === 'pf') { add('p'); add('f'); i += 2; continue; }
      if (s2 === 'qu') { add('k'); add('v'); i += 2; continue; }
      if (s2 === 'ng') { add('NG'); if (isVow(n2)) add('g'); i += 2; continue; }   // Göttingen 괴팅겐
      if (s2 === 'nk') { add('NG'); add('k'); i += 2; continue; }
      if (s2 === 'ig' && i > 0 && !isVow(n2)) { add('i'); add('ç'); i += 2; continue; }  // König 쾨니히
      if (c === 'z') { add('ts'); i++; continue; }
      if (c === 'v') { add('f'); i++; continue; }
      if (c === 'w') { add('v'); i++; continue; }
      if (c === 'j') { add('y'); i++; continue; }
      if (c === 'h') { if (isVow(n)) add('h'); i++; continue; }
      if (c === 'x') { add('k'); add('s'); i++; continue; }
      if (c === 's') {
        if (n === 's') { add('s'); i += 2; continue; }
        add(isVow(n) && (i === 0 || isVow(w[i - 1]) || 'lnr'.indexOf(w[i - 1]) >= 0) ? 'z' : 's'); i++; continue;  // Sonne 조네
      }
      if (c === n) { i++; continue; }                            // 겹자음 → 하나 (Tannen 타넨)
      if ('bdg'.indexOf(c) >= 0 && !isVow(n) && !(n && 'lr'.indexOf(n) >= 0)) {  // 어말·자음 앞 무성화 (Berg 베르크)
        add({ b: 'p', d: 't', g: 'k' }[c]); i++; continue;
      }
      if (/[bcdfgklmnprt]/.test(c)) { add(c === 'c' ? 'k' : c); i++; continue; }
      i++;
    }
    return ph;
  }

  function word(w) {
    var ph = toPhones(w);
    // 독일어 강세는 대개 첫 음절
    for (var k = 0; k < ph.length; k++) if ({ a: 1, e: 1, i: 1, o: 1, u: 1, ue: 1, eu: 1 }[ph[k].p]) { ph[k].stress = true; break; }
    ph.forEach(function (x, k) { if (x.p === 'k' && ph[k + 1] && ph[k + 1].p === 's' && k > 0 && { a: 1, e: 1, i: 1, o: 1, u: 1 }[ph[k - 1].p]) x.coda = true; }); // Sachsen 작센
    return { syllables: C.phonesToHangul(ph, { yFinal: 'ㅣ', shFinal: 'ㅠ', kCoda: true, kCodaMarked: true }), info: '' };
  }

  var impl = {
    name: '독일어', word: word,
    convert: function (text) { return C.latinConvert(text, word); },
    refConvert: function (src) { return C.joinWords(src, word); }
  };
  C.register('de', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
