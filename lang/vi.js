/*
 * 베트남어 → 한글 (국립국어원 「외래어 표기법」 베트남어 표기 세칙 기반)
 * 베트남어는 한 음절씩 띄어 쓰므로 음절 단위로 (초성 + 모음 + 끝소리) 를 나눠 바꾼다. 성조는 표기하지 않는다.
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');
  // 성조 기호(grave, acute, hook, tilde, dot below)만 떼고 모음 기호(ă â ê ô ơ ư)는 남긴다
  function stripTone(s) {
    return s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').replace(/[ÐƉ]/g, 'Đ');
  }
  var INIT = [['ngh', 'NG'], ['ng', 'NG'], ['nh', 'NY'], ['gh', 'ㄱ'], ['gi', 'GI'], ['kh', 'ㅋ'], ['ph', 'ㅍ'], ['th', 'ㅌ'],
    ['tr', 'ㅉ'], ['ch', 'ㅉ'], ['qu', 'QU'], ['b', 'ㅂ'], ['c', 'ㄲ'], ['k', 'ㄲ'], ['q', 'ㄲ'], ['d', 'ㅈ'], ['đ', 'ㄷ'],
    ['g', 'ㄱ'], ['h', 'ㅎ'], ['l', 'ㄹ'], ['m', 'ㅁ'], ['n', 'ㄴ'], ['p', 'ㅃ'], ['r', 'ㄹ'], ['s', 'ㅅ'], ['t', 'ㄸ'],
    ['v', 'ㅂ'], ['x', 'ㅆ'], ['f', 'ㅍ'], ['j', 'ㅈ'], ['w', 'ㅇ'], ['z', 'ㅈ']];
  var FIN = [['ng', 'ㅇ'], ['nh', 'ㄴ'], ['ch', 'ㄱ'], ['c', 'ㄱ'], ['m', 'ㅁ'], ['n', 'ㄴ'], ['p', 'ㅂ'], ['t', 'ㅅ']];
  var VV = { a: 'ㅏ', 'ă': 'ㅏ', 'â': 'ㅓ', e: 'ㅐ', 'ê': 'ㅔ', i: 'ㅣ', y: 'ㅣ', o: 'ㅗ', 'ô': 'ㅗ', 'ơ': 'ㅓ', u: 'ㅜ', 'ư': 'ㅡ' };

  function syllable(raw) {
    var s = stripTone(raw).toLowerCase().replace(/[ðɖ]/g, 'đ'), init = '', ini = null, fin = '', fj = '';
    for (var k = 0; k < INIT.length; k++) if (s.indexOf(INIT[k][0]) === 0) { init = INIT[k][0]; ini = INIT[k][1]; break; }
    var rest = s.slice(init.length);
    if (ini === 'GI' && !rest) { rest = 'i'; }                  // gì 지
    for (k = 0; k < FIN.length; k++) if (rest.length > FIN[k][0].length && rest.slice(-FIN[k][0].length) === FIN[k][0]) { fin = FIN[k][0]; fj = FIN[k][1]; break; }
    var nuc = rest.slice(0, rest.length - fin.length);
    if (!nuc) return null;
    // 모음 묶음 → 한글 모음 목록
    var vs = [], j = 0;
    while (j < nuc.length) {
      var two = nuc.substr(j, 2), three = nuc.substr(j, 3);
      if (three === 'uyê' || three === 'uya') { vs.push('ㅜ', 'Y' + (three[2] === 'ê' ? 'ㅔ' : 'ㅓ')); j += 3; continue; } // Nguyễn 응우옌
      if ((two === 'iê' || two === 'yê') && j === 0 && (!init || ini === 'QU')) { vs.push('Yㅔ'); j += 2; continue; }                           // yên 옌
      if (two === 'ia' || two === 'ya') { vs.push('ㅣ', 'ㅓ'); j += 2; continue; }               // mía 미어
      if (two === 'ua' && ini !== 'QU') { vs.push('ㅜ', 'ㅓ'); j += 2; continue; }                // mùa 무어
      if (two === 'ưa') { vs.push('ㅡ', 'ㅓ'); j += 2; continue; }
      if (VV[nuc[j]]) vs.push(VV[nuc[j]]);
      j++;
    }
    if (!vs.length) return null;
    var out = [];
    var push = function (cho, jung) { out.push({ cho: cho, jung: jung, jong: '' }); };
    var first = vs[0], firstGlide = null;
    if (first.charAt(0) === 'Y') { first = first.slice(1); firstGlide = 'y'; }
    var start = 1;
    if (ini === 'NG') { push('ㅇ', 'ㅡ'); out[0].jong = 'ㅇ'; push('ㅇ', C.glide(first, firstGlide, 'ㅇ')); }   // Ngô 응오
    else if (ini === 'NY') push('ㄴ', C.glide(first, 'y', 'ㄴ'));                                              // Nhất 녓
    else if (ini === 'GI') { if (first === 'ㅣ' && vs.length > 1) { first = vs[1].replace('Y', ''); start = 2; } push('ㅈ', first); } // Gia 자
    else if (ini === 'QU') {                                                                                  // Quang 꽝, Quốc 꾸옥
      if (first === 'ㅏ') push('ㄲ', C.glide(first, 'w', 'ㄲ'));
      else { push('ㄲ', 'ㅜ'); push('ㅇ', first); }
    } else push(ini || 'ㅇ', C.glide(first, firstGlide, ini || 'ㅇ'));
    for (var v = start; v < vs.length; v++) {
      var x = vs[v], g = null;
      if (x.charAt(0) === 'Y') { x = x.slice(1); g = 'y'; }
      push('ㅇ', C.glide(x, g, 'ㅇ'));
    }
    if (fj) {
      // anh → 아인 (Thanh 타인)
      if (fin === 'nh' && out[out.length - 1].jung === 'ㅏ' && vs.length === 1) { push('ㅇ', 'ㅣ'); }
      out[out.length - 1].jong = fj;
    }
    out.lInit = init === 'l';
    return out;
  }

  function render(sylls) { return sylls.map(function (s) { return { text: C.compose(s.cho, s.jung, s.jong), stress: false }; }); }

  function word(w) {
    var r = syllable(w);
    if (!r) return { syllables: [{ text: w, stress: false }], guess: true };
    return { syllables: render(r), info: '' };
  }

  // 용례 비교용: 지명·인명은 음절을 붙여 쓰며, 모음 뒤 l 은 ㄹㄹ (Phủ Lý 풀리)
  function refConvert(src) {
    var all = [];
    src.split(/[\s-]+/).filter(Boolean).forEach(function (w) {
      var r = syllable(w); if (!r) return;
      if (all.length && r.lInit && !all[all.length - 1].jong) all[all.length - 1].jong = 'ㄹ';   // Phủ Lý 풀리
      all = all.concat(r);
    });
    return render(all).map(function (s) { return s.text; }).join('');
  }

  var impl = {
    name: '베트남어', word: word, refConvert: refConvert,
    convert: function (text) { return C.latinConvert(text, word); }
  };
  C.register('vi', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
