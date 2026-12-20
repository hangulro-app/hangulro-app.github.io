/*
 * 일본어 → 한글
 *  1) 한자·가나 문장 → 읽기(가나): 오픈소스 형태소 분석기 kuromoji (Apache-2.0, IPADIC 사전)
 *  2) 가나 → 한글: 국립국어원 「외래어 표기법」 일본어 가나와 한글 대조표
 *     - 표준 표기: 어두의 カ·タ·チ 행은 ㄱ·ㄷ·ㅈ, 장음은 적지 않음, つ → 쓰 (東京 도쿄)
 *     - 자연 발음: 어두도 거센소리, 장음은 모음을 한 번 더, つ → 츠 (東京 토오쿄오)
 */
(function (root) {
  'use strict';
  var C = root.HangulroCore || require('./core.js');

  // 가나 한 글자 → [자음, 모음]   (자음 기호: '' k g s sh z j t ch ts d n h f b p m y r w v)
  var K = {};
  function row(cons, kana, vowels) { for (var i = 0; i < kana.length; i++) if (kana[i] !== '_') K[kana[i]] = [cons[i] !== undefined && typeof cons !== 'string' ? cons[i] : cons, vowels[i]]; }
  var AIUEO = ['a', 'i', 'u', 'e', 'o'];
  row('', 'あいうえお', AIUEO); row('k', 'かきくけこ', AIUEO); row('g', 'がぎぐげご', AIUEO);
  row(['s', 'sh', 's', 's', 's'], 'さしすせそ', ['a', 'i', 'ɯ', 'e', 'o']); row(['z', 'j', 'z', 'z', 'z'], 'ざじずぜぞ', ['a', 'i', 'ɯ', 'e', 'o']);
  row(['t', 'ch', 'ts', 't', 't'], 'たちつてと', ['a', 'i', 'ɯ', 'e', 'o']); row(['d', 'j', 'z', 'd', 'd'], 'だぢづでど', ['a', 'i', 'ɯ', 'e', 'o']);
  row('n', 'なにぬねの', AIUEO); row(['h', 'h', 'f', 'h', 'h'], 'はひふへほ', AIUEO); row('b', 'ばびぶべぼ', AIUEO); row('p', 'ぱぴぷぺぽ', AIUEO);
  row('m', 'まみむめも', AIUEO); row('y', 'や_ゆ_よ', AIUEO); row('r', 'らりるれろ', AIUEO);
  K['わ'] = ['w', 'a']; K['ゐ'] = ['', 'i']; K['ゑ'] = ['', 'e']; K['を'] = ['', 'o']; K['ゔ'] = ['v', 'u'];
  var SMALL_Y = { 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' }, SMALL_V = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o' };
  var VJ = { a: 'ㅏ', i: 'ㅣ', u: 'ㅜ', e: 'ㅔ', o: 'ㅗ', 'ɯ': 'ㅡ' };

  function toHira(s) {
    return s.replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }

  // 가나 → 모라 목록 [{c, v, g(반모음), kind}]
  function moras(kana) {
    var h = toHira(kana), out = [];
    for (var i = 0; i < h.length; i++) {
      var ch = h[i], nx = h[i + 1];
      if (ch === 'ん') { out.push({ kind: 'N' }); continue; }
      if (ch === 'っ') { out.push({ kind: 'Q' }); continue; }
      if (ch === 'ー') { out.push({ kind: 'L' }); continue; }
      var m = K[ch];
      if (!m) { if (SMALL_V[ch]) out.push({ c: '', v: SMALL_V[ch] }); continue; }
      var mo = { c: m[0], v: m[1] };
      if (nx && SMALL_Y[nx] && m[1] === 'i') {                 // きゃ 캬, しゅ 슈, ちょ 초
        mo.v = SMALL_Y[nx]; mo.g = mo.c === 'sh' || mo.c === 'ch' || mo.c === 'j' ? null : 'y';
        if (mo.c === 'sh') mo.g = 'y';
        i++;
      } else if (nx && SMALL_V[nx]) {                           // ファ 파, ティ 티, ウィ 위, シェ 셰
        mo.v = SMALL_V[nx];
        if (mo.c === '' && m[1] === 'u') mo.g = 'w';
        if (mo.c === 'sh' && mo.v === 'e') mo.g = 'y';
        if (mo.c === 'f') mo.c = 'p';
        if (mo.c === 'ts') mo.c = 'ch';
        i++;
      }
      out.push(mo);
    }
    return out;
  }

  // 모라 → 한글.  initial = 단어 첫머리인가 (표준 표기의 어두 예사소리 규칙)
  var LONG_OO = true, LONG_II = false, NEXTV = false;
  function morasToHangul(ms, mode) {
    var natural = mode === 'natural', out = [];
    var last = function () { return out[out.length - 1]; };
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i], first = out.length === 0;
      if (m.kind === 'N') { if (last() && !last().jong) last().jong = 'ㄴ'; else out.push({ cho: 'ㅇ', jung: 'ㅡ', jong: 'ㄴ' }); continue; }
      if (m.kind === 'Q') { if (last() && !last().jong) last().jong = 'ㅅ'; continue; }
      if (m.kind === 'L') {                                    // 장음 기호
        if (natural && last()) { var pj = plain(last().jung); out.push({ cho: 'ㅇ', jung: pj === 'ㅡ' ? 'ㅜ' : pj, jong: '' }); } // ツー 츠우
        continue;
      }
      // 표준 표기: 장모음(おう, うう, おお, いい)은 적지 않는다
      var prev = ms[i - 1];
      if (!natural && prev && !prev.kind && m.c === '' && !m.g &&
          !(NEXTV && ms[i + 1] && !ms[i + 1].kind && ms[i + 1].c === '') &&
          ((m.v === 'u' && (prev.v === 'o' || prev.v === 'u')) || (LONG_OO && m.v === 'o' && prev.v === 'o') || (LONG_II && m.v === 'i' && prev.v === 'i' && prev.c !== ''))) continue;
      var cho;
      switch (m.c) {
        case '': case 'y': case 'w': cho = 'ㅇ'; break;
        case 'k': cho = first && !natural ? 'ㄱ' : 'ㅋ'; break;
        case 't': cho = first && !natural ? 'ㄷ' : 'ㅌ'; break;
        case 'ch': cho = first && !natural ? 'ㅈ' : 'ㅊ'; break;
        case 'ts': cho = natural ? 'ㅊ' : 'ㅆ'; break;
        case 'g': cho = 'ㄱ'; break; case 's': case 'sh': cho = 'ㅅ'; break; case 'z': case 'j': cho = 'ㅈ'; break;
        case 'd': cho = 'ㄷ'; break; case 'n': cho = 'ㄴ'; break; case 'h': case 'f': cho = 'ㅎ'; break;
        case 'b': case 'v': cho = 'ㅂ'; break; case 'p': cho = 'ㅍ'; break; case 'm': cho = 'ㅁ'; break; case 'r': cho = 'ㄹ'; break;
        default: cho = 'ㅇ';
      }
      var v = VJ[m.v];
      if (m.c === 'y') v = C.Y_FORM[v];
      else if (m.c === 'w') v = C.W_FORM[v] || v;
      if (m.g) v = C.glide(v, m.g, cho);
      if (m.c === 'sh' && m.v === 'i') v = 'ㅣ';
      out.push({ cho: cho, jung: v, jong: '' });
    }
    return out.map(function (s) { return { text: C.compose(s.cho, s.jung, s.jong), stress: false }; });
  }
  function plain(v) { return { 'ㅑ': 'ㅏ', 'ㅠ': 'ㅜ', 'ㅛ': 'ㅗ', 'ㅘ': 'ㅏ', 'ㅝ': 'ㅓ', 'ㅖ': 'ㅔ', 'ㅟ': 'ㅣ' }[v] || v; }

  function kanaWord(kana, mode) { return morasToHangul(moras(kana), mode); }

  // ── 형태소 분석기 (브라우저에서만, 일본어를 고를 때 불러온다) ──
  var tokenizer = null, loading = null;
  function load(base) {
    if (tokenizer) return Promise.resolve();
    if (loading) return loading;
    base = base || 'vendor/';
    var addScript = function (src) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src + ' 를 불러오지 못했습니다')); };
        document.head.appendChild(s);
      });
    };
    loading = addScript(base + 'kuromoji-dict.js').then(function () { return addScript(base + 'kuromoji.js'); }).then(function () {
      return new Promise(function (res, rej) {
        root.kuromoji.builder({ dicPath: base + 'dict/' }).build(function (err, t) { if (err) rej(err); else { tokenizer = t; res(); } });
      });
    });
    return loading;
  }

  var ATTACH = { '助詞': 1, '助動詞': 1 };
  var KANA_ONLY = /^[\u3041-\u309f\u30a0-\u30ffー]+$/;
  function convert(text, mode) {
    if (!tokenizer) {
      // 사전이 아직 없으면 가나만 바꾼다
      return text.split(/(\s+)/).filter(function (t) { return t && !/^\s+$/.test(t); }).map(function (t) {
        return KANA_ONLY.test(t) ? { orig: t, syllables: kanaWord(t, mode), info: '' } : { orig: t, punct: true };
      });
    }
    var toks = tokenizer.tokenize(text), groups = [];
    toks.forEach(function (t) {
      var pos = t.pos, surf = t.surface_form;
      var pron = t.pronunciation && t.pronunciation !== '*' ? t.pronunciation : (KANA_ONLY.test(surf) ? surf : null);
      if (pos === '記号' || (!pron && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(surf))) { groups.push({ orig: surf, punct: true }); return; }
      if (!pron) pron = t.reading && t.reading !== '*' ? t.reading : surf;
      var g = groups[groups.length - 1];
      var attach = (ATTACH[pos] || t.pos_detail_1 === '接尾' || t.pos_detail_1 === '非自立') && g && !g.punct;
      if (attach) { g.orig += surf; g.kana += pron; }
      else groups.push({ orig: surf, kana: pron });
    });
    return groups.map(function (g) {
      if (g.punct) return g;
      return { orig: g.orig, syllables: kanaWord(g.kana, mode), info: '읽기: ' + toHira(g.kana) };
    });
  }

  var impl = {
    name: '일본어', convert: convert, load: load, kanaWord: kanaWord,
    isLoaded: function () { return !!tokenizer; },
    refConvert: function (kana) {
      return kana.split(/\s+/).filter(Boolean).map(function (w) { return kanaWord(w, 'standard').map(function (s) { return s.text; }).join(''); }).join('');
    }
  };
  C.register('ja', impl);
  if (typeof module !== 'undefined' && module.exports) module.exports = impl;
})(typeof window !== 'undefined' ? window : globalThis);
