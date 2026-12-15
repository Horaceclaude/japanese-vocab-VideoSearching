// Runs the speech-recognition and translation models off the main thread, so the page stays smooth.
// Messages in:  {type:'init'}, {type:'asr', ...}, {type:'mt', ...}, {type:'cancel', job}
// Messages out: {type:'progress'|'loaded'|'asr-part'|'asr-done'|'mt-part'|'mt-done'|'error', ...}

// Transformers.js, pinned to one version, from the same CDN that serves its speech engine (ONNX Runtime) files.
// It is loaded only when a model is first needed.
let libUrl = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
let modelHost = '', wasmBase = '';     // test hosts, only ever set by the page when it runs on localhost
let lib = null;
function getLib() {
  if (!lib) {
    lib = import(libUrl).then((T) => {
      const env = T.env;
      env.allowLocalModels = false;    // no /models/ folder on this site: go straight to Hugging Face
      env.useBrowserCache = true;      // keep downloaded models in the browser for next time
      const wasm = env.backends && env.backends.onnx && env.backends.onnx.wasm;
      if (wasm) wasm.numThreads = 1;
      if (modelHost) env.remoteHost = modelHost;
      if (wasmBase && wasm) wasm.wasmPaths = { mjs: wasmBase + 'ort-wasm-simd-threaded.asyncify.mjs', wasm: wasmBase + 'ort-wasm-simd-threaded.asyncify.wasm' };
      return T;
    }, (err) => {
      lib = null;                      // try again next time
      const e = new Error('Failed to fetch the speech engine (' + String((err && err.message) || err) + ')');
      e.code = 'lib';
      throw e;
    });
  }
  return lib;
}

const SR = 16000;
const pipes = new Map();               // key -> Promise<pipeline>
const queue = [];
let running = false;
const cancelled = new Set();

self.onmessage = (e) => {
  const m = e.data || {};
  if (m.type === 'init') {
    // Test hosts: only ever set by the page when it runs on localhost.
    if (m.libUrl) libUrl = m.libUrl;
    if (m.modelHost) modelHost = m.modelHost;
    if (m.wasmBase) wasmBase = m.wasmBase;
    return;
  }
  if (m.type === 'cancel') { cancelled.add(m.job); return; }
  queue.push(m);
  pump();
};

async function pump() {
  if (running) return;
  running = true;
  while (queue.length) {
    const m = queue.shift();
    if (cancelled.has(m.job)) { post({ type: m.type + '-done', job: m.job, cancelled: true }); continue; }
    try {
      if (m.type === 'asr') await runAsr(m);
      else if (m.type === 'mt') await runMt(m);
      else if (m.type === 'load') await load(m.task, m.model, m.device, m.dtype, m.job);
    } catch (err) {
      post({ type: 'error', job: m.job, task: m.type, code: (err && err.code === 'lib') ? 'lib' : '', message: String((err && err.message) || err) });
    }
  }
  running = false;
}

function post(msg, transfer) { self.postMessage(msg, transfer || []); }

function load(task, model, device, dtype, job) {
  const key = [task, model, device, JSON.stringify(dtype)].join('|');
  if (!pipes.has(key)) {
    const files = new Map();
    const p = getLib().then(({ pipeline }) => pipeline(task, model, {
      device,
      dtype,
      progress_callback: (x) => {
        if (x.status === 'progress' && x.file) {
          files.set(x.file, { loaded: x.loaded || 0, total: x.total || 0 });
          let loaded = 0, total = 0;
          for (const f of files.values()) { loaded += f.loaded; total += f.total; }
          post({ type: 'progress', job, model, loaded, total });
        }
      },
    }));
    pipes.set(key, p);
    p.catch(() => pipes.delete(key));
  }
  return pipes.get(key).then((pipe) => { post({ type: 'loaded', job, model, device }); return pipe; });
}

// ---------- Japanese speech to text ----------

// Frame loudness every 20 ms.
function frameEnergy(a) {
  const hop = SR / 50;
  const n = Math.floor(a.length / hop);
  const en = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * hop, k = j + hop; j < k; j++) s += a[j] * a[j];
    en[i] = Math.sqrt(s / hop);
  }
  return en;
}
function percentile(arr, p) {
  if (!arr.length) return 0;
  const c = Array.from(arr).sort((x, y) => x - y);
  return c[Math.min(c.length - 1, Math.floor(p * c.length))];
}

// Cut the audio into pieces Whisper hears at once (never more than 30 s), cutting in the quietest
// moment between win[0] and win[1] seconds so no word is split.
function planWindows(audio, win) {
  const lo = Math.max(4, Math.min(28, (win && win[0]) || 18));
  const hi = Math.max(lo + 1, Math.min(29.5, (win && win[1]) || 28));
  const en = frameEnergy(audio);
  const fps = 50;
  const total = en.length;
  const loud = percentile(en, 0.95) || 0.001;
  const pre = new Float64Array(total + 1);               // 0.3 s moving average, from running sums
  for (let i = 0; i < total; i++) pre[i + 1] = pre[i] + en[i];
  const smooth = new Float32Array(total);
  for (let i = 0; i < total; i++) { const a = Math.max(0, i - 7), b = Math.min(total, i + 8); smooth[i] = (pre[b] - pre[a]) / (b - a); }
  const wins = [];
  let start = 0;
  while (start < total) {
    let end;
    if (total - start <= Math.min(29.5, hi + 1.5) * fps) end = total;
    else {
      let best = start + hi * fps, bestE = Infinity;
      for (let i = start + lo * fps; i <= start + hi * fps; i++) if (smooth[i] < bestE) { bestE = smooth[i]; best = i; }
      end = best;
    }
    const part = en.subarray(start, end);
    const silent = percentile(part, 0.95) < Math.min(0.01, loud * 0.08);
    wins.push({ from: start / fps, to: end / fps, silent });
    start = end;
  }
  return { wins, loud, en };
}

const NOISE = /^(ご視聴ありがとうございました|ご覧いただきありがとうございました|最後までご視聴(いただき)?ありがとうございました|チャンネル登録(を)?(よろしく)?お願いします|(この)?字幕は.*|おやすみなさい|お疲れ様でした|ありがとうございました)[。．！!…]*$/;

function clean(text) {
  let t = String(text || '').replace(/\s+/g, ' ').trim();
  t = t.replace(/(.{1,12}?)\1{3,}/g, '$1$1');            // "あああああ…" or a phrase looping: keep two
  return t;
}

function segEnergy(en, s, e) {
  const a = Math.max(0, Math.floor(s * 50)), b = Math.min(en.length, Math.ceil(e * 50));
  if (b <= a) return 0;
  let x = 0;
  for (let i = a; i < b; i++) x += en[i];
  return x / (b - a);
}

async function runAsr(m) {
  const { job, model, device, dtype, offset = 0, rate = 1, startAt = 0 } = m;
  const audio = m.audio;
  const asr = await load('automatic-speech-recognition', model, device, dtype, job);
  const { wins, loud, en } = planWindows(audio, m.win);
  const total = audio.length / SR;
  let prevText = '', repeats = 0;
  const thr = Math.max(0.003, loud * 0.1);
  for (let w = 0; w < wins.length; w++) {
    if (cancelled.has(job)) break;
    const win = wins[w];
    if (win.to <= startAt + 0.5) continue;                 // already done before a pause
    const segs = [];
    if (!win.silent) {
      // Start the piece just before the first sound, so the first line's time is right.
      let from = win.from;
      for (let f = Math.floor(win.from * 50); f < Math.floor(win.to * 50); f++) {
        if (en[f] > thr) { from = Math.max(win.from, f / 50 - 0.3); break; }
      }
      if (win.to - from < 0.6) from = win.from;
      const piece = audio.subarray(Math.floor(from * SR), Math.floor(win.to * SR));
      const out = await asr(piece, { language: 'japanese', task: 'transcribe', return_timestamps: true });
      const chunks = (out && out.chunks && out.chunks.length) ? out.chunks : (out && out.text ? [{ timestamp: [0, null], text: out.text }] : []);
      const len = win.to - from;
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        const text = clean(c.text);
        if (!text || /^[\s。、．，,.!！?？…・♪〜～\-]*$/.test(text) && !/♪/.test(text)) continue;
        const ts = c.timestamp || [];
        let a = ts[0] == null ? NaN : Number(ts[0]);
        let b = ts[1] == null ? NaN : Number(ts[1]);
        if (!isFinite(a)) a = segs.length ? segs[segs.length - 1].e - from : 0;
        if (!isFinite(b) || b <= a) {
          const next = chunks[i + 1] && Number(chunks[i + 1].timestamp && chunks[i + 1].timestamp[0]);
          b = isFinite(next) && next > a ? next : Math.min(len, a + Math.max(1.2, text.length * 0.16));
        }
        a = Math.max(0, Math.min(len, a)); b = Math.max(a + 0.3, Math.min(len, b));
        const s = from + a, e = from + b;
        const energy = segEnergy(en, s, e);
        if (energy < loud * 0.05) continue;                                     // words over silence: made up
        if (NOISE.test(text) && energy < loud * 0.35) continue;                 // the usual "thanks for watching" filler
        // A line said twice is kept; the same line coming back again and again is the model stuck in a loop.
        repeats = text === prevText ? repeats + 1 : 0;
        prevText = text;
        if (repeats >= 2) continue;
        segs.push({ s, e, text });
      }
    }
    const scaled = segs.map((x) => ({ s: offset + x.s * rate, e: offset + x.e * rate, text: x.text }));
    post({ type: 'asr-part', job, segs: scaled, done: win.to, total, offset });
  }
  post({ type: 'asr-done', job, cancelled: cancelled.has(job) });
}

// ---------- translation on this device ----------

async function runMt(m) {
  const { job, model, device, dtype, items, src_lang, tgt_lang } = m;
  const mt = await load('translation', model, device, dtype, job);
  for (const it of items) {
    if (cancelled.has(job)) break;
    let text = '';
    try {
      // Small translation models can get stuck repeating a word: block repeats and keep the output about as long as the input.
      const opts = { max_new_tokens: Math.min(200, 24 + it.text.length * 3), no_repeat_ngram_size: 3, repetition_penalty: 1.15 };
      if (src_lang) { opts.src_lang = src_lang; opts.tgt_lang = tgt_lang; }
      const out = await mt(it.text, opts);
      text = (Array.isArray(out) ? out[0] : out).translation_text || '';
    } catch (err) {
      post({ type: 'error', job, task: 'mt', message: String((err && err.message) || err) });
      break;
    }
    post({ type: 'mt-part', job, id: it.id, text: text.trim() });
  }
  post({ type: 'mt-done', job, cancelled: cancelled.has(job) });
}
