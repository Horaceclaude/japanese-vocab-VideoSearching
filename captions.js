/* Kikitori video captions.
 *
 * Open a YouTube link, a video link or a file from the device. Japanese captions come from a speech
 * model that runs in this browser (Whisper or Kotoba-Whisper through Transformers.js, in a worker),
 * from the video's own captions, or from a subtitle file or a pasted transcript. Every line can be
 * translated into several languages, and all of them show together under the Japanese line, on the
 * video and in the transcript list.
 */
(function () {
  'use strict';

  const V = '20261215c';
  const SR = 16000;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const el = (tag, attrs, text) => {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  };
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem('kikitori.' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem('kikitori.' + key, JSON.stringify(value)); } catch (e) { /* private mode */ } }
  };
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const params = new URLSearchParams(location.search);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mb = (bytes) => (bytes / 1048576 < 10 ? (bytes / 1048576).toFixed(1) : Math.round(bytes / 1048576)) + ' MB';
  const nLines = (n) => n + (n === 1 ? ' line' : ' lines');
  const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

  function fmtTime(t) {
    t = Math.max(0, Math.floor(t || 0));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  }
  function fmtDur(sec) {
    sec = Math.round(sec);
    if (sec < 60) return sec + ' s';
    const m = Math.round(sec / 60);
    return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }

  /* ---------- languages ---------- */
  // c: code for Chrome's translator (BCP 47), n: own name, e: English name, s: short tag, nllb: NLLB-200 code, mm: MyMemory code
  const LANGS = [
    { c: 'en', n: 'English', e: 'English', s: 'EN', nllb: 'eng_Latn' },
    { c: 'zh-Hant', n: '繁體中文', e: 'Chinese (Traditional)', s: '繁中', nllb: 'zho_Hant', mm: 'zh-TW' },
    { c: 'zh', n: '简体中文', e: 'Chinese (Simplified)', s: '简中', nllb: 'zho_Hans', mm: 'zh-CN' },
    { c: 'ko', n: '한국어', e: 'Korean', s: '한', nllb: 'kor_Hang' },
    { c: 'es', n: 'Español', e: 'Spanish', s: 'ES', nllb: 'spa_Latn' },
    { c: 'pt', n: 'Português', e: 'Portuguese', s: 'PT', nllb: 'por_Latn', mm: 'pt-BR' },
    { c: 'fr', n: 'Français', e: 'French', s: 'FR', nllb: 'fra_Latn' },
    { c: 'de', n: 'Deutsch', e: 'German', s: 'DE', nllb: 'deu_Latn' },
    { c: 'vi', n: 'Tiếng Việt', e: 'Vietnamese', s: 'VI', nllb: 'vie_Latn' },
    { c: 'id', n: 'Bahasa Indonesia', e: 'Indonesian', s: 'ID', nllb: 'ind_Latn' },
    { c: 'th', n: 'ไทย', e: 'Thai', s: 'TH', nllb: 'tha_Thai' },
    { c: 'ru', n: 'Русский', e: 'Russian', s: 'RU', nllb: 'rus_Cyrl' },
    { c: 'yue', n: '粵語', e: 'Cantonese', s: '粵', nllb: 'yue_Hant', mm: 'zh-HK' },
    { c: 'it', n: 'Italiano', e: 'Italian', nllb: 'ita_Latn' },
    { c: 'ar', n: 'العربية', e: 'Arabic', nllb: 'arb_Arab', rtl: true },
    { c: 'hi', n: 'हिन्दी', e: 'Hindi', nllb: 'hin_Deva' },
    { c: 'bn', n: 'বাংলা', e: 'Bengali', nllb: 'ben_Beng' },
    { c: 'tr', n: 'Türkçe', e: 'Turkish', nllb: 'tur_Latn' },
    { c: 'pl', n: 'Polski', e: 'Polish', nllb: 'pol_Latn' },
    { c: 'uk', n: 'Українська', e: 'Ukrainian', nllb: 'ukr_Cyrl' },
    { c: 'nl', n: 'Nederlands', e: 'Dutch', nllb: 'nld_Latn' },
    { c: 'ms', n: 'Bahasa Melayu', e: 'Malay', nllb: 'zsm_Latn' },
    { c: 'fil', n: 'Filipino', e: 'Filipino', nllb: 'tgl_Latn', mm: 'tl' },
    { c: 'my', n: 'မြန်မာ', e: 'Burmese', nllb: 'mya_Mymr' },
    { c: 'km', n: 'ខ្មែរ', e: 'Khmer', nllb: 'khm_Khmr' },
    { c: 'lo', n: 'ລາວ', e: 'Lao', nllb: 'lao_Laoo' },
    { c: 'ne', n: 'नेपाली', e: 'Nepali', nllb: 'npi_Deva' },
    { c: 'si', n: 'සිංහල', e: 'Sinhala', nllb: 'sin_Sinh' },
    { c: 'mn', n: 'Монгол', e: 'Mongolian', nllb: 'khk_Cyrl' },
    { c: 'ta', n: 'தமிழ்', e: 'Tamil', nllb: 'tam_Taml' },
    { c: 'te', n: 'తెలుగు', e: 'Telugu', nllb: 'tel_Telu' },
    { c: 'mr', n: 'मराठी', e: 'Marathi', nllb: 'mar_Deva' },
    { c: 'gu', n: 'ગુજરાતી', e: 'Gujarati', nllb: 'guj_Gujr' },
    { c: 'kn', n: 'ಕನ್ನಡ', e: 'Kannada', nllb: 'kan_Knda' },
    { c: 'ml', n: 'മലയാളം', e: 'Malayalam', nllb: 'mal_Mlym' },
    { c: 'pa', n: 'ਪੰਜਾਬੀ', e: 'Punjabi', nllb: 'pan_Guru' },
    { c: 'ur', n: 'اردو', e: 'Urdu', nllb: 'urd_Arab', rtl: true },
    { c: 'fa', n: 'فارسی', e: 'Persian', nllb: 'pes_Arab', rtl: true },
    { c: 'he', n: 'עברית', e: 'Hebrew', nllb: 'heb_Hebr', rtl: true },
    { c: 'el', n: 'Ελληνικά', e: 'Greek', nllb: 'ell_Grek' },
    { c: 'sv', n: 'Svenska', e: 'Swedish', nllb: 'swe_Latn' },
    { c: 'no', n: 'Norsk', e: 'Norwegian', nllb: 'nob_Latn' },
    { c: 'da', n: 'Dansk', e: 'Danish', nllb: 'dan_Latn' },
    { c: 'fi', n: 'Suomi', e: 'Finnish', nllb: 'fin_Latn' },
    { c: 'is', n: 'Íslenska', e: 'Icelandic', nllb: 'isl_Latn' },
    { c: 'cs', n: 'Čeština', e: 'Czech', nllb: 'ces_Latn' },
    { c: 'sk', n: 'Slovenčina', e: 'Slovak', nllb: 'slk_Latn' },
    { c: 'hu', n: 'Magyar', e: 'Hungarian', nllb: 'hun_Latn' },
    { c: 'ro', n: 'Română', e: 'Romanian', nllb: 'ron_Latn' },
    { c: 'bg', n: 'Български', e: 'Bulgarian', nllb: 'bul_Cyrl' },
    { c: 'sr', n: 'Српски', e: 'Serbian', nllb: 'srp_Cyrl' },
    { c: 'hr', n: 'Hrvatski', e: 'Croatian', nllb: 'hrv_Latn' },
    { c: 'sl', n: 'Slovenščina', e: 'Slovenian', nllb: 'slv_Latn' },
    { c: 'lt', n: 'Lietuvių', e: 'Lithuanian', nllb: 'lit_Latn' },
    { c: 'lv', n: 'Latviešu', e: 'Latvian', nllb: 'lvs_Latn' },
    { c: 'et', n: 'Eesti', e: 'Estonian', nllb: 'est_Latn' },
    { c: 'ca', n: 'Català', e: 'Catalan', nllb: 'cat_Latn' },
    { c: 'eu', n: 'Euskara', e: 'Basque', nllb: 'eus_Latn' },
    { c: 'gl', n: 'Galego', e: 'Galician', nllb: 'glg_Latn' },
    { c: 'cy', n: 'Cymraeg', e: 'Welsh', nllb: 'cym_Latn' },
    { c: 'ga', n: 'Gaeilge', e: 'Irish', nllb: 'gle_Latn' },
    { c: 'ka', n: 'ქართული', e: 'Georgian', nllb: 'kat_Geor' },
    { c: 'hy', n: 'Հայերեն', e: 'Armenian', nllb: 'hye_Armn' },
    { c: 'az', n: 'Azərbaycan', e: 'Azerbaijani', nllb: 'azj_Latn' },
    { c: 'kk', n: 'Қазақ', e: 'Kazakh', nllb: 'kaz_Cyrl' },
    { c: 'uz', n: 'Oʻzbek', e: 'Uzbek', nllb: 'uzn_Latn' },
    { c: 'sw', n: 'Kiswahili', e: 'Swahili', nllb: 'swh_Latn' },
    { c: 'am', n: 'አማርኛ', e: 'Amharic', nllb: 'amh_Ethi' },
    { c: 'af', n: 'Afrikaans', e: 'Afrikaans', nllb: 'afr_Latn' },
    { c: 'zu', n: 'isiZulu', e: 'Zulu', nllb: 'zul_Latn' },
    { c: 'jv', n: 'Basa Jawa', e: 'Javanese', nllb: 'jav_Latn' },
    { c: 'eo', n: 'Esperanto', e: 'Esperanto', nllb: 'epo_Latn' }
  ];
  const POPULAR = ['en', 'zh-Hant', 'zh', 'ko', 'es', 'pt', 'fr', 'de', 'vi', 'id', 'th', 'ru'];
  const LANG = {};
  LANGS.forEach((l) => { LANG[l.c] = l; });
  const tagOf = (c) => (LANG[c] && LANG[c].s) || c.toUpperCase();
  const nameOf = (c) => (LANG[c] ? LANG[c].n : c);

  function guessLangs() {
    const out = [];
    for (const raw of (navigator.languages || [navigator.language || 'en'])) {
      const l = String(raw || '').toLowerCase();
      let c = null;
      if (/^zh-(hk|mo)/.test(l)) c = 'zh-Hant';
      else if (/^zh-(tw|hant)/.test(l)) c = 'zh-Hant';
      else if (/^zh/.test(l)) c = 'zh';
      else if (/^(fil|tl)/.test(l)) c = 'fil';
      else if (/^(nb|nn|no)/.test(l)) c = 'no';
      else if (/^(iw|he)/.test(l)) c = 'he';
      else { const b = l.split('-')[0]; if (LANG[b]) c = b; }
      if (c && c !== 'ja' && !out.includes(c)) out.push(c);
      if (out.length >= 2) break;
    }
    if (!out.includes('en')) out.push('en');
    return out.slice(0, 2);
  }

  /* ---------- settings ---------- */
  const STYLE0 = { font: 'pen', ja: 'white', tr: 'soft', edge: 'box', bg: 78, place: 'bottom' };
  const settings = Object.assign({ langs: null, engine: 'auto', furi: true, showJa: true, pos: 'under', size: 1, follow: true, model: '', email: '', livePrivate: false,
    blurTr: false, autoPause: false, check: 'learner', brk: false, glossary: '' }, store.get('cap', {}));
  if (!Array.isArray(settings.langs)) settings.langs = guessLangs();
  settings.langs = settings.langs.filter((c) => LANG[c]);
  settings.style = Object.assign({}, STYLE0, settings.style && typeof settings.style === 'object' ? settings.style : {});
  const saveSettings = () => store.set('cap', settings);

  /* ---------- this device ---------- */
  const DEV = { webgpu: false, f16: false, mobile: false, chromium: false, edge: false };
  DEV.mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  DEV.chromium = !!(navigator.userAgentData && navigator.userAgentData.brands && navigator.userAgentData.brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand)));
  DEV.edge = !!(navigator.userAgentData && navigator.userAgentData.brands && navigator.userAgentData.brands.some((b) => /Microsoft Edge/.test(b.brand)));
  const devReady = (async () => {
    if (LOCAL && params.get('nogpu')) return;
    try {
      if (navigator.gpu) {
        const ad = await Promise.race([navigator.gpu.requestAdapter(), sleep(3000).then(() => null)]);
        if (ad) { DEV.webgpu = true; DEV.f16 = !!(ad.features && ad.features.has('shader-f16')); }
      }
    } catch (e) { /* no WebGPU */ }
  })();

  /* ---------- Chrome's own speech recognition ---------- */
  // Recent Chrome can feed its speech recognition (the Web Speech API) with a sound track instead of the
  // microphone. Browsers without that would ignore the track and open the microphone, so it is only used
  // where the newer parts of the API are present (SpeechRecognition.available came after track input),
  // without calling them: asking for the on-device engine crashes the tab in some Chromium builds, so
  // the page only uses the ordinary engine, which turns the sound into text on Google's servers.
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  function chromeSpeechPossible() {
    if (LOCAL && params.get('nochromespeech')) return false;
    return !!SpeechRec && !DEV.mobile && DEV.chromium && typeof SpeechRec.available === 'function';
  }
  // ...unless the person chose to keep the sound on this device.
  const chromeSpeechOk = () => chromeSpeechPossible() && !settings.livePrivate;
  const speechName = () => (DEV.edge ? 'the browser\'s speech recognition' : 'Chrome\'s speech recognition');

  /* ---------- speech models ---------- */
  function asrModels() {
    const g = DEV.webgpu;
    const list = [
      { key: 'base', name: 'Fast: Whisper base', id: 'onnx-community/whisper-base',
        device: g ? 'webgpu' : 'wasm', dtype: g ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: g ? 206 : 77, win: [18, 28] },
      { key: 'small', name: 'More accurate: Whisper small', id: 'onnx-community/whisper-small',
        device: g ? 'webgpu' : 'wasm', dtype: g ? { encoder_model: DEV.f16 ? 'fp16' : 'fp32', decoder_model_merged: 'q4' } : { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: g ? (DEV.f16 ? 410 : 586) : 249, win: [18, 28] }
    ];
    if (g) list.push({ key: 'kotoba', name: 'Best for Japanese: Kotoba-Whisper', id: 'onnx-community/kotoba-whisper-v2.2-ONNX',
      device: 'webgpu', dtype: DEV.f16 ? { encoder_model: 'q4f16', decoder_model_merged: 'q4f16' } : { encoder_model: 'q4', decoder_model_merged: 'q4' }, mb: DEV.f16 ? 534 : 726, win: [9, 15] });
    return list;
  }
  // The same model on the processor, for when the graphics chip fails.
  function wasmVersion(m) {
    if (m.key === 'kotoba' || m.device === 'wasm') return m.key === 'kotoba' ? Object.assign({}, asrModels()[0], { device: 'wasm', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: 77 }) : null;
    return Object.assign({}, m, { device: 'wasm', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' } });
  }
  const SUFFIX = { fp32: '', fp16: '_fp16', q8: '_quantized', int8: '_int8', uint8: '_uint8', q4: '_q4', q4f16: '_q4f16', bnb4: '_bnb4' };
  const modelHost = () => (LOCAL && params.get('modelhost')) || 'https://huggingface.co/';
  async function isCached(m) {
    try {
      if (!('caches' in window)) return false;
      const c = await caches.open('transformers-cache');
      const url = modelHost() + m.id + '/resolve/main/onnx/encoder_model' + SUFFIX[m.dtype.encoder_model] + '.onnx';
      return !!(await c.match(url));
    } catch (e) { return false; }
  }

  /* ---------- workers ---------- */
  let asrWorker = null, mtWorker = null, workerBroken = false;
  const jobs = new Map();
  let jobSeq = 0;
  function makeWorker() {
    let w;
    try { w = new Worker('captions-worker.js?v=' + V, { type: 'module' }); }
    catch (e) { workerBroken = true; return null; }
    const init = { type: 'init' };
    if (LOCAL && params.get('lib')) init.libUrl = params.get('lib');
    if (LOCAL && params.get('modelhost')) init.modelHost = params.get('modelhost');
    if (LOCAL && params.get('wasmhost')) init.wasmBase = params.get('wasmhost');
    w.postMessage(init);
    w.onmessage = (e) => { const m = e.data || {}; const j = jobs.get(m.job); if (j) j.on(m); };
    w.onerror = (e) => {
      e.preventDefault && e.preventDefault();
      for (const [id, j] of jobs) if (j.worker === w) j.on({ type: 'error', job: id, message: 'worker: ' + (e.message || 'could not start') });
    };
    return w;
  }
  function getAsrWorker() { if (!asrWorker) asrWorker = makeWorker(); return asrWorker; }
  function getMtWorker() { if (!mtWorker) mtWorker = makeWorker(); return mtWorker; }
  function startJob(worker, msg, on, transfer) {
    const id = ++jobSeq;
    jobs.set(id, { worker, on });
    worker.postMessage(Object.assign({}, msg, { job: id }), transfer || []);
    return id;
  }
  function endJob(id) { jobs.delete(id); }

  /* ---------- state ---------- */
  const S = {
    sess: 0,
    src: null,          // { kind: 'yt'|'file'|'url', key, title, ytId, url, file, cors }
    cues: [],           // [{ id, s, e, ja, tr: { lang: text } }] sorted by start
    origin: '',         // where the captions came from
    asr: null,          // running or stopped speech job
    live: null,         // listening while it plays
    active: -1,
    view: null,         // while listening: the line being said now, or the one just said (see liveView)
    playUntil: null,
    followHoldUntil: 0
  };
  let cueSeq = 0;
  const makeCue = (s, e, ja, tr) => ({ id: ++cueSeq, s, e, ja, tr: tr || {} });

  /* ---------- small UI helpers ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }
  function notice(msg) {
    const n = $('#notice');
    n.textContent = msg || '';
    n.hidden = !msg;
  }
  function setStatus(text) { $('#ja-status').textContent = text; }
  function setProgress(frac, text) {
    const box = $('#ja-progress');
    if (frac == null) { box.hidden = true; return; }
    box.hidden = false;
    $('#ja-bar').style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
    $('#ja-progress-text').textContent = text || '';
  }
  function setBadge(text) { const b = $('#ja-badge'); b.textContent = text || ''; b.hidden = !text; }
  async function copyText(text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); }
    catch (e) {
      const ta = el('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(done); } catch (e2) { toast('Could not copy'); }
      ta.remove();
    }
  }

  /* ---------- player ---------- */
  const P = {
    kind: null, yt: null, ytReady: false, ytState: -1,
    video: null,
    time() {
      if (this.kind === 'yt') return this.ytReady && this.yt.getCurrentTime ? this.yt.getCurrentTime() || 0 : 0;
      if (this.kind === 'video') return this.video.currentTime || 0;
      return 0;
    },
    duration() {
      if (this.kind === 'yt') return this.ytReady && this.yt.getDuration ? this.yt.getDuration() || 0 : 0;
      if (this.kind === 'video') return isFinite(this.video.duration) ? this.video.duration : 0;
      return 0;
    },
    paused() {
      if (this.kind === 'yt') return !(this.ytState === 1 || this.ytState === 3);
      if (this.kind === 'video') return this.video.paused;
      return true;
    },
    rate() {
      if (this.kind === 'yt') return this.ytReady && this.yt.getPlaybackRate ? this.yt.getPlaybackRate() || 1 : 1;
      if (this.kind === 'video') return this.video.playbackRate || 1;
      return 1;
    },
    play() {
      if (this.kind === 'yt' && this.ytReady) this.yt.playVideo();
      else if (this.kind === 'video') { const p = this.video.play(); if (p && p.catch) p.catch(() => {}); }
    },
    pause() {
      if (this.kind === 'yt' && this.ytReady) this.yt.pauseVideo();
      else if (this.kind === 'video') this.video.pause();
    },
    seek(t) {
      t = Math.max(0, t);
      if (this.kind === 'yt' && this.ytReady) this.yt.seekTo(t, true);
      else if (this.kind === 'video') this.video.currentTime = t;
      S.apLast = null;
      tick(true);
    },
    setRate(r) {
      if (this.kind === 'yt' && this.ytReady && this.yt.setPlaybackRate) this.yt.setPlaybackRate(r);
      else if (this.kind === 'video') this.video.playbackRate = r;
    }
  };

  let ytApi = null;
  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApi) return ytApi;
    ytApi = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') prev(); resolve(); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { ytApi = null; reject(new Error('youtube')); };
      document.head.appendChild(s);
      setTimeout(() => reject(new Error('youtube-timeout')), 20000);
    });
    return ytApi;
  }

  function showPlayer(kind) {
    $('#player-empty').hidden = !!kind;
    $('#yt-wrap').hidden = kind !== 'yt';
    $('#video').hidden = kind !== 'video';
    $('#stage-tools').hidden = !kind;
    $('#cap').hidden = !kind;
    if (kind !== 'yt' && P.yt && P.ytReady) { try { P.yt.pauseVideo(); } catch (e) { /* ignore */ } }
    if (kind !== 'video') { const v = $('#video'); if (!v.paused) v.pause(); }
    P.kind = kind;
    placeCaptions();
  }

  /* ---------- opening a video ---------- */
  function parseStart(v) {
    if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
    const m = String(v).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    return m ? (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0) : 0;
  }
  function parseYouTube(raw) {
    const s = String(raw || '').trim();
    if (/^[\w-]{11}$/.test(s)) return { id: s, t: 0 };
    let u;
    try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch (e) { return null; }
    const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else { const m = u.pathname.match(/^\/(?:shorts|embed|live|v|e)\/([\w-]{11})/); if (m) id = m[1]; }
    }
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return { id, t: parseStart(u.searchParams.get('t') || u.searchParams.get('start') || '') };
  }

  function resetForNewSource() {
    S.sess++;
    stopAsr(true);
    stopLive();
    for (const st of Object.values(TR)) st.stop = true;
    Object.keys(TR).forEach((k) => delete TR[k]);
    S.cues = []; S.origin = ''; S.active = -1; S.playUntil = null; S.asrStopped = 0; S.decodeFailed = false;
    S.loopId = null; S.apArm = null; S.apLast = null; S.quiz = null; S.restoreRate = null;
    E.sel = null; E.undo = []; E.redo = [];
    if (BURN) stopBurn(true);
    liById.clear();
    $('#study-card').hidden = false;
    resetPractice();
    notice('');
    setProgress(null);
    setBadge('');
    $('#paste-box').hidden = true;
    cuesChanged(true);
  }

  function setUrlParam(name, value) {
    try {
      const u = new URL(location.href);
      ['v', 'url', 't'].forEach((k) => u.searchParams.delete(k));
      if (name) u.searchParams.set(name, value);
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    } catch (e) { /* ignore */ }
  }

  async function openLink(raw) {
    const text = String(raw || '').trim();
    if (!text) return;
    const yt = parseYouTube(text);
    if (yt) return openYouTube(yt.id, yt.t);
    let u = null;
    try { u = new URL(/^[a-z]+:\/\//i.test(text) ? text : 'https://' + text); } catch (e) { u = null; }
    if (!u || !/^https?:$/.test(u.protocol) || !/\./.test(u.hostname) && !LOCAL) {
      notice('That doesn\'t look like a link. Paste a full YouTube link (youtube.com/watch?v=…, youtu.be/…) or a link to a video file.');
      return;
    }
    return openUrl(directLink(u));
  }
  // Share links from Dropbox and Google Drive open a page, not the file: turn them into links to the file.
  function directLink(u) {
    const h = u.hostname.replace(/^www\./, '');
    if (h === 'dropbox.com' && /^\/(s|scl)\//.test(u.pathname)) { u.searchParams.delete('dl'); u.searchParams.set('raw', '1'); return u.href; }
    if (h === 'drive.google.com' || h === 'docs.google.com') {
      const m = u.pathname.match(/\/file\/d\/([\w-]{10,})/);
      const id = m ? m[1] : u.searchParams.get('id');
      if (id && /^[\w-]{10,}$/.test(id)) return 'https://drive.google.com/uc?export=download&id=' + id;
    }
    return u.href;
  }

  async function openYouTube(id, start) {
    resetForNewSource();
    P.ytCc = null;
    S.src = { kind: 'yt', key: 'yt:' + id, ytId: id, title: '', cors: false };
    setUrlParam('v', id);
    showPlayer('yt');
    renderJaOptions();
    const sess = S.sess;
    try { await loadYouTubeApi(); }
    catch (e) { notice('The YouTube player could not load. Check the connection, or turn off a blocker for youtube.com, then try again.'); return; }
    if (sess !== S.sess) return;
    if (P.yt && P.ytReady) {
      P.yt.cueVideoById({ videoId: id, startSeconds: start || 0 });
    } else if (!P.yt) {
      P.yt = new window.YT.Player('yt-host', {
        videoId: id, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3, cc_load_policy: 1, cc_lang_pref: 'ja', modestbranding: 1, start: Math.floor(start || 0), origin: location.origin },
        events: {
          onReady: () => { P.ytReady = true; if (S.src && S.src.kind === 'yt' && S.src.ytId !== id) P.yt.cueVideoById({ videoId: S.src.ytId }); updateYtTitle(); setYtCaptions(); },
          onStateChange: (ev) => { P.ytState = ev.data; updateYtTitle(); tick(true); },
          onApiChange: onYtApiChange,
          onError: (ev) => {
            const code = ev && ev.data;
            notice(code === 101 || code === 150 || code === 153
              ? 'The owner of this video doesn\'t let it play on other sites. You can still paste its transcript, but it can\'t play here.'
              : code === 100 ? 'This video was not found. It may be private or removed.' : 'YouTube could not play this video here.');
          }
        }
      });
    }
    await restoreSaved();
    if (sess === S.sess) setYtCaptions();
  }
  function updateYtTitle() {
    try {
      const d = P.yt && P.yt.getVideoData && P.yt.getVideoData();
      if (d && d.title && S.src && S.src.kind === 'yt' && d.video_id === S.src.ytId && S.src.title !== d.title) { S.src.title = d.title; scheduleSave(); }
    } catch (e) { /* ignore */ }
  }

  let blobUrl = null;
  let videoToken = 0;
  function loadVideo(src, cors, onOk, onFail) {
    const v = $('#video');
    const token = ++videoToken;
    v.onloadedmetadata = () => { if (token === videoToken) onOk(); };
    v.onerror = () => { if (token === videoToken) onFail(v.error); };
    if (cors) v.crossOrigin = 'anonymous'; else v.removeAttribute('crossorigin');
    v.src = src;
    v.load();
  }

  async function openFile(file) {
    if (!file) return;
    if (/\.(srt|vtt)$/i.test(file.name) || /^text\/vtt|subrip/.test(file.type)) { if (S.src) return loadSubtitleFile(file); notice('Open the video first, then add its subtitle file.'); return; }
    resetForNewSource();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(file);
    S.src = { kind: 'file', key: 'file:' + file.name + ':' + file.size + ':' + file.lastModified, file, title: file.name, cors: true };
    setUrlParam(null);
    showPlayer('video');
    renderJaOptions();
    const sess = S.sess;
    loadVideo(blobUrl, false, () => {}, () => {
      if (sess !== S.sess) return;
      notice('This browser can\'t play this file. Captions can still be made if its sound can be read; or try an .mp4 file.');
    });
    await restoreSaved();
    if (sess === S.sess && !S.cues.length) maybeAutoStart();
  }

  async function openUrl(url) {
    resetForNewSource();
    S.src = { kind: 'url', key: 'url:' + url, url, title: decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() || url), cors: null };
    setUrlParam('url', url);
    showPlayer('video');
    renderJaOptions();
    const sess = S.sess;
    loadVideo(url, true, () => {
      if (sess !== S.sess) return;
      S.src.cors = true;
      renderJaOptions();
      if (!S.cues.length) maybeAutoStart();
    }, () => {
      if (sess !== S.sess) return;
      // The site may not allow other pages to read it: play it without reading the sound.
      loadVideo(url, false, () => { if (sess === S.sess) { S.src.cors = false; renderJaOptions(); } }, () => {
        if (sess !== S.sess) return;
        S.src.cors = false;
        notice(/drive\.google\.com/.test(url)
          ? 'This Google Drive file didn\'t open as a video. Share it as "Anyone with the link" and try again. Drive only plays smaller files this way (about 100 MB); for bigger ones, download the file and choose it here.'
          : /dropbox/.test(url) ? 'This Dropbox file didn\'t open as a video. Check that the link is shared and points to a video or audio file, or download it and choose the file here.'
          : 'This link didn\'t open as a video. It needs to be a YouTube link or a direct link to a video or audio file (for example ending in .mp4). Pages like Instagram or TikTok can\'t be opened here: download the video and choose the file instead.');
        renderJaOptions();
      });
    });
    await restoreSaved();
  }

  /* ---------- captions panel ---------- */
  function renderJaOptions() {
    const src = S.src;
    $('#ja-opts').hidden = !src;
    $('#ja-clear').hidden = !S.cues.length;
    if (!src) { setStatus('Open a video first.'); return; }
    const running = !!(S.asr && S.asr.running);
    const canRead = src.kind === 'file' || (src.kind === 'url' && src.cors === true);
    const closed = src.kind === 'yt' || (src.kind === 'url' && src.cors === false);    // the page can't read its sound
    const tabOk = !DEV.mobile && DEV.chromium && !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
    const chromePossible = chromeSpeechPossible(), chrome = chromePossible && !settings.livePrivate;
    $('#opt-ai').hidden = !canRead && !running;
    $('#ai-start').disabled = running || !!S.live;
    $('#ai-start').textContent = S.cues.length && /^(ai|live):/.test(S.origin || '') ? 'Make them again' : 'Make Japanese captions';
    $('#ai-model').disabled = running || !!S.live;
    // Listening while it plays: to this tab for YouTube and sites that keep their files closed, to the video itself
    // for files (with Chrome's speech recognition, or the AI model when the browser can't read the whole file).
    const liveMode = closed ? (tabOk ? 'tab' : null) : canRead && (chromePossible || (src.kind === 'file' && S.decodeFailed)) ? 'element' : null;
    const start = $('#live-start');
    $('#opt-live').hidden = !liveMode;
    start.hidden = !!S.live;
    $('#live-stop').hidden = !S.live;
    start.disabled = running;
    start.dataset.mode = liveMode || '';
    start.textContent = liveMode === 'tab' ? 'Start live captions' : 'Caption it as it plays';
    start.classList.toggle('btn-primary', liveMode === 'tab');
    renderLiveNote(liveMode, chrome);
    $('#live-private-row').hidden = !liveMode || !chromePossible;
    $('#live-private').checked = !!settings.livePrivate;
    $('#live-private').disabled = !!S.live;
    // Where nothing can listen (phones, Safari, Firefox): say why, and what works there.
    $('#opt-device').hidden = !closed || !!liveMode;
    if (closed && !liveMode) {
      const yt = src.kind === 'yt';
      $('#device-note').textContent = DEV.mobile
        ? (yt ? 'On phones and tablets, a web page can\'t hear a YouTube video or read its captions, so this page can\'t caption it as it plays. YouTube\'s own Japanese captions are switched on in the player when the video has them (its ⚙ menu can translate them into one language). For the Japanese line with your languages under it: paste the video\'s transcript below, or open this page on a computer in Chrome or Edge.'
          : 'This site doesn\'t let other pages read its video, and on phones a web page can\'t listen to it either. Download the video and choose the file above, or paste its transcript below.')
        : (yt ? 'Listening to a YouTube video needs Chrome or Edge: this browser can\'t share a tab\'s sound with the page. YouTube\'s own Japanese captions are switched on in the player when the video has them. Open this page in Chrome or Edge, or paste the video\'s transcript below.'
          : 'This site doesn\'t let other pages read its video. In Chrome or Edge on a computer this page can listen to it while it plays; or download the video and choose the file above.');
      $('#copy-link').textContent = DEV.mobile ? 'Copy the link for a computer' : 'Copy the link';
    }
    if (!S.cues.length && !running && !S.live) {
      if (src.kind === 'url' && src.cors === null) setStatus('Opening the link…');
      else if (closed && liveMode) setStatus((src.kind === 'yt' ? 'YouTube doesn\'t let other pages download a video\'s sound or captions, ' : 'This site doesn\'t let other pages read its video, ')
        + 'so this page listens to it while it plays. Press Start live captions, then play the video: the Japanese shows as it is said, with your languages right under it.');
      else if (closed) setStatus(src.kind === 'yt' ? (DEV.mobile ? 'On a phone this page can\'t hear YouTube videos. Here is what works:' : 'This browser can\'t share a tab\'s sound. Here is what works:') : 'This site doesn\'t let other pages read its video. Here is what works:');
      else if (S.decodeFailed) setStatus('This browser couldn\'t read the sound of this file in one go. Caption it while it plays instead' + (chrome ? '.' : ', or try Chrome on a computer.'));
      else setStatus('No captions yet. Make them with AI on this device' + (liveMode ? ', caption it as it plays' : '') + ', or add subtitles.');
    }
    renderModelSelect();
  }
  // What happens when listening starts, and where the sound goes.
  function renderLiveNote(mode, chrome) {
    if (!mode) return;
    let t = mode === 'tab'
      ? 'Your browser asks what to share: choose this tab and keep "Also share tab audio" on. '
      : 'Plays the video and listens to it; only the parts you play get captions. ';
    if (chrome) {
      t += (DEV.edge ? 'The browser\'s speech recognition' : 'Chrome\'s speech recognition') + ' shows the Japanese as it is said, with your languages right under it, also in full screen. '
        + (DEV.edge ? 'To do that, the browser sends the video\'s sound to its speech service.' : 'To do that, Chrome sends the video\'s sound to Google\'s speech service.');
    } else t += 'The AI model on this device writes the captions a few seconds after the speech; the sound stays on this device.';
    $('#live-note').textContent = t;
  }

  let modelSelectSig = '';
  async function renderModelSelect() {
    await devReady;
    const sel = $('#ai-model');
    const models = asrModels();
    const cached = await Promise.all(models.map(isCached));
    const sig = models.map((m, i) => m.key + m.mb + cached[i]).join('|');
    let want = settings.model;
    if (!models.some((m) => m.key === want)) want = DEV.webgpu && !DEV.mobile ? 'kotoba' : 'base';
    if (sig !== modelSelectSig) {
      modelSelectSig = sig;
      sel.textContent = '';
      models.forEach((m, i) => sel.appendChild(el('option', { value: m.key }, m.name + (cached[i] ? ' · downloaded' : ' · ' + m.mb + ' MB'))));
    }
    sel.value = want;
    const m = models.find((x) => x.key === want) || models[0];
    const i = models.indexOf(m);
    $('#ai-note').textContent = 'Runs on this device; the video and its sound never leave it. '
      + (cached[i] ? 'This model is already downloaded. ' : 'The first time, the model downloads once (' + m.mb + ' MB) and is kept for next time. ')
      + (m.device === 'webgpu' ? 'It uses this computer\'s graphics chip, so it is usually much faster than the video plays.' : DEV.mobile ? 'On a phone it can take about as long as the video, so keep the page open.' : 'It runs on the processor: a few minutes for a 10-minute video.');
    return { model: m, cached: cached[i] };
  }

  // Once a model is in the browser, a new file gets its captions without another press.
  async function maybeAutoStart() {
    const sess = S.sess;
    const { cached } = await renderModelSelect();
    if (sess === S.sess && cached && !S.cues.length && !(S.asr && S.asr.running) && !S.live) startAsr();
  }

  function currentModel() {
    const models = asrModels();
    return models.find((m) => m.key === $('#ai-model').value) || models.find((m) => m.key === settings.model) || models[0];
  }

  /* ---------- reading the sound ---------- */
  async function decodeAudio(buf) {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const decode = (ctx, data) => new Promise((resolve, reject) => {
      const p = ctx.decodeAudioData(data, resolve, reject);
      if (p && p.then) p.then(resolve, reject);
    });
    let ab, rate = SR;
    try { ab = await decode(new Off(1, SR, SR), buf.slice(0)); }
    catch (e) {
      rate = 44100;
      ab = await decode(new Off(1, rate, rate), buf);
    }
    const n = ab.length, chs = ab.numberOfChannels;
    const mono = new Float32Array(n);
    for (let c = 0; c < chs; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / chs; }
    if (rate === SR && ab.sampleRate === SR) return mono;
    return resample(mono, ab.sampleRate, SR);
  }
  function resample(x, from, to) {
    const ratio = from / to, n = Math.floor(x.length / ratio), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * ratio), b = Math.min(x.length, Math.floor((i + 1) * ratio));
      let s = 0;
      for (let j = a; j < b; j++) s += x[j];
      out[i] = b > a ? s / (b - a) : x[a] || 0;
    }
    return out;
  }
  async function getAudio() {
    const src = S.src;
    let buf;
    if (src.kind === 'file') buf = await src.file.arrayBuffer();
    else if (src.kind === 'url') {
      const r = await fetch(src.url, { credentials: 'omit' });
      if (!r.ok) throw new Error('http ' + r.status);
      buf = await r.arrayBuffer();
    } else throw new Error('no-audio');
    return decodeAudio(buf);
  }

  /* ---------- Japanese captions with the speech model ---------- */
  async function startAsr(resumeFrom) {
    if (!S.src || (S.asr && S.asr.running)) return;
    const sess = S.sess;
    await devReady;
    if (sess !== S.sess) return;
    const w = getAsrWorker();
    if (!w) { setStatus('This browser can\'t run the speech model. Try a recent Chrome, Edge, Safari or Firefox.'); return; }
    let model = currentModel();
    settings.model = model.key; saveSettings();
    if (!resumeFrom && S.cues.length) {
      if (!confirm('Replace the captions you have now with new ones from the speech model?')) return;
      S.cues = []; cuesChanged(true);
    }
    S.asr = { running: true, model, startAt: resumeFrom || 0, done: resumeFrom || 0, total: 0, t0: 0, loaded: false };
    S.decodeFailed = false;
    renderJaOptions();
    setStatus('Reading the sound of the video…');
    setProgress(0, 'Reading the sound…');
    let audio;
    try { audio = await getAudio(); }
    catch (e) {
      if (sess !== S.sess) return;
      S.asr = null; setProgress(null);
      if (S.src.kind === 'url') { S.src.cors = false; notice('The video\'s sound couldn\'t be downloaded from that site.'); }
      else S.decodeFailed = true;
      renderJaOptions();
      return;
    }
    if (sess !== S.sess || !S.asr) return;
    S.asr.total = audio.length / SR;
    runAsrJob(audio, model, sess);
  }

  function runAsrJob(audio, model, sess) {
    const A = S.asr;
    setStatus('Starting the speech model…');
    const id = startJob(getAsrWorker(), { type: 'asr', audio, model: model.id, device: model.device, dtype: model.dtype, win: model.win, startAt: A.startAt }, (m) => {
      if (sess !== S.sess || S.asr !== A) { endJob(id); return; }
      if (m.type === 'progress') {
        const frac = m.total ? m.loaded / m.total : 0;
        setStatus('Downloading the speech model (only the first time)…');
        setProgress(frac, mb(m.loaded) + (m.total ? ' of ' + mb(m.total) : ''));
      } else if (m.type === 'loaded') {
        if (!A.loaded) { A.loaded = true; A.t0 = performance.now(); A.base = A.done; setStatus('Listening and writing captions…'); setProgress(A.done / A.total, 'Starting…'); modelSelectSig = ''; }
      } else if (m.type === 'asr-part') {
        addSegments(m.segs);
        A.done = m.done;
        const spent = (performance.now() - A.t0) / 1000;
        const speed = spent > 2 ? (A.done - A.base) / spent : 0;
        const left = speed > 0 ? (A.total - A.done) / speed : 0;
        setProgress(A.done / A.total, fmtTime(A.done) + ' of ' + fmtTime(A.total) + (speed > 0 && left > 3 ? ' · about ' + fmtDur(left) + ' left' : ''));
        setStatus('Writing captions… ' + nLines(S.cues.length) + ' so far. You can watch and translate while it works.');
        S.asrDone = A.done; scheduleSave();
      } else if (m.type === 'asr-done') {
        endJob(id);
        A.running = false;
        setProgress(null);
        S.asr = null;
        S.asrStopped = m.cancelled ? A.done : 0;
        S.origin = 'ai:' + model.key;
        setBadge('AI · ' + model.name.split(': ')[1]);
        renderJaOptions();       // before the message below, which it would otherwise replace when there are no lines
        if (m.cancelled) setStatus('Stopped at ' + fmtTime(A.done) + ' of ' + fmtTime(A.total) + '. ' + nLines(S.cues.length) + ' so far.');
        else if (!S.cues.length) setStatus('The model heard no Japanese speech in this video.');
        else setStatus('Done: ' + nLines(S.cues.length) + ', made by ' + model.name.split(': ')[1] + '. AI captions can have mistakes, especially names and quiet speech.');
        renderResume();
        scheduleSave(true);
      } else if (m.type === 'error') {
        endJob(id);
        S.asr = null; setProgress(null);
        const fb = model.device === 'webgpu' && m.code !== 'lib' ? wasmVersion(model) : null;
        if (fb) {
          toast('The graphics chip didn\'t work for this; using the processor instead.');
          DEV.webgpu = false; modelSelectSig = '';
          renderModelSelect().then(() => { $('#ai-model').value = fb.key; startAsr(A.done > A.startAt ? A.done : A.startAt || 0); });
          return;
        }
        renderJaOptions();
        setStatus(m.code === 'lib' ? 'The speech engine could not be downloaded. Check the connection and try again.'
          : 'The speech model stopped with an error' + (/fetch|network|Failed to/i.test(m.message) ? ': the model could not be downloaded. Check the connection and try again.' : ' (' + m.message.slice(0, 160) + ').'));
      }
    }, [audio.buffer]);
    A.job = id;
  }

  function stopAsr(silent) {
    const A = S.asr;
    if (!A) return;
    if (A.job && asrWorker) asrWorker.postMessage({ type: 'cancel', job: A.job });
    if (silent) { if (A.job) endJob(A.job); S.asr = null; setProgress(null); }
  }

  function renderResume() {
    const box = $('#ja-status');
    if (S.asrStopped && S.src && (S.src.kind === 'file' || S.src.cors)) {
      const b = el('button', { class: 'link-btn', type: 'button' }, 'Continue from ' + fmtTime(S.asrStopped));
      b.addEventListener('click', () => { const from = S.asrStopped; S.asrStopped = 0; startAsr(from); });
      box.append(' ', b);
    }
  }

  /* ---------- live: caption what is playing ---------- */
  // The sound comes from this tab (YouTube, and sites that don't let the page read their files) or from the
  // <video>. Two engines listen to it as it plays: Chrome's own speech recognition, which gives the words
  // about a second after they are said, or the AI model on this device, in pieces of 5 to 18 seconds.
  let elemAudio = null;     // { ctx, src, dest } for the <video>: made once, kept for the page's life
  function elementAudio() {
    if (!elemAudio) {
      const c = new AudioContext();
      const s = c.createMediaElementSource($('#video'));
      s.connect(c.destination);
      elemAudio = { ctx: c, src: s, dest: null };
    }
    return elemAudio;
  }
  function elementTrack() {
    const ea = elementAudio();
    const old = ea.dest && ea.dest.stream.getAudioTracks()[0];
    if (old && old.readyState === 'live') return old;
    if (ea.dest) try { ea.src.disconnect(ea.dest); } catch (e) { /* ignore */ }
    ea.dest = ea.ctx.createMediaStreamDestination();
    ea.src.connect(ea.dest);
    return ea.dest.stream.getAudioTracks()[0];
  }

  async function startLive() {
    const mode = $('#live-start').dataset.mode;
    if (!mode || S.live) return;
    const chrome = chromeSpeechOk();
    // Everything that needs this click happens before the first wait.
    primeTranslators();
    let ctx = null, stream = null, track = null;
    try {
      if (mode === 'tab') {
        ctx = new AudioContext();          // for the AI model, if it has to take over from Chrome
        ctx.resume().catch(() => {});
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
          preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'include'
        });
        track = stream.getAudioTracks()[0];
        if (!track) throw Object.assign(new Error('no sound'), { name: 'NoSound' });
      } else {
        ctx = elementAudio().ctx;
        ctx.resume().catch(() => {});
        if (chrome) track = elementTrack();
      }
    } catch (e) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (mode === 'tab' && ctx) ctx.close().catch(() => {});
      toast(e && e.name === 'NotAllowedError' ? 'Sharing was cancelled.'
        : e && e.name === 'NoSound' ? 'No sound was shared. Choose this tab and turn on "Also share tab audio".' : 'Listening could not start here.');
      return;
    }
    if (S.live) { if (stream) stream.getTracks().forEach((t) => t.stop()); return; }
    const L = { mode, sess: S.sess, stream, track, ctx, ownCtx: mode === 'tab', engine: null, last: null, interim: '', interimIdx: [], interimVt: 0, view: null, viewSeq: 0, trq: {} };
    S.live = L;
    if (stream) track.addEventListener('ended', () => { if (S.live === L) stopLive(); });
    placeCaptions();
    if (chrome) await startChromeLive(L); else await startWhisperLive(L);
    if (S.live !== L) return;
    if (P.paused()) P.play();
    renderJaOptions();
    setYtCaptions();
    tick(true);
  }
  function liveStatus(L) {
    const n = S.cues.length ? ' ' + nLines(S.cues.length) + ' so far.' : '';
    const where = L.mode === 'tab' ? 'Listening to this tab' : 'Listening';
    if (L.engine === 'chrome') return where + ' with ' + speechName() + '. Play the video: the Japanese shows as it is said, with your languages right under it.' + n;
    return where + ' with the AI model on this device. Play the video: captions appear a few seconds after the speech.' + n;
  }
  function stopLive() {
    const L = S.live;
    if (!L) return;
    S.live = null;
    if (L.engine === 'chrome') stopChrome(L, true);
    try { if (L.node) { L.source.disconnect(L.node); L.node.disconnect(); L.mute.disconnect(); } } catch (e) { /* ignore */ }
    if (L.stream) L.stream.getTracks().forEach((t) => t.stop());
    if (L.ownCtx && L.ctx) L.ctx.close().catch(() => {});
    if (L.cur) flushLive(L);
    placeCaptions();
    renderJaOptions();
    setStatus(S.cues.length ? 'Stopped listening. ' + nLines(S.cues.length) + '.' : 'Stopped listening.');
    setYtCaptions();
    scheduleSave(true);
    tick(true);
  }

  // The AI model on this device: the sound in pieces that end at a pause.
  async function startWhisperLive(L) {
    L.engine = 'whisper';
    await devReady;
    if (S.live !== L) return;
    const w = getAsrWorker();
    if (!w) { setStatus('This browser can\'t run the speech model.'); stopLive(); return; }
    const model = currentModel();
    settings.model = model.key; saveSettings();
    try {
      const ctx = L.ctx;
      const source = L.mode === 'tab' ? ctx.createMediaStreamSource(new MediaStream([L.track])) : elementAudio().src;
      await ctx.resume();
      if (!ctx._pcmReady) { await ctx.audioWorklet.addModule('captions-capture.js?v=' + V); ctx._pcmReady = true; }
      if (S.live !== L) return;
      const node = new AudioWorkletNode(ctx, 'pcm-capture', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
      const mute = ctx.createGain(); mute.gain.value = 0;
      source.connect(node); node.connect(mute); mute.connect(ctx.destination);
      Object.assign(L, { source, node, mute, model, cur: null, pending: 0, loud: 0.02, loaded: false });
      node.port.onmessage = (e) => onLiveBlock(L, e.data);
    } catch (e) {
      toast('Listening could not start here.');
      stopLive();
      return;
    }
    if (!S.origin || /^live:/.test(S.origin)) S.origin = 'live:' + model.key;
    setBadge('AI · live');
    setStatus(liveStatus(L));
  }

  // Chrome's speech recognition, fed with the sound track. It restarts itself when Chrome ends a session,
  // and hands over to the AI model on this device when it can't work here.
  async function startChromeLive(L) {
    L.engine = 'chrome';
    Object.assign(L, { restarts: [], lastWords: performance.now(), netErrors: 0, gotWords: false, noStart: 0, front: 0, waitPlay: false, carry: null });
    L.watch = setInterval(() => chromeWatch(L), 1000);
    chromeRun(L);
    if (!S.origin || /^live:/.test(S.origin)) S.origin = 'live:chrome';
    setBadge('Chrome · live');
    setStatus(liveStatus(L));
  }
  function chromeRun(L) {
    if (S.live !== L || L.engine !== 'chrome' || L.rec) return;
    L.waitPlay = false;
    let rec;
    try {
      rec = new SpeechRec();
      rec.lang = 'ja-JP'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    } catch (e) { toWhisper(L, 'start'); return; }
    Object.assign(L, { rec, res: [], started: false, runAt: performance.now(), fatal: null });
    rec.onstart = rec.onaudiostart = () => { if (L.rec === rec) { L.started = true; L.noStart = 0; } };
    rec.onresult = (ev) => chromeResult(L, rec, ev);
    rec.onerror = (ev) => chromeError(L, rec, ev);
    rec.onend = () => chromeEnd(L, rec);
    try { rec.start(L.track); } catch (e) { L.rec = null; toWhisper(L, 'start'); }
  }
  // "今日は 天気が いい" -> "今日は天気がいい": Chrome may put spaces between Japanese words.
  const cleanSpeech = (t) => String(t || '').replace(/([^\x00-\x7f])\s+(?=[^\x00-\x7f])/g, '$1').replace(/\s+/g, ' ').trim();
  function chromeResult(L, rec, ev) {
    if (S.live !== L || L.rec !== rec) return;
    const t = P.time();
    L.started = true; L.lastWords = performance.now(); L.netErrors = 0;
    if (t > L.front) L.front = t;
    let interim = '';
    const idx = [];
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      let info = L.res[i];
      if (!info) {
        info = L.res[i] = { t0: t, tl: t, shown: '', full: '', t1: null, final: false, pre: '' };
        // Chrome ended the last session in the middle of a sentence: its last words begin this one.
        if (L.carry) { info.pre = L.carry.text; info.t0 = L.carry.from; L.carry = null; }
      }
      if (info.final) continue;
      const full = info.pre + cleanSpeech(r && r[0] && r[0].transcript);
      if (full !== info.full) info.tl = t;          // when its newest words arrived
      let text = full;
      if (info.shown) {
        // The start of this was already shown (Chrome was slow to finish it): only the words after it are new.
        if (!full.startsWith(info.shown)) { if (r.isFinal) info.final = true; continue; }
        text = full.slice(info.shown.length).trim();
        if (text && info.t1 == null) info.t1 = t;
      }
      info.full = full;
      const from = info.shown ? info.t1 : info.t0;
      if (r.isFinal) { info.final = true; if (text) commitLive(L, text, from, t, info.tl); }
      else if (text) { interim += text; idx.push(i); }
    }
    L.interimIdx = idx;
    if (interim !== L.interim) { L.interim = interim; L.interimAt = performance.now(); L.interimVt = t; }
    showHeard(L);
  }
  // A finished line. Its words began a little before Chrome first showed them, and ended about when the
  // last of them arrived (Chrome says the line is finished a little later).
  function commitLive(L, text, t0, t, tEnd) {
    L.gotWords = true;
    // Only punctuation (the end of the last sentence): it belongs to that line.
    if (!/[^\s　。、，,.！？!?「」『』…〜]/.test(text)) {
      const prev = L.last && cueById(L.last.ids[L.last.ids.length - 1]);
      if (prev && !/[。！？!?]$/.test(prev.ja)) {
        prev.ja += text.trim(); prev._segs = null; cuesChanged();
        const v = L.view;
        if (v && v.final && v.ids.includes(prev.id)) { v.ja = viewCues(v).map((c) => c.ja).join(''); tick(true); }
      }
      return;
    }
    const rate = P.rate() || 1;
    const speak = Math.max(0.8, text.length * 0.11) * rate;      // about 9 characters a second
    let e = Math.max(0, Math.min(t - 0.4 * rate, tEnd != null ? tEnd + 0.15 * rate : Infinity));
    let s = Math.min(t0 - 0.6 * rate, e - speak);
    if (e - s > 20) s = e - speak;                                 // the video jumped while it was being said
    s = Math.max(0, s);
    if (e < s + 0.5) e = s + 0.5;
    // The same words again after going back in the video: keep the line that is already there.
    if (coveredRatio(s, e) > 0.6 && (t < L.front - 2 || heardBefore(s, e, text))) {
      const near = mostOverlap(s, e);
      finishView(L, text, near ? [near.id] : []);
      return;
    }
    L.front = Math.max(L.front, t);
    const top = cueSeq;
    addSegments([{ s, e, text }]);
    const ids = S.cues.filter((c) => c.id > top).map((c) => c.id);
    if (ids.length) L.last = { ids, at: P.time() };
    if (S.live === L) setStatus('Listening… ' + nLines(S.cues.length) + ' so far.');
    finishView(L, text, ids);
    scheduleSave();
  }
  function mostOverlap(s, e) {
    let best = null, most = 0;
    for (const c of S.cues) { const o = Math.min(e, c.e) - Math.max(s, c.s); if (o > most) { most = o; best = c; } }
    return best;
  }
  const cueById = (id) => S.cues.find((c) => c.id === id) || null;

  /* What the caption shows while Chrome listens. Like Chrome's Live Caption, the words appear as they are
     said: the line being said now grows on the video, with its translation right under it (Chrome's
     translator follows the words as they come), and once it is finished it stays until the next words. */
  const heardText = (L) => (L.carry ? L.carry.text : '') + (L.interim || '');
  function newView(L) {
    L.view = { seq: ++L.viewSeq, ja: '', final: false, ids: [], vt: P.time(), at: performance.now(), tr: {}, trFor: {} };
    return L.view;
  }
  function showHeard(L) {
    const text = heardText(L);
    if (!text) return;
    const v = L.view && !L.view.final ? L.view : newView(L);
    if (v.ja === text) return;
    v.ja = text; v.vt = P.time(); v.at = performance.now();
    liveTr(L);
    tick(true);
  }
  function finishView(L, text, ids) {
    const v = L.view && !L.view.final ? L.view : newView(L);
    v.final = true; v.ids = ids;
    const cues = viewCues(v);
    v.ja = cues.length ? cues.map((c) => c.ja).join('') : text;
    v.vt = P.time(); v.at = performance.now();
    liveTr(L);
    tick(true);
  }
  const viewCues = (v) => v.ids.map(cueById).filter(Boolean);
  // The view, while it is current: the words being said, or the finished line for as long as it takes to
  // read it. After going back in the video, the lines show at their own times instead.
  function liveView(L, t) {
    const v = L.view;
    if (!v || L.engine !== 'chrome' || t < L.front - 1.5) return null;
    if (!v.final) return P.paused() || performance.now() - v.at < 6000 ? v : null;
    const rate = P.rate() || 1;
    return t >= v.vt - 1 && t - v.vt < (Math.max(2, v.ja.length * 0.12) + 3) * rate ? v : null;
  }
  // A view's translation: the finished line's own, or what Chrome's translator made of the words so far.
  function viewText(v, lang) {
    const cues = v.final ? viewCues(v) : [];
    if (cues.length && cues.every((c) => c.tr && c.tr[lang])) return cues.map((c) => c.tr[lang]).join(' ');
    return v.tr[lang] || '';
  }
  // Only Chrome's translator works on the words as they come: it is on this device and fast. The other
  // translators get each finished line (see runLang).
  function liveTr(L) {
    const v = L.view;
    if (!v || !v.ja || S.live !== L || !hasBuiltin() || settings.engine === 'online' || settings.engine === 'local') return;
    for (const lang of settings.langs) {
      const st = trState(lang);
      if (st.engine && st.engine !== 'builtin') continue;          // this language uses another translator
      const q = L.trq[lang] || (L.trq[lang] = { busy: false, at: 0, timer: null, tr: null, pre: null, fails: 0, failAt: 0 });
      if (q.busy || q.timer || q.fails >= 3 || v.trFor[lang] === v.ja) continue;
      if (v.final && viewCues(v).length && viewCues(v).every((c) => c.tr && c.tr[lang])) continue;
      const tr = st.translator || q.tr;
      if (!tr) {
        // Chrome's translator is still getting ready (see primeTranslators): start once it is.
        const p = builtinPre.get(lang);
        if (p && q.pre !== p) { q.pre = p; p.then((x) => { if (x) { q.tr = x; if (S.live === L) liveTr(L); } }); }
        continue;
      }
      const now = performance.now();
      const wait = Math.max(v.final ? 0 : 400 - (now - q.at), q.fails ? 1500 - (now - q.failAt) : 0);
      if (wait > 0) { q.timer = setTimeout(() => { q.timer = null; if (S.live === L) liveTr(L); }, wait); continue; }
      const text = v.ja;
      q.busy = true; q.at = now;
      Promise.resolve().then(() => tr.translate(text)).then((out) => {
        q.busy = false; q.fails = 0;
        out = tidy(out);
        if (S.live !== L) return;
        if (out) {
          v.tr[lang] = out; v.trFor[lang] = text;
          // The finished line: this is its translation too, so it isn't translated twice.
          const cues = v.final ? viewCues(v) : [];
          if (cues.length === 1 && cues[0].ja === text && !cues[0].tr[lang]) { cues[0].tr[lang] = out; onTranslated(cues[0], lang); }
          if (S.view === v) tick(true);
        }
        liveTr(L);
      }, () => {
        q.busy = false; q.fails++; q.failAt = performance.now();
        if (S.live === L) liveTr(L);
      });
    }
  }
  function heardBefore(s, e, text) {
    const norm = (x) => String(x).replace(/[\s　。、，,.！？!?「」『』…〜ー]/g, '');
    const k = norm(text);
    if (!k) return true;
    let near = '';
    for (const c of S.cues) { if (c.e < s - 4) continue; if (c.s > e + 4) break; near += norm(c.ja); }
    return near.includes(k) || (k.length >= 6 && near.includes(k.slice(0, Math.ceil(k.length * 0.6))));
  }
  function interimStart(L) {
    const first = L.res && L.res[(L.interimIdx || [])[0]];
    const from = first ? (first.shown ? first.t1 : first.t0) : null;
    return from == null ? P.time() : from;
  }
  function commitInterim(L) {
    commitCarry(L);
    const text = L.interim;
    if (!text) return;
    const from = interimStart(L);
    for (const i of L.interimIdx || []) { const info = L.res[i]; if (info) { info.shown = info.full; info.t1 = null; } }
    L.interim = ''; L.interimIdx = [];
    commitLive(L, text, from, P.time(), L.interimVt);
    tick(true);
  }
  function commitCarry(L) {
    const c = L.carry;
    if (!c) return;
    L.carry = null;
    commitLive(L, c.text, c.from, P.time(), c.vt);
    tick(true);
  }
  function chromeError(L, rec, ev) {
    if (S.live !== L || L.rec !== rec) return;
    const err = (ev && ev.error) || 'unknown';
    if (err === 'no-speech' || err === 'aborted') return;           // the session ends and starts again
    if (err === 'network' && L.gotWords && ++L.netErrors <= 3) return;   // a short break in the connection
    L.fatal = err;
  }
  function chromeEnd(L, rec) {
    if (L.rec !== rec) return;
    L.rec = null;
    if (S.live !== L || L.engine !== 'chrome') return;
    if (L.interim) {
      // Unfinished words: while the video plays they begin the next session's first line (see chromeResult).
      if (P.paused() || L.fatal) commitInterim(L);
      else { const text = L.interim, from = interimStart(L); L.interim = ''; L.interimIdx = []; L.carry = { text, from, at: performance.now(), vt: L.interimVt }; }
    }
    if (L.fatal) { toWhisper(L, L.fatal); return; }
    if (!L.started && ++L.noStart >= 3) { toWhisper(L, 'no-start'); return; }
    // While the video is paused, start again only when it plays (see tick).
    if (P.paused()) { L.waitPlay = true; return; }
    const now = performance.now();
    L.restarts = L.restarts.filter((x) => now - x < 20000);
    L.restarts.push(now);
    if (L.restarts.length >= 8 && now - L.lastWords > 20000) { toWhisper(L, 'restarts'); return; }
    setTimeout(() => chromeRun(L), L.restarts.length > 3 ? 400 : 20);
  }
  function chromeWatch(L) {
    if (S.live !== L || L.engine !== 'chrome') return;
    const now = performance.now(), playing = !P.paused();
    // Known quirks of Chrome's recognition: it sometimes doesn't start, and sometimes never sends a line's
    // last words.
    if (L.waitPlay) { if (playing) resumeChrome(L); return; }
    if (L.rec && !L.started && now - L.runAt > 6000) { try { L.rec.abort(); } catch (e) { /* ignore */ } return; }
    if (L.interim && playing && now - L.interimAt > 2000) commitInterim(L);
    if (L.carry && (now - L.carry.at > 2500 || !playing)) commitCarry(L);
  }
  function resumeChrome(L) { if (L.waitPlay && !L.rec && L.engine === 'chrome') chromeRun(L); }
  function stopChrome(L, keepWords) {
    clearInterval(L.watch); L.watch = null;
    if (keepWords) commitInterim(L);
    L.interim = ''; L.interimIdx = []; L.waitPlay = false; L.carry = null;
    for (const q of Object.values(L.trq || {})) { clearTimeout(q.timer); q.timer = null; }
    const rec = L.rec;
    L.rec = null;
    if (rec) {
      rec.onresult = rec.onerror = rec.onend = rec.onstart = rec.onaudiostart = null;
      try { rec.abort(); } catch (e) { /* ignore */ }
    }
  }
  async function toWhisper(L, why) {
    if (S.live !== L || L.engine !== 'chrome') return;
    stopChrome(L, true);
    L.engine = null;
    const name = speechName().replace(/^./, (c) => c.toUpperCase());
    toast(L.gotWords ? name + ' stopped working, so the AI model on this device is listening now.'
      : name + ' isn\'t available here, so the AI model on this device is listening instead.');
    await startWhisperLive(L);
    if (S.live === L) { renderJaOptions(); tick(true); }
  }
  function onLiveBlock(L, pcm) {
    if (S.live !== L || L.sess !== S.sess) return;
    const dur = pcm.length / SR;
    let e = 0;
    for (let i = 0; i < pcm.length; i++) e += pcm[i] * pcm[i];
    e = Math.sqrt(e / pcm.length);
    L.loud = Math.max(e, L.loud * 0.995);
    if (P.paused()) { if (L.cur) flushLive(L); return; }
    const rate = P.rate();
    const startT = P.time() - dur * rate;
    if (L.cur) {
      const expected = L.cur.start + (L.cur.n / SR) * L.cur.rate;
      if (Math.abs(startT - expected) > 1.5 || rate !== L.cur.rate) flushLive(L);
    }
    if (!L.cur) L.cur = { start: Math.max(0, startT), rate, parts: [], n: 0, quiet: 0, peak: 0 };
    const c = L.cur;
    c.parts.push(pcm); c.n += pcm.length; c.peak = Math.max(c.peak, e);
    c.quiet = e < Math.max(0.004, L.loud * 0.12) ? c.quiet + dur : 0;
    const len = c.n / SR;
    if ((len >= 5 && c.quiet >= 0.35) || len >= 18) flushLive(L);
  }
  function flushLive(L) {
    const c = L.cur;
    L.cur = null;
    if (!c || c.n < SR * 0.8 || c.peak < Math.max(0.004, L.loud * 0.12)) return;
    const s = c.start, e = c.start + (c.n / SR) * c.rate;
    if (coveredRatio(s, e) > 0.7) return;               // already captioned (for example after going back)
    const audio = new Float32Array(c.n);
    let at = 0;
    for (const p of c.parts) { audio.set(p, at); at += p.length; }
    L.pending++;
    const model = L.model;
    const sess = L.sess;
    const id = startJob(getAsrWorker(), { type: 'asr', audio, model: model.id, device: model.device, dtype: model.dtype, win: [25, 29.5], offset: s, rate: c.rate }, (m) => {
      if (sess !== S.sess) { endJob(id); return; }
      if (m.type === 'progress') { setProgress(m.total ? m.loaded / m.total : 0, 'Downloading the speech model: ' + mb(m.loaded) + (m.total ? ' of ' + mb(m.total) : '')); }
      else if (m.type === 'loaded') { if (!L.loaded) { L.loaded = true; setProgress(null); } }
      else if (m.type === 'asr-part') {
        // The lines arrive after their words were said: they show on the video from now (see liveIndex).
        const top = cueSeq;
        addSegments(m.segs, { from: s, to: e });
        const ids = S.cues.filter((c) => c.id > top).map((c) => c.id);
        if (ids.length && S.live === L) { L.last = { ids, at: P.time() }; tick(true); }
      }
      else if (m.type === 'asr-done' || m.type === 'error') {
        endJob(id); L.pending--;
        if (m.type === 'error') {
          if (m.code === 'lib') toast('The speech engine could not be downloaded. Check the connection.');
          else if (model.device === 'webgpu' && wasmVersion(model)) { L.model = wasmVersion(model); DEV.webgpu = false; modelSelectSig = ''; }
          else toast('The speech model stopped with an error.');
        }
        if (S.live === L) setStatus('Listening… ' + nLines(S.cues.length) + ' so far' + (L.pending > 1 ? ' (catching up)' : '') + '.');
        scheduleSave();
      }
    }, [audio.buffer]);
  }
  function coveredRatio(a, b) {
    if (b <= a) return 1;
    let cov = 0;
    for (const c of S.cues) { if (c.e <= a) continue; if (c.s >= b) break; cov += Math.min(b, c.e) - Math.max(a, c.s); }
    return cov / (b - a);
  }

  /* ---------- YouTube's own captions ---------- */
  // YouTube doesn't let other pages read a video's captions or sound, but its player can draw its own
  // Japanese captions. They are on while this page has no captions to show (on a phone that is often all
  // there is), and off once it has some or is listening, so the two don't cover each other.
  function ytCcLoaded() {
    try { const o = P.yt.getOptions && P.yt.getOptions(); return !!(o && o.indexOf('captions') >= 0); } catch (e) { return false; }
  }
  function setYtCaptions() {
    if (P.kind !== 'yt' || !P.yt || !P.ytReady) return;
    const want = !S.cues.length && !S.live;
    if (P.ytCc === want) return;
    P.ytCc = want;
    try {
      if (want) P.yt.loadModule('captions');
      else if (ytCcLoaded()) P.yt.unloadModule('captions');
    } catch (e) { /* this player doesn't offer it */ }
  }
  // The player loads its captions again for each video (cc_load_policy): keep them off while this page shows its own.
  function onYtApiChange() {
    if (P.ytCc === false && ytCcLoaded()) { try { P.yt.unloadModule('captions'); } catch (e) { /* ignore */ } }
  }

  /* ---------- subtitle files and pasted transcripts ---------- */
  function parseClock(t) {
    const m = String(t).trim().replace(',', '.').match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
    if (!m) return NaN;
    return (Number(m[1]) || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }
  function parseSubs(text) {
    text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const out = [], untimed = [];
    if (/-->/.test(text)) {
      for (const block of text.split(/\n\s*\n/)) {
        const lines = block.split('\n');
        const i = lines.findIndex((l) => l.includes('-->'));
        if (i < 0) continue;
        const [a, b] = lines[i].split('-->');
        const s = parseClock(a), e = parseClock(String(b || '').trim().split(/\s+/)[0]);
        const t = lines.slice(i + 1).join(' ').replace(/<[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
        if (t && isFinite(s) && isFinite(e)) out.push({ s, e: Math.max(e, s + 0.3), text: t });
      }
    } else {
      const RE_T = /^(?:\d{1,2}:)?\d{1,2}:\d{2}$/;
      const RE_TS = /^((?:\d{1,2}:)?\d{1,2}:\d{2})\s+(.+)$/;
      const RE_LABEL = /^\d+\s*(秒|分|時間|seconds?|minutes?|hours?)(\s*\d+\s*(秒|分|seconds?|minutes?))*$/i;
      let cur = null;
      for (const raw of text.split('\n')) {
        const l = raw.trim();
        if (!l || RE_LABEL.test(l)) continue;
        let m;
        if (RE_T.test(l)) { cur = { s: parseClock(l), parts: [] }; out.push(cur); continue; }
        if ((m = l.match(RE_TS))) { cur = { s: parseClock(m[1]), parts: [m[2]] }; out.push(cur); continue; }
        if (cur) cur.parts.push(l); else untimed.push(l);
      }
      for (let i = 0; i < out.length; i++) {
        const c = out[i];
        c.text = c.parts.join(' ').trim();
        delete c.parts;
        const next = out[i + 1];
        const say = clamp(c.text.length * 0.4, 4, 12);
        c.e = next ? Math.max(c.s + 0.5, Math.min(next.s, c.s + say)) : c.s + clamp(c.text.length * 0.18, 1.5, 8);
      }
      for (let i = out.length - 1; i >= 0; i--) if (!out[i].text) out.splice(i, 1);
    }
    out.sort((a, b) => a.s - b.s);
    return { cues: out, untimed };
  }
  function useSubtitleText(text, origin, label) {
    const { cues, untimed } = parseSubs(text);
    if (!cues.length) {
      toast(untimed.length ? 'These lines have no times, so they can\'t follow the video. Copy them with their times.' : 'No captions found in that text.');
      return false;
    }
    if (S.cues.length && !confirm('Replace the captions you have now?')) return false;
    stopAsr(true);
    setCues(cues, origin);
    setBadge(label);
    setStatus('Loaded ' + nLines(S.cues.length) + (origin === 'paste' ? ' from the pasted transcript.' : ' from the subtitle file.'));
    return true;
  }
  function loadSubtitleFile(file) {
    const r = new FileReader();
    r.onload = () => useSubtitleText(String(r.result || ''), 'file', 'Subtitle file');
    r.onerror = () => toast('That file could not be read.');
    r.readAsText(file);
  }

  /* ---------- cues ---------- */
  const MAXC = 32;
  function normJa(t) {
    return String(t || '').replace(/\s+/g, ' ').trim().replace(/([^\x00-\x7F]) (?=[^\x00-\x7F])/g, '$1　');
  }
  function splitText(text) {
    if (text.length <= MAXC) return [text];
    let parts = text.match(/[^。！？!?]+[。！？!?]*[」』）)]*|[。！？!?]+/g) || [text];
    parts = parts.map((p) => p.trim()).filter(Boolean);
    const merged = [];
    for (const p of parts) {
      if (merged.length && (p.length < 5 || merged[merged.length - 1].length < 5) && merged[merged.length - 1].length + p.length <= MAXC) merged[merged.length - 1] += p;
      else merged.push(p);
    }
    const out = [];
    for (const p of merged) out.push(...halve(p));
    return out;
  }
  function halve(p, max) {
    if (jaLen(p) <= (max || MAXC)) return [p];
    const b = bestBreak(p);
    return [...halve(p.slice(0, b).trim(), max), ...halve(p.slice(b).trim(), max)];
  }
  // Where a Japanese line splits best: after a comma or a particle, near the middle.
  function bestBreak(p) {
    const mid = p.length / 2;
    let best = -1, bestScore = Infinity;
    for (let i = 4; i < p.length - 4; i++) {
      const ch = p[i - 1], nx = p[i];
      let pen;
      if (/[、，,　 ]/.test(ch)) pen = 0;
      else if (/[はがをにでともへ]/.test(ch) && /[一-鿿ァ-ヶ]/.test(nx)) pen = 4;
      else if (/[てたけどからので]/.test(ch) && /[一-鿿ァ-ヶ]/.test(nx)) pen = 6;
      else if (/[ぁ-ゖ]/.test(ch) && /[一-鿿ァ-ヶ]/.test(nx)) pen = 10;
      else continue;
      const score = pen + Math.abs(i - mid) * 0.6;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    return best < 0 ? Math.max(1, Math.round(mid)) : best;
  }
  // Characters as subtitle guides count them: full-width ones 1, half-width ones ½.
  function jaLen(t) {
    let n = 0;
    for (const ch of String(t || '').replace(/\s+/g, '')) n += /[\x21-\x7e｡-ﾟ]/.test(ch) ? 0.5 : 1;
    return n;
  }
  function splitSeg(g) {
    const text = applyGloss(normJa(g.text));
    const pieces = splitText(text).filter(Boolean);
    if (pieces.length <= 1) return [{ s: g.s, e: g.e, text }];
    const total = pieces.reduce((a, p) => a + p.length, 0);
    const out = [];
    let t = g.s;
    for (const p of pieces) {
      const d = (g.e - g.s) * (p.length / total);
      out.push({ s: t, e: t + d, text: p });
      t += d;
    }
    return out;
  }
  function fixOverlaps() {
    const c = S.cues;
    for (let i = 0; i < c.length - 1; i++) if (c[i].e > c[i + 1].s) c[i].e = Math.max(c[i].s + 0.2, c[i + 1].s);
  }
  function addSegments(segs, range) {
    const fresh = [];
    for (const g of segs || []) for (const p of splitSeg(g)) if (p.text) fresh.push(makeCue(p.s, p.e, p.text));
    if (!fresh.length) return;
    if (range) S.cues = S.cues.filter((c) => c.e <= range.from + 0.1 || c.s >= range.to - 0.1);
    S.cues = S.cues.concat(fresh).sort((a, b) => a.s - b.s);
    fixOverlaps();
    cuesChanged();
  }
  function setCues(list, origin) {
    S.cues = [];
    for (const g of list) for (const p of splitSeg(g)) if (p.text) S.cues.push(makeCue(p.s, p.e, p.text, g.tr ? Object.assign({}, g.tr) : null));
    S.cues.sort((a, b) => a.s - b.s);
    fixOverlaps();
    S.origin = origin || S.origin;
    S.asrStopped = 0;
    cuesChanged(true);
    scheduleSave(true);
  }
  function findCue(t) {
    const c = S.cues;
    let lo = 0, hi = c.length - 1, at = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (c[mid].s <= t + 0.05) { at = mid; lo = mid + 1; } else hi = mid - 1; }
    if (at < 0) return -1;
    const cue = c[at], next = c[at + 1];
    const hold = next ? Math.min(1.2, Math.max(0, next.s - cue.e)) : 1.2;
    return t <= cue.e + hold ? at : -1;
  }
  // While the AI model listens, its lines arrive a few seconds after their words were said, when the video
  // is already past them. So each one shows from the moment it arrives, for as long as it takes to read, and
  // the last one stays a little longer if nothing new is said. Going back shows lines at their own times.
  function liveIndex(t) {
    const L = S.live, last = L && L.last;
    if (!last || t < last.at - 1) return null;
    const rate = P.rate() || 1;
    let end = last.at, found = null;
    for (const id of last.ids) {
      const i = S.cues.findIndex((c) => c.id === id);
      if (i < 0) continue;
      found = i;
      end += Math.max(1.8, S.cues[i].ja.length * 0.16) * rate;
      if (t < end) return i;
    }
    return found != null && t < end + 6 * rate ? found : null;
  }

  let cuesTimer = null;
  function cuesChanged(now) {
    S.active = -1;
    const run = () => {
      cuesTimer = null;
      renderCues();
      tick(true);
      $('#ja-clear').hidden = !S.cues.length;
      $('#export-btn').disabled = !S.cues.length;
      if (S.cues.length && settings.furi) ensureFurigana();
      kickTranslations();
      syncTextTrack();
      setYtCaptions();
    };
    if (now) { clearTimeout(cuesTimer); run(); }
    else if (!cuesTimer) cuesTimer = setTimeout(run, 120);
  }

  /* ---------- furigana ---------- */
  const RE_KANJI = /[一-鿿㐀-䶿々〆ヶ]/;
  const FIXED = { 一人: 'ひとり', 二人: 'ふたり', 一つ: 'ひとつ', 二つ: 'ふたつ', 三つ: 'みっつ', 四つ: 'よっつ', 五つ: 'いつつ', 六つ: 'むっつ', 七つ: 'ななつ', 八つ: 'やっつ', 九つ: 'ここのつ', 二十歳: 'はたち', 一日中: 'いちにちじゅう', 今日: 'きょう', 明日: 'あした', 昨日: 'きのう' };
  const RE_FIXED = new RegExp('(' + Object.keys(FIXED).sort((a, b) => b.length - a.length).join('|') + ')');
  const furi = { tokenizer: null, promise: null };
  function loadTokenizer() {
    if (furi.promise) return furi.promise;
    furi.promise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'vendor/kuromoji/kuromoji.js';
      s.onerror = () => resolve(false);
      s.onload = () => {
        try { window.kuromoji.builder({ dicPath: 'vendor/kuromoji/dict/' }).build((err, tk) => { furi.tokenizer = err ? null : tk; resolve(!err && !!tk); }); }
        catch (e) { resolve(false); }
      };
      document.head.appendChild(s);
    });
    return furi.promise;
  }
  function ensureFurigana() {
    if (furi.tokenizer) return;
    loadTokenizer().then((ok) => { if (ok) { S.cues.forEach((c) => { c._segs = null; }); redrawJa(); } });
  }
  function alignReading(surface, reading) {
    const runs = surface.match(/[一-鿿㐀-䶿々〆ヶ]+|[^一-鿿㐀-䶿々〆ヶ]+/g) || [];
    const isKanji = (r) => RE_KANJI.test(r[0]);
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = reading.match(new RegExp('^' + runs.map((r) => (isKanji(r) ? '(.+)' : esc(toHira(r)))).join('') + '$'));
    if (!m) return [{ t: surface, r: reading }];
    let g = 1;
    return runs.map((r) => ({ t: r, r: isKanji(r) ? m[g++] : '' }));
  }
  function segsFor(text) {
    const segs = [];
    for (const chunk of text.split(RE_FIXED)) {
      if (!chunk) continue;
      if (FIXED[chunk]) { segs.push(...alignReading(chunk, FIXED[chunk])); continue; }
      let pos = 0;
      for (const tk of furi.tokenizer.tokenize(chunk)) {
        const at = chunk.indexOf(tk.surface_form, pos);
        if (at < 0) continue;
        if (at > pos) segs.push({ t: chunk.slice(pos, at), r: '' });
        const rd = tk.reading && tk.reading !== '*' ? toHira(tk.reading) : '';
        if (rd && RE_KANJI.test(tk.surface_form)) segs.push(...alignReading(tk.surface_form, rd));
        else segs.push({ t: tk.surface_form, r: '' });
        pos = at + tk.surface_form.length;
      }
      if (pos < chunk.length) segs.push({ t: chunk.slice(pos), r: '' });
    }
    return segs;
  }
  function fillJa(node, cue) {
    node.textContent = '';
    if (settings.furi && furi.tokenizer) {
      if (cue._segs === undefined || cue._segs === null || cue._segsFor !== cue.ja) {
        try { cue._segs = segsFor(cue.ja); cue._segsFor = cue.ja; } catch (e) { cue._segs = false; }
      }
      if (cue._segs) {
        for (const s of cue._segs) {
          if (s.r) { const rb = el('ruby'); rb.append(s.t); rb.appendChild(el('rt', null, s.r)); node.appendChild(rb); }
          else node.append(s.t);
        }
        return;
      }
    }
    node.textContent = cue.ja;
  }
  function wordsOf(text) {
    if (!furi.tokenizer) return [];
    const out = [];
    for (const tk of furi.tokenizer.tokenize(text)) {
      const pos = tk.pos, d1 = tk.pos_detail_1;
      if (!/^(名詞|動詞|形容詞|副詞|連体詞|感動詞)$/.test(pos)) continue;
      if (/^(非自立|数|接尾|代名詞)$/.test(d1)) continue;
      const base = tk.basic_form && tk.basic_form !== '*' ? tk.basic_form : tk.surface_form;
      if (!/[぀-ヿ一-鿿]/.test(base) || base.length < 1 || /^[ぁ-ゖ]$/.test(base)) continue;
      if (!out.includes(base)) out.push(base);
    }
    return out;
  }

  /* ---------- drawing the captions ---------- */
  function placeCaptions() {
    const stage = $('#stage'), cap = $('#cap');
    const fs = stage.classList.contains('fs');
    const over = fs || settings.pos === 'over';
    stage.classList.toggle('over', over);
    if (over && cap.parentNode !== $('#player-box')) $('#player-box').appendChild(cap);
    if (!over && cap.parentNode !== stage) stage.insertBefore(cap, $('#stage-tools'));
    $('#pos-btn').textContent = settings.pos === 'over' ? 'Under video' : 'On video';
    $('#pos-btn').hidden = fs;
    stage.style.setProperty('--cap-size', String(settings.size));
    stage.style.setProperty('--cap-lines', String((settings.showJa ? (S.live ? 2 : 1) : 0) + settings.langs.length));
    $('#furi-btn').setAttribute('aria-pressed', String(!!settings.furi));
    $('#ja-btn').setAttribute('aria-pressed', String(!!settings.showJa));
    $('#fs-btn').textContent = fs ? 'Exit full screen' : 'Full screen';
  }
  // One translated line; while a language is still being worked on (or new lines keep coming while listening)
  // its missing lines show "…", otherwise nothing.
  function trLine(cls, cue, lang, withTag) {
    const L = LANG[lang] || {};
    const t = cue.tr && cue.tr[lang];
    const st = TR[lang];
    const busy = st && !st.failed.has(cue.id) && (st.state === 'working' || st.state === 'loading' || (!!S.live && /^(idle|done)$/.test(st.state)));
    if (!t && !busy) return null;
    const p = el('p', { class: cls + (t ? '' : ' pending'), lang, dir: L.rtl ? 'rtl' : null });
    if (withTag) p.appendChild(el('b', { class: 'tag', lang: 'und' }, tagOf(lang)));
    p.append(t || '…');
    return p;
  }
  // The live view's translated line (see liveView): "…" until the first translation of its words arrives.
  function viewTrLine(cls, v, lang, withTag) {
    const L = LANG[lang] || {};
    let t = viewText(v, lang);
    const st = TR[lang];
    if (!t && !(st && !/^(error|quota|click)$/.test(st.state))) return null;
    if (t.length > 160) t = '…' + t.slice(-150).replace(/^\S*\s(?=\S)/, '');
    const p = el('p', { class: cls + (t ? '' : ' pending'), lang, dir: L.rtl ? 'rtl' : null });
    if (withTag) p.appendChild(el('b', { class: 'tag', lang: 'und' }, tagOf(lang)));
    p.append(t || '…');
    return p;
  }
  // A long stretch of speech without a pause: the caption keeps its last words.
  function viewJa(v) {
    if (!v._ja || v._ja.src !== v.ja) v._ja = { src: v.ja, ja: v.ja.length > 64 ? '…' + v.ja.slice(-60) : v.ja };
    return v._ja;
  }
  function drawCap() {
    const cap = $('#cap');
    const v = S.view;
    const cue = v ? null : S.cues[S.active];
    const many = settings.langs.length > 1;
    cap.textContent = '';
    cap.classList.toggle('blank', !v && !cue);
    if (v) {
      if (settings.showJa) { const p = el('p', { class: 'cap-ja', lang: 'ja' }); fillJa(p, viewJa(v)); cap.appendChild(p); }
      for (const lang of settings.langs) { const p = viewTrLine('cap-tr', v, lang, many); if (p) cap.appendChild(p); }
    } else if (cue && S.quiz && S.quiz.id === cue.id && !S.quiz.shown) {
      cap.appendChild(el('p', { class: 'cap-quiz' }, S.quiz.mode === 'dict' ? 'Listen, then type what you hear' : 'Listen, then say it the same way'));
    } else if (cue) {
      if (settings.showJa) { const p = el('p', { class: 'cap-ja', lang: 'ja' }); fillJa(p, cue); cap.appendChild(p); }
      for (const lang of settings.langs) { const p = trLine('cap-tr', cue, lang, many); if (p) cap.appendChild(p); }
    }
    drawLiveRow();
  }
  // The transcript's last row while words are being said: the same words as the caption, as they come.
  let liveRow = null;
  function drawLiveRow() {
    const list = $('#cues');
    const v = S.view && !S.view.final ? S.view : null;
    if (!v) {
      if (liveRow && liveRow.parentNode) { liveRow.remove(); $('#cues-empty').hidden = !!S.cues.length; }
      return;
    }
    if (!liveRow) {
      liveRow = el('li', { class: 'cue live-row now' });
      liveRow.append(el('span', { class: 'cue-time live-now' }, 'Now'), el('div', { class: 'cue-body' }));
    }
    const body = liveRow.lastChild;
    body.textContent = '';
    const ja = el('p', { class: 'cue-ja', lang: 'ja' });
    fillJa(ja, v);
    body.appendChild(ja);
    for (const lang of settings.langs) { const p = viewTrLine('cue-tr', v, lang, true); if (p) body.appendChild(p); }
    if (list.lastChild !== liveRow) list.appendChild(liveRow);
    $('#cues-empty').hidden = true;
    if (settings.follow && Date.now() > S.followHoldUntil && list.scrollHeight > list.clientHeight) list.scrollTop = list.scrollHeight;
  }

  // The transcript list: one row per line, reused between redraws.
  const liById = new Map();
  function cueRow(cue) {
    const li = el('li', { class: 'cue', 'data-id': String(cue.id) });
    const time = el('button', { class: 'cue-time', type: 'button', 'aria-label': 'Play from ' + fmtTime(cue.s) }, fmtTime(cue.s));
    const body = el('div', { class: 'cue-body' });
    const look = el('button', { class: 'cue-look', type: 'button', 'aria-label': 'Look up the words in this line', title: 'Look up words' });
    look.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/></svg>';
    const star = el('button', { class: 'cue-save', type: 'button', 'aria-label': 'Save this line for practice', 'aria-pressed': 'false', title: 'Save this line (S)' });
    star.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/></svg>';
    const tools = el('div', { class: 'cue-tools' });
    tools.append(star, look);
    li.append(time, body, tools);
    fillRow(li, cue);
    return li;
  }
  function fillRow(li, cue) {
    const body = li.querySelector('.cue-body');
    const editing = E.on && E.sel === cue.id;
    const star = li.querySelector('.cue-save');
    if (star) star.setAttribute('aria-pressed', String(isSaved(cue)));
    li.classList.toggle('quiz-hidden', !!(S.quiz && S.quiz.id === cue.id && !S.quiz.shown));
    if (editing && li._editFor === cue.id && li._edLangs === settings.langs.join()) { syncEditor(li, cue); li._ja = cue.ja; li._sig = trSig(cue); return; }
    li._editFor = editing ? cue.id : null;
    li.classList.toggle('editing', editing);
    body.textContent = '';
    if (editing) { body.appendChild(buildEditor(cue)); li._edLangs = settings.langs.join(); }
    else {
      const ja = el('p', { class: 'cue-ja', lang: 'ja' });
      fillJa(ja, cue);
      if (!cue.ja) ja.appendChild(el('span', { class: 'cue-empty', lang: 'en' }, 'Empty line'));
      body.appendChild(ja);
      for (const lang of settings.langs) { const p = trLine('cue-tr', cue, lang, true); if (p) body.appendChild(p); }
      if (E.on) body.appendChild(metaLine(cue));
    }
    li._ja = cue.ja; li._sig = trSig(cue);
  }
  const trSig = (cue) => settings.langs.map((l) => l + ':' + ((cue.tr && cue.tr[l]) || '') + ':' + (TR[l] ? TR[l].state : '')).join('|') + '|' + settings.furi + !!furi.tokenizer
    + (E.on ? '|E' + (E.sel === cue.id ? 'S' : '') + cue.s.toFixed(2) + '-' + cue.e.toFixed(2) + (ISSUES.get(cue.id) || '') : '')
    + (isSaved(cue) ? '|*' : '') + (S.quiz && S.quiz.id === cue.id && !S.quiz.shown ? '|Q' : '');
  function renderCues() {
    const list = $('#cues');
    const seen = new Set();
    if (E.on) computeIssues();
    const rows = S.cues.map((cue) => {
      seen.add(cue.id);
      let li = liById.get(cue.id);
      if (!li) { li = cueRow(cue); liById.set(cue.id, li); }
      else if (li._ja !== cue.ja || li._sig !== trSig(cue)) fillRow(li, cue);
      li.querySelector('.cue-time').textContent = E.on ? fmtClock(cue.s) : fmtTime(cue.s);
      return li;
    });
    for (const id of Array.from(liById.keys())) if (!seen.has(id)) liById.delete(id);
    // Only move rows when lines were added, removed or reordered, so a box being typed in keeps its focus.
    const kids = Array.from(list.children).filter((n) => n !== liveRow);
    if (kids.length !== rows.length || rows.some((r, i) => r !== kids[i])) list.replaceChildren(...rows);
    $('#cues-empty').hidden = !!S.cues.length;
    markActive(true);
    drawLiveRow();
  }
  function redrawJa() {
    for (const cue of S.cues) { const li = liById.get(cue.id); if (li) fillRow(li, cue); }
    drawCap();
  }
  function redrawCue(cue) {
    const li = liById.get(cue.id);
    if (li && li._sig !== trSig(cue)) fillRow(li, cue);
    if (S.cues[S.active] === cue) drawCap();
  }
  function markActive(force) {
    const list = $('#cues');
    const prev = list.querySelector('.cue.now:not(.live-row)');
    const cue = S.cues[S.active];
    const li = cue ? liById.get(cue.id) : null;
    if (prev && prev !== li) prev.classList.remove('now');
    if (!li) return;
    if (!li.classList.contains('now') || force) {
      li.classList.add('now');
      if (settings.follow && Date.now() > S.followHoldUntil && list.scrollHeight > list.clientHeight) {
        const top = li.offsetTop - list.clientHeight * 0.3;
        list.scrollTo({ top: Math.max(0, top), behavior: force ? 'auto' : 'smooth' });
      }
    }
  }

  function tick(force) {
    if (!P.kind) return;
    const t = P.time();
    if (S.playUntil != null && t >= S.playUntil) {
      S.playUntil = null; P.pause();
      if (S.restoreRate) { P.setRate(S.restoreRate); S.restoreRate = null; }
    }
    studyTick(t);
    const L = S.live;
    if (L && L.waitPlay && !P.paused()) resumeChrome(L);
    // Listening with Chrome: the words being said (see liveView). With the AI model: the lines as they arrive.
    const v = L ? liveView(L, t) : null;
    let i;
    if (v) i = v.ids.length ? S.cues.findIndex((c) => c.id === v.ids[0]) : -1;
    else {
      const li = L && L.engine === 'whisper' ? liveIndex(t) : null;
      i = li != null ? li : findCue(t);
    }
    if (i !== S.active || v !== S.view || force) {
      S.active = i; S.view = v;
      drawCap();
      markActive(false);
    }
  }
  setInterval(() => { if (P.kind && !document.hidden) tick(false); }, 90);

  /* ---------- the <video> element's own subtitle track (for the phone's full screen player) ---------- */
  let track = null, trackTimer = null;
  function syncTextTrack() {
    clearTimeout(trackTimer);
    trackTimer = setTimeout(() => {
      const v = $('#video');
      if (!window.VTTCue || !v.addTextTrack) return;
      if (!track) { track = v.addTextTrack('subtitles', 'Captions', 'ja'); track.mode = 'hidden'; }
      while (track.cues && track.cues.length) track.removeCue(track.cues[0]);
      if (P.kind !== 'video') return;
      for (const c of S.cues) {
        const lines = [];
        if (settings.showJa) lines.push(c.ja);
        for (const l of settings.langs) if (c.tr && c.tr[l]) lines.push(c.tr[l]);
        if (lines.length) try { track.addCue(new VTTCue(c.s, Math.max(c.e, c.s + 0.3), lines.join('\n'))); } catch (e) { /* ignore */ }
      }
    }, 600);
  }
  function nativeFullscreen(on) { if (track) track.mode = on ? 'showing' : 'hidden'; }

  /* ---------- translation ---------- */
  const TR = {};       // lang -> { engine, state, msg, stop, failed:Set, running }
  function trState(lang) {
    if (!TR[lang]) TR[lang] = { engine: '', state: 'idle', msg: '', stop: false, failed: new Set(), running: false, again: false };
    return TR[lang];
  }
  const hasBuiltin = () => 'Translator' in self;
  async function builtinAvailability(lang) {
    if (!hasBuiltin()) return 'unavailable';
    try { return await self.Translator.availability({ sourceLanguage: 'ja', targetLanguage: lang }); } catch (e) { return 'unavailable'; }
  }
  async function pickEngine(lang) {
    const want = settings.engine;
    if (want === 'online' || want === 'local') return want;
    const av = await builtinAvailability(lang);
    if (av !== 'unavailable') return 'builtin';
    return want === 'builtin' ? 'none' : 'online';
  }
  function engineName(e) { return { builtin: 'Chrome built-in', online: 'MyMemory (online)', local: 'On this device', none: '' }[e] || ''; }

  function nextTodo(lang, st) {
    const c = S.cues;
    if (!c.length) return null;
    const start = Math.max(0, S.active >= 0 ? S.active : findNear(P.time()));
    for (let k = 0; k < c.length; k++) {
      const cue = c[(start + k) % c.length];
      if (cue.ja && !(cue.tr && cue.tr[lang]) && !st.failed.has(cue.id)) return cue;
    }
    return null;
  }
  function findNear(t) {
    const c = S.cues;
    for (let i = 0; i < c.length; i++) if (c[i].e >= t) return i;
    return 0;
  }
  function countDone(lang) { let n = 0; for (const c of S.cues) if (c.tr && c.tr[lang]) n++; return n; }

  function kickTranslations() {
    for (const lang of settings.langs) runLang(lang);
    renderTrStatus();
  }

  async function runLang(lang, fromClick) {
    const st = trState(lang);
    if (st.running) { st.again = true; return; }
    if (!S.cues.length || !settings.langs.includes(lang)) return;
    if (!nextTodo(lang, st)) { st.state = 'done'; renderTrStatus(); return; }
    if (st.state === 'quota' && !fromClick) return;
    if (st.state === 'click' && !fromClick) return;
    st.running = true; st.stop = false;
    const sess = S.sess;
    try {
      do {
        st.again = false;
        const engine = await pickEngine(lang);
        st.engine = engine;
        if (engine === 'none') { st.state = 'error'; st.msg = 'Chrome\'s built-in translator doesn\'t offer this language here. Choose another translator.'; break; }
        if (engine === 'builtin') await loopBuiltin(lang, st, sess, fromClick);
        else if (engine === 'online') await loopOnline(lang, st, sess);
        else if (engine === 'local') await loopLocal(lang, st, sess);
        fromClick = false;
      } while (st.again && !st.stop && sess === S.sess && settings.langs.includes(lang) && st.state !== 'quota' && st.state !== 'click' && st.state !== 'error');
    } finally {
      st.running = false;
      if (st.state === 'working' || st.state === 'loading') st.state = nextTodo(lang, st) ? 'idle' : 'done';
      renderTrStatus();
      redrawTr(lang);
    }
  }
  function active(lang, st, sess, engine) { return !st.stop && sess === S.sess && settings.langs.includes(lang) && st.engine === engine && settings.engine === st.want; }
  // "light, light, light, light" -> "light, light": a translator stuck on one word.
  const tidy = (t) => String(t || '').replace(/(\S+?)([,，、]?\s*\1){3,}/gu, '$1$2').replace(/\s+/g, ' ').trim();
  function onTranslated(cue, lang) {
    if (cue.tr[lang]) cue.tr[lang] = applyGloss(tidy(cue.tr[lang]));
    if (isSaved(cue)) updateSaved(cue);
    redrawCue(cue);
    renderTrStatusSoon();
    scheduleSave();
    syncTextTrack();
  }
  function redrawTr(lang) {
    for (const cue of S.cues) redrawCue(cue);
  }

  // Chrome's translator can only start downloading a language during a click or a tap. So each click that
  // leads to captions (opening a video, starting to listen, adding subtitles, choosing a language, and any
  // click once a video is open) gets the chosen languages ready right then, and the translations start by
  // themselves as soon as there are lines.
  const builtinPre = new Map();     // lang -> Promise<Translator|null>
  function primeTranslators(langs) {
    if (!hasBuiltin() || settings.engine === 'online' || settings.engine === 'local') return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    for (const lang of langs || settings.langs) {
      if (builtinPre.has(lang) || !LANG[lang]) continue;
      let p;
      try {
        p = self.Translator.create({
          sourceLanguage: 'ja', targetLanguage: lang,
          monitor(m) {
            m.addEventListener('downloadprogress', (e) => {
              const st = TR[lang];
              if (st && /^(loading|click|idle)$/.test(st.state)) { st.state = 'loading'; st.msg = 'Downloading Chrome\'s translator: ' + Math.round((e.loaded || 0) * 100) + '%'; renderTrStatusSoon(); }
            });
          }
        });
      } catch (e) { continue; }
      builtinPre.set(lang, Promise.resolve(p).then((tr) => {
        const st = TR[lang];
        if (st && st.state === 'click') { st.state = 'idle'; st.msg = ''; runLang(lang); }
        return tr;
      }, (e) => {
        if (!e || e.name !== 'NotSupportedError') builtinPre.delete(lang);   // try again at the next click
        return null;
      }));
    }
  }

  // Chrome's translator: private and fast.
  async function loopBuiltin(lang, st, sess, fromClick) {
    st.want = settings.engine;
    if (!st.translator && builtinPre.has(lang)) {
      st.state = 'loading'; st.msg = st.msg || 'Getting Chrome\'s translator ready…';
      renderTrStatus();
      st.translator = await builtinPre.get(lang);
      if (!active(lang, st, sess, 'builtin')) return;
    }
    if (!st.translator) {
      const av = await builtinAvailability(lang);
      const act = navigator.userActivation ? navigator.userActivation.isActive : !!fromClick;
      if (av !== 'available' && !act) { st.state = 'click'; st.msg = 'Chrome can only download its ' + LANG[lang].e + ' translator after a click: press Start, or click anywhere on this page.'; return; }
      st.state = 'loading'; st.msg = av === 'available' ? '' : 'Downloading Chrome\'s translator…';
      renderTrStatus();
      try {
        st.translator = await self.Translator.create({
          sourceLanguage: 'ja', targetLanguage: lang,
          monitor(m) { m.addEventListener('downloadprogress', (e) => { st.msg = 'Downloading Chrome\'s translator: ' + Math.round((e.loaded || 0) * 100) + '%'; renderTrStatusSoon(); }); }
        });
        builtinPre.set(lang, Promise.resolve(st.translator));
      } catch (e) {
        if (e && e.name === 'NotAllowedError') { st.state = 'click'; st.msg = 'Chrome can only download its ' + LANG[lang].e + ' translator after a click: press Start, or click anywhere on this page.'; return; }
        st.engine = 'online';
        if (settings.engine === 'auto') return loopOnline(lang, st, sess);
        st.state = 'error'; st.msg = 'Chrome\'s translator could not start here.'; return;
      }
    }
    st.state = 'working'; st.msg = '';
    renderTrStatus();
    let cue;
    while (active(lang, st, sess, 'builtin') && (cue = nextTodo(lang, st))) {
      const ja = cue.ja;
      try { const out = String(await st.translator.translate(ja)).trim(); if (cue.ja === ja) cue.tr[lang] = out; }
      catch (e) { st.failed.add(cue.id); }
      onTranslated(cue, lang);
    }
  }

  // MyMemory: free, no key, but it gets the caption text and has a daily limit.
  const decodeEntities = (s) => { const d = new DOMParser().parseFromString('<!doctype html><body>' + s, 'text/html'); return d.body.textContent || ''; };
  async function myMemory(text, lang) {
    const L = LANG[lang];
    const pieces = [];
    let cur = '';
    for (const part of text.match(/[^。！？!?]+[。！？!?]*|[。！？!?]+/g) || [text]) {
      if ((cur + part).length > 150 && cur) { pieces.push(cur); cur = ''; }
      cur += part;
    }
    if (cur) pieces.push(cur);
    const out = [];
    for (const q of pieces) {
      let url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q.slice(0, 160)) + '&langpair=ja|' + encodeURIComponent(L.mm || L.c);
      if (settings.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(settings.email)) url += '&de=' + encodeURIComponent(settings.email);
      const r = await fetch(url, { credentials: 'omit' });
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      const status = Number(j && j.responseStatus);
      const t = (j && j.responseData && j.responseData.translatedText) || '';
      if (r.status === 429 || status === 429 || /MYMEMORY WARNING|USED ALL AVAILABLE FREE/i.test(t)) { const e = new Error('quota'); e.quota = true; throw e; }
      if (!r.ok || status !== 200 || !t) { const e = new Error((j && j.responseDetails) || 'error ' + r.status); e.bad = /INVALID|NOT SUPPORTED|LANGUAGE/i.test(String(j && j.responseDetails)); throw e; }
      out.push(decodeEntities(t).trim());
    }
    return out.join(' ');
  }
  async function loopOnline(lang, st, sess) {
    st.want = settings.engine; st.engine = 'online';
    st.state = 'working'; st.msg = '';
    renderTrStatus();
    let cue, errors = 0;
    while (active(lang, st, sess, 'online') && (cue = nextTodo(lang, st))) {
      try {
        const ja = cue.ja;
        const out = await myMemory(ja, lang);
        if (cue.ja === ja) cue.tr[lang] = out;
        errors = 0;
        onTranslated(cue, lang);
      } catch (e) {
        if (e.quota) { st.state = 'quota'; st.msg = 'MyMemory\'s free limit for today is used up. Try "AI model on this device", add an email below, or come back tomorrow.'; $('#mm-email-row').hidden = false; return; }
        if (e.bad) { st.state = 'error'; st.msg = 'MyMemory doesn\'t translate Japanese into ' + LANG[lang].e + '. Try "AI model on this device".'; return; }
        errors++;
        if (errors >= 3) { st.state = 'error'; st.msg = 'The online translator isn\'t answering. Check the connection and press Retry.'; return; }
        await sleep(1500 * errors);
        continue;
      }
      await sleep(120);
    }
  }

  // Models in this browser: OPUS-MT for English, NLLB-200 for every other language.
  function localModel(lang) {
    if (lang === 'en') return { id: 'Xenova/opus-mt-ja-en', dtype: 'q8', mb: 110 };
    return { id: 'Xenova/nllb-200-distilled-600M', dtype: 'q8', mb: 900, src: 'jpn_Jpan', tgt: LANG[lang].nllb };
  }
  function mtBatch(items, m, onPart, onProgress) {
    return new Promise((resolve, reject) => {
      const w = getMtWorker();
      if (!w) { reject(new Error('worker')); return; }
      const id = startJob(w, { type: 'mt', items, model: m.id, device: 'wasm', dtype: m.dtype, src_lang: m.src, tgt_lang: m.tgt }, (msg) => {
        if (msg.type === 'progress') onProgress(msg);
        else if (msg.type === 'mt-part') onPart(msg);
        else if (msg.type === 'mt-done') { endJob(id); resolve(); }
        else if (msg.type === 'error') { endJob(id); reject(new Error(msg.message)); }
      });
    });
  }
  async function loopLocal(lang, st, sess) {
    st.want = settings.engine; st.engine = 'local';
    const m = localModel(lang);
    st.state = 'loading'; st.msg = 'Starting the translation model…';
    renderTrStatus();
    while (active(lang, st, sess, 'local')) {
      const batch = [];
      const taken = new Set();
      let cue;
      while (batch.length < 4 && (cue = nextTodoExcept(lang, st, taken))) { taken.add(cue.id); batch.push(cue); }
      if (!batch.length) break;
      const byId = new Map(batch.map((c) => [c.id, c]));
      const sent = new Map(batch.map((c) => [c.id, c.ja]));
      try {
        await mtBatch(batch.map((c) => ({ id: c.id, text: c.ja })), m, (msg) => {
          const c = byId.get(msg.id);
          if (!c || c.ja !== sent.get(c.id)) return;      // changed in the editor meanwhile: it is done again
          if (msg.text) c.tr[lang] = msg.text; else st.failed.add(c.id);
          if (st.state !== 'working') { st.state = 'working'; st.msg = ''; }
          onTranslated(c, lang);
        }, (p) => {
          st.state = 'loading';
          st.msg = 'Downloading the translation model (only the first time): ' + mb(p.loaded) + (p.total ? ' of ' + mb(p.total) : '');
          renderTrStatusSoon();
        });
      } catch (e) {
        st.state = 'error';
        st.detail = String(e.message || e);
        st.msg = /fetch|network|Failed|locate|404|load|download/i.test(st.detail)
          ? 'The translation model could not be downloaded. Check the connection and press Retry.'
          : /memory|allocat|RangeError/i.test(st.detail)
            ? 'This device ran out of memory for the translation model. Try "Automatic" or "Free online translator" instead.'
            : 'The translation model stopped with an error (' + st.detail.slice(0, 120) + ').';
        return;
      }
    }
  }
  function nextTodoExcept(lang, st, taken) {
    const c = S.cues;
    const start = Math.max(0, S.active >= 0 ? S.active : findNear(P.time()));
    for (let k = 0; k < c.length; k++) {
      const cue = c[(start + k) % c.length];
      if (cue.ja && !(cue.tr && cue.tr[lang]) && !st.failed.has(cue.id) && !taken.has(cue.id)) return cue;
    }
    return null;
  }

  let trStatusTimer = null;
  function renderTrStatusSoon() { if (!trStatusTimer) trStatusTimer = setTimeout(() => { trStatusTimer = null; renderTrStatus(); }, 250); }
  function renderTrStatus() {
    const ul = $('#tr-status');
    ul.textContent = '';
    for (const lang of settings.langs) {
      const st = trState(lang);
      const done = countDone(lang), total = S.cues.length;
      const li = el('li', { class: 'tr-row' });
      li.appendChild(el('span', { class: 'tr-name', lang }, nameOf(lang)));
      if (st.engine && st.engine !== 'none') li.appendChild(el('span', { class: 'tr-engine' }, engineName(st.engine)));
      if (total) li.appendChild(el('span', { class: 'tr-count' }, done + ' / ' + total + (done === total ? ' ✓' : '')));
      const acts = el('span', { class: 'tr-acts' });
      if (st.state === 'click') {
        const b = el('button', { class: 'btn btn-small btn-primary', type: 'button' }, 'Start');
        b.addEventListener('click', () => { st.state = 'idle'; st.msg = ''; runLang(lang, true); });
        acts.appendChild(b);
      } else if ((st.state === 'error' || st.state === 'quota') && total) {
        const b = el('button', { class: 'btn btn-small', type: 'button' }, 'Retry');
        b.addEventListener('click', () => { st.state = 'idle'; st.failed.clear(); st.translator = null; runLang(lang, true); });
        acts.appendChild(b);
      }
      if (done && !st.running) {
        const redo = el('button', { class: 'link-btn', type: 'button', title: 'Translate every line again with the translator chosen above' }, 'Redo');
        redo.addEventListener('click', () => { for (const c of S.cues) if (c.tr) delete c.tr[lang]; st.failed.clear(); st.state = 'idle'; st.translator = null; cuesChanged(true); runLang(lang, true); });
        acts.appendChild(redo);
      }
      const x = el('button', { class: 'link-btn', type: 'button', 'aria-label': 'Stop showing ' + LANG[lang].e }, 'Remove');
      x.addEventListener('click', () => toggleLang(lang, false));
      acts.appendChild(x);
      li.appendChild(acts);
      if (st.msg) li.appendChild(el('span', { class: 'tr-msg' + (st.state === 'error' || st.state === 'quota' ? ' bad' : '') }, st.msg));
      else if (!total) li.appendChild(el('span', { class: 'tr-msg' }, 'Waiting for captions.'));
      ul.appendChild(li);
    }
  }

  function toggleLang(lang, on) {
    if (on) primeTranslators([lang]);
    const i = settings.langs.indexOf(lang);
    if (on && i < 0) settings.langs.push(lang);
    if (!on && i >= 0) { settings.langs.splice(i, 1); if (TR[lang]) TR[lang].stop = true; }
    saveSettings();
    renderLangChips();
    placeCaptions();
    renderCues(); drawCap();
    renderExportOptions();
    syncTextTrack();
    if (on) runLang(lang, true);
    renderTrStatus();
  }
  function renderLangChips() {
    const box = $('#lang-chips');
    box.textContent = '';
    const shown = POPULAR.concat(settings.langs.filter((c) => !POPULAR.includes(c)));
    for (const c of shown) {
      const L = LANG[c];
      const b = el('button', { class: 'lang-chip', type: 'button', 'aria-pressed': String(settings.langs.includes(c)), lang: c, title: L.e });
      b.append(L.n);
      if (L.n !== L.e) b.appendChild(el('small', { lang: 'en' }, L.e));
      b.addEventListener('click', () => toggleLang(c, !settings.langs.includes(c)));
      box.appendChild(b);
    }
    const sel = $('#lang-more');
    sel.textContent = '';
    sel.appendChild(el('option', { value: '' }, 'More languages…'));
    LANGS.filter((l) => !shown.includes(l.c)).sort((a, b) => a.e.localeCompare(b.e)).forEach((l) => sel.appendChild(el('option', { value: l.c }, l.e + (l.n !== l.e ? ' · ' + l.n : ''))));
  }
  function renderEngineNote() {
    const e = settings.engine;
    let t;
    if (e === 'auto') t = hasBuiltin() ? 'Uses the translator built into Chrome where it has the language (private, on this device), and the free MyMemory service for the rest.' : 'This browser has no built-in translator, so the free online service MyMemory is used: the caption text is sent to it, and it allows about 5,000 characters a day.';
    else if (e === 'builtin') t = hasBuiltin() ? 'Private and quick: Chrome translates on this device. Each language downloads once.' : 'This browser has no built-in translator (it comes with Chrome 138 and later on computers). Choose another translator.';
    else if (e === 'online') t = 'Free, no sign-up. The caption text is sent to MyMemory (translated.net), and it allows about 5,000 characters a day.';
    else t = 'Private, works offline after the download. English uses OPUS-MT (about 110 MB); other languages use NLLB-200 (about 900 MB, best on a computer). It is slower than the other translators.';
    $('#engine-note').textContent = t;
    $('#mm-email-row').hidden = !(e === 'online' || (e === 'auto' && !hasBuiltin()));
  }

  /* ---------- saving (this browser only) ---------- */
  const DB = {
    p: null,
    open() {
      if (this.p) return this.p;
      this.p = new Promise((resolve) => {
        try {
          const r = indexedDB.open('kikitori-captions', 1);
          r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('videos')) d.createObjectStore('videos', { keyPath: 'key' }).createIndex('updated', 'updated'); };
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
      return this.p;
    },
    async run(mode, fn) {
      const d = await this.open();
      if (!d) return null;
      return new Promise((resolve) => {
        try {
          const tx = d.transaction('videos', mode);
          const req = fn(tx.objectStore('videos'));
          tx.oncomplete = () => resolve(req && req.result);
          tx.onerror = tx.onabort = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    },
    get(key) { return this.run('readonly', (s) => s.get(key)); },
    put(rec) { return this.run('readwrite', (s) => s.put(rec)); },
    del(key) { return this.run('readwrite', (s) => s.delete(key)); },
    all() { return this.run('readonly', (s) => s.getAll()); }
  };
  let saveTimer = null;
  function scheduleSave(now) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, now ? 50 : 1500);
  }
  async function save() {
    const src = S.src;
    if (!src) return;
    if (!S.cues.length) { await DB.del(src.key); renderRecent(); return; }
    const rec = {
      key: src.key, kind: src.kind, title: src.title || '', ytId: src.ytId || null, url: src.url || null,
      fileName: src.file ? src.file.name : null, updated: Date.now(), origin: S.origin, asrStopped: S.asrStopped || 0,
      cues: S.cues.filter((c) => c.ja).map((c) => {
        const o = { s: Math.round(c.s * 1000) / 1000, e: Math.round(c.e * 1000) / 1000, text: c.ja, tr: c.tr };
        if (c.own && Object.keys(c.own).length) o.own = c.own;
        return o;
      })
    };
    await DB.put(rec);
    renderRecent();
  }
  async function restoreSaved() {
    const src = S.src;
    if (!src) return;
    const sess = S.sess;
    const rec = await DB.get(src.key);
    if (!rec || sess !== S.sess || !rec.cues || !rec.cues.length) return;
    if (rec.title && !src.title) src.title = rec.title;
    S.cues = rec.cues.map((c) => { const x = makeCue(c.s, c.e, c.text, c.tr || {}); if (c.own) x.own = c.own; return x; });
    S.origin = rec.origin || '';
    S.asrStopped = rec.asrStopped || 0;
    cuesChanged(true);
    setBadge(originLabel(S.origin));
    setStatus('Your saved captions for this video: ' + nLines(S.cues.length) + '.');
    renderJaOptions(); renderResume();
  }
  function originLabel(o) {
    if (!o) return '';
    if (o === 'live:chrome') return 'Chrome speech';
    if (/^ai:|^live:/.test(o)) { const m = asrModels().find((x) => o.endsWith(':' + x.key)); return 'AI' + (m ? ' · ' + m.name.split(': ')[1] : ''); }
    return { youtube: 'YouTube captions', 'youtube-asr': 'YouTube auto captions', file: 'Subtitle file', paste: 'Pasted transcript' }[o] || '';
  }
  async function renderRecent() {
    const all = (await DB.all()) || [];
    all.sort((a, b) => b.updated - a.updated);
    const ul = $('#recent-list');
    ul.textContent = '';
    const list = all.filter((r) => !S.src || r.key !== S.src.key).slice(0, 8);
    $('#recent-card').hidden = !list.length;
    for (const r of list) {
      const li = el('li');
      const b = el('button', { class: 'w recent-open', type: 'button' }, r.title || r.fileName || r.url || r.ytId || 'Video');
      const langs = new Set();
      for (const c of r.cues || []) for (const k in c.tr || {}) if (c.tr[k]) langs.add(k);
      li.append(b, el('span', { class: 'sub' }, nLines((r.cues || []).length) + (langs.size ? ' · ' + Array.from(langs).map(tagOf).join(' ') : '') + (r.kind === 'file' ? ' · file' : '')));
      const x = el('button', { class: 'x', type: 'button', 'aria-label': 'Delete saved captions for ' + (r.title || 'this video') }, '×');
      b.addEventListener('click', () => {
        if (r.kind === 'yt') openYouTube(r.ytId, 0);
        else if (r.kind === 'url') { $('#link').value = r.url; openUrl(r.url); }
        else { toast('Choose the file "' + (r.fileName || r.title) + '" again; its captions come back by themselves.'); $('#file').click(); }
      });
      x.addEventListener('click', async () => { await DB.del(r.key); renderRecent(); });
      li.appendChild(x);
      ul.appendChild(li);
    }
  }

  /* ---------- download ---------- */
  function renderExportOptions() {
    const sel = $('#export-what');
    const keep = sel.value;
    sel.textContent = '';
    sel.appendChild(el('option', { value: 'ja' }, 'Japanese'));
    if (settings.langs.length) sel.appendChild(el('option', { value: 'all' }, 'Japanese + ' + settings.langs.map((l) => LANG[l].e).join(' + ')));
    for (const l of settings.langs) sel.appendChild(el('option', { value: 'tr:' + l }, LANG[l].e + ' only'));
    if (keep && Array.from(sel.options).some((o) => o.value === keep)) sel.value = keep;
  }
  function stamp(t, sep) {
    const ms = Math.round(Math.max(0, t) * 1000);
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, f = ms % 1000;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + sep + String(f).padStart(3, '0');
  }
  function linesFor(cue, what) {
    if (what === 'ja') return [cue.ja];
    if (what === 'all') return [cue.ja].concat(settings.langs.map((l) => (cue.tr && cue.tr[l]) || '').filter(Boolean));
    const l = what.slice(3);
    return [(cue.tr && cue.tr[l]) || ''].filter(Boolean);
  }
  function buildExport(what, fmt) {
    const rows = S.cues.map((c) => ({ c, lines: linesFor(c, what) })).filter((r) => r.lines.length);
    if (fmt === 'srt') return rows.map((r, i) => (i + 1) + '\n' + stamp(r.c.s, ',') + ' --> ' + stamp(r.c.e, ',') + '\n' + r.lines.join('\n') + '\n').join('\n');
    if (fmt === 'vtt') return 'WEBVTT\n\n' + rows.map((r) => stamp(r.c.s, '.') + ' --> ' + stamp(r.c.e, '.') + '\n' + r.lines.join('\n') + '\n').join('\n');
    return rows.map((r) => fmtTime(r.c.s) + '  ' + r.lines.join('\n      ')).join('\n');
  }
  function download() {
    const what = $('#export-what').value || 'ja', fmt = $('#export-fmt').value || 'srt';
    const text = buildExport(what, fmt);
    const base = (S.src && (S.src.title || S.src.ytId) || 'captions').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'captions';
    const suffix = what === 'ja' ? '.ja' : what === 'all' ? '.ja+' + settings.langs.join('+') : '.' + what.slice(3);
    const blob = new Blob([fmt === 'txt' ? text : text], { type: fmt === 'vtt' ? 'text/vtt' : 'text/plain' });
    const a = el('a', { href: URL.createObjectURL(blob), download: base + suffix + '.' + fmt });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- full screen ---------- */
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function toggleFullscreen() {
    const st = $('#stage');
    if (st.classList.contains('pseudo-fs')) { st.classList.remove('pseudo-fs', 'fs'); document.documentElement.classList.remove('no-scroll'); placeCaptions(); return; }
    if (fsElement()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const req = st.requestFullscreen || st.webkitRequestFullscreen;
    const fallback = () => { st.classList.add('pseudo-fs', 'fs'); document.documentElement.classList.add('no-scroll'); placeCaptions(); };
    if (req && !(DEV.mobile && /iPhone|iPod/.test(navigator.userAgent))) {
      try { const p = req.call(st); if (p && p.catch) p.catch(fallback); } catch (e) { fallback(); }
    } else fallback();
  }
  function onFsChange() {
    const f = fsElement();
    const st = $('#stage');
    st.classList.toggle('fs', f === st || st.classList.contains('pseudo-fs'));
    nativeFullscreen(f === $('#video'));
    placeCaptions();
    tick(true);
  }

  /* ---------- line controls ---------- */
  function seekCue(i, play) {
    const c = S.cues[i];
    if (!c) return;
    if (S.loopId) S.loopId = c.id;          // repeating: the line chosen now is the one that repeats
    P.seek(Math.max(0, c.s - 0.05));
    if (play) P.play();
  }
  function stepLine(dir) {
    if (!S.cues.length) return;
    const t = P.time();
    let i = S.active;
    if (i < 0) { i = findNear(t); if (dir < 0) i--; else if (S.cues[i] && S.cues[i].s <= t) i++; }
    else i += dir;
    if (dir < 0 && S.active >= 0 && t - S.cues[S.active].s > 1.5) i = S.active;
    seekCue(clamp(i, 0, S.cues.length - 1), !P.paused());
  }
  function replayLine() {
    let i = S.active;
    if (i < 0) i = Math.max(0, findNear(P.time()) - 1);
    const c = S.cues[i];
    if (!c) return;
    S.playUntil = c.e + 0.15;
    seekCue(i, true);
  }

  /* ---------- wiring ---------- */
  function init() {
    P.video = $('#video');
    $('#video').setAttribute('controlslist', 'nofullscreen');

    $('#link-form').addEventListener('submit', (e) => { e.preventDefault(); openLink($('#link').value); });
    $('#file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) openFile(f); e.target.value = ''; });
    $('#sub-add').addEventListener('click', () => $('#sub-file').click());
    $('#sub-file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) loadSubtitleFile(f); e.target.value = ''; });
    $('#paste-open').addEventListener('click', () => { $('#paste-box').hidden = false; $('#paste-text').focus(); });
    $('#paste-cancel').addEventListener('click', () => { $('#paste-box').hidden = true; });
    $('#paste-use').addEventListener('click', () => { if (useSubtitleText($('#paste-text').value, 'paste', 'Pasted transcript')) { $('#paste-box').hidden = true; $('#paste-text').value = ''; } });
    $('#ja-clear').addEventListener('click', () => {
      if (!confirm('Remove these captions and their translations?')) return;
      stopAsr(true); stopLive();
      S.cues = []; S.origin = ''; S.asrStopped = 0; setBadge('');
      cuesChanged(true); scheduleSave(true); renderJaOptions();
    });
    $('#ai-start').addEventListener('click', () => startAsr());
    $('#ai-model').addEventListener('change', () => { settings.model = $('#ai-model').value; saveSettings(); renderModelSelect(); });
    $('#ja-stop').addEventListener('click', () => { if (S.asr) stopAsr(false); });
    $('#live-start').addEventListener('click', startLive);
    $('#live-private').addEventListener('change', (e) => { settings.livePrivate = e.target.checked; saveSettings(); renderJaOptions(); });
    $('#copy-link').addEventListener('click', () => copyText(location.href, DEV.mobile ? 'Link copied. Open it on a computer in Chrome or Edge.' : 'Link copied. Open it in Chrome or Edge.'));
    $('#live-stop').addEventListener('click', stopLive);

    $('#prev-line').addEventListener('click', () => stepLine(-1));
    $('#next-line').addEventListener('click', () => stepLine(1));
    $('#replay-line').addEventListener('click', replayLine);
    $('#furi-btn').addEventListener('click', () => { settings.furi = !settings.furi; saveSettings(); if (settings.furi) ensureFurigana(); placeCaptions(); redrawJa(); });
    $('#ja-btn').addEventListener('click', () => { settings.showJa = !settings.showJa; saveSettings(); placeCaptions(); drawCap(); syncTextTrack(); });
    $('#size-down').addEventListener('click', () => { settings.size = Math.round(clamp(settings.size - 0.1, 0.7, 2) * 10) / 10; saveSettings(); placeCaptions(); });
    $('#size-up').addEventListener('click', () => { settings.size = Math.round(clamp(settings.size + 0.1, 0.7, 2) * 10) / 10; saveSettings(); placeCaptions(); });
    $('#pos-btn').addEventListener('click', () => { settings.pos = settings.pos === 'over' ? 'under' : 'over'; saveSettings(); placeCaptions(); });
    $('#fs-btn').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    $('#video').addEventListener('webkitbeginfullscreen', () => nativeFullscreen(true));
    $('#video').addEventListener('webkitendfullscreen', () => nativeFullscreen(false));
    ['play', 'pause', 'seeked', 'ratechange'].forEach((ev) => $('#video').addEventListener(ev, () => tick(true)));

    const list = $('#cues');
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.cue');
      if (!li || e.target.closest('a')) return;
      const i = S.cues.findIndex((c) => String(c.id) === li.dataset.id);
      if (i < 0) return;
      if (e.target.closest('.cue-look')) { toggleWords(li, S.cues[i]); return; }
      S.followHoldUntil = 0;
      seekCue(i, true);
    });
    ['wheel', 'touchmove'].forEach((ev) => list.addEventListener(ev, () => { S.followHoldUntil = Date.now() + 6000; }, { passive: true }));
    const follow = $('#follow');
    follow.checked = !!settings.follow;
    follow.addEventListener('change', () => { settings.follow = follow.checked; saveSettings(); S.followHoldUntil = 0; markActive(true); });

    $('#export-btn').addEventListener('click', () => {
      const box = $('#export-box'); box.hidden = !box.hidden;
      $('#export-btn').setAttribute('aria-expanded', String(!box.hidden));
      renderExportOptions();
    });
    $('#export-go').addEventListener('click', download);
    $('#copy-all').addEventListener('click', () => copyText(buildExport($('#export-what').value || 'ja', 'txt'), 'Transcript copied'));

    renderLangChips();
    $('#lang-more').addEventListener('change', (e) => { const c = e.target.value; if (c) toggleLang(c, true); });
    const eng = $('#engine');
    eng.value = settings.engine;
    eng.addEventListener('change', () => {
      settings.engine = eng.value; saveSettings();
      for (const lang of settings.langs) { const st = trState(lang); st.state = 'idle'; st.msg = ''; st.failed.clear(); }
      renderEngineNote();
      for (const lang of settings.langs) runLang(lang, true);
    });
    const email = $('#mm-email');
    email.value = settings.email || '';
    email.addEventListener('change', () => { settings.email = email.value.trim(); saveSettings(); });
    renderEngineNote();
    renderExportOptions();
    renderTrStatus();

    $('#theme-toggle').addEventListener('click', () => {
      const root = document.documentElement;
      const dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const next = dark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('kikitori.theme', next); } catch (e) { /* ignore */ }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey || !P.kind) return;
      const t = ev.target || {}, tag = t.tagName;
      if ((tag === 'INPUT' && !/checkbox|radio|button/.test(t.type)) || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
      const k = ev.key;
      if (k === 'ArrowLeft') { ev.preventDefault(); stepLine(-1); }
      else if (k === 'ArrowRight') { ev.preventDefault(); stepLine(1); }
      else if (k === 'r' || k === 'R') replayLine();
      else if (k === 'f' || k === 'F') toggleFullscreen();
      else if (k === 'k' || k === 'K' || (k === ' ' && tag !== 'BUTTON' && tag !== 'A')) { ev.preventDefault(); if (P.paused()) P.play(); else P.pause(); }
      else if (k === 'Escape' && $('#stage').classList.contains('pseudo-fs')) toggleFullscreen();
    });

    // Clicks, taps and keys get Chrome's translators ready (see primeTranslators), and restart the ones that were
    // waiting for a click.
    const onGesture = (e) => {
      if (!S.src && !(e.target && e.target.closest && e.target.closest('.source'))) return;
      primeTranslators();
      for (const lang of settings.langs) { const st = TR[lang]; if (st && st.state === 'click' && !st.running) { st.state = 'idle'; st.msg = ''; runLang(lang, true); } }
    };
    ['pointerdown', 'pointerup', 'keydown'].forEach((ev) => document.addEventListener(ev, onGesture, true));

    // Drag a file anywhere onto the page.
    let dragDepth = 0;
    const veil = $('#drop-veil');
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    document.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; dragDepth++; veil.hidden = false; });
    document.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) veil.hidden = true; });
    document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    document.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); dragDepth = 0; veil.hidden = true;
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) openFile(f);
    });

    placeCaptions();
    renderRecent();
    devReady.then(() => renderModelSelect());

    const v = params.get('v'), url = params.get('url');
    if (v && /^[\w-]{11}$/.test(v)) { $('#link').value = 'https://www.youtube.com/watch?v=' + v; openYouTube(v, parseStart(params.get('t') || '')); }
    else if (url) { $('#link').value = url; openUrl(url); }
  }

  function toggleWords(li, cue) {
    const open = li.querySelector('.cue-words');
    if (open) { open.remove(); return; }
    const box = el('div', { class: 'cue-words' });
    li.appendChild(box);
    const fill = () => {
      const words = wordsOf(cue.ja);
      box.textContent = '';
      if (!words.length) { box.appendChild(el('span', { class: 'opt-note' }, 'No words to look up.')); return; }
      box.appendChild(el('span', { class: 'opt-note' }, 'Hear it in other videos:'));
      for (const w of words) box.appendChild(el('a', { class: 'word-link', href: './?q=' + encodeURIComponent(w), target: '_blank', rel: 'noopener', lang: 'ja' }, w));
    };
    if (furi.tokenizer) fill();
    else { box.appendChild(el('span', { class: 'opt-note' }, 'Loading…')); loadTokenizer().then(fill); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // For automated checks.
  window.__cap = { S, P, settings, TR, parseSubs, parseYouTube, splitText, addSegments, setCues, buildExport, findCue, liveIndex, liveView, viewText, openFile, openLink, startAsr, startLive, stopLive, renderJaOptions, toggleLang, runLang, DEV, asrModels, chromeSpeechOk, chromeSpeechPossible, builtinPre, primeTranslators, cleanSpeech, setYtCaptions };
})();
