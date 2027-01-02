// No audio, permissions, or services are used. Exercise the real control callbacks.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(__dirname + '/companion-voice.js', 'utf8');

function fixture({ speech = true, input = true, secure = true, answer, lang } = {}) {
  const controls = {}, captures = [], spoken = [], posted = [], draft = [], saved = {};
  const events = {}, timers = new Map();
  let seq = 0, cancels = 0;
  const el = id => controls[id] ??= { setAttribute() {}, toggleAttribute() {} };
  const eventApi = {
    addEventListener(name, fn) { events[name] = fn; },
    removeEventListener(name) { delete events[name]; },
  };
  const doc = {
    ...eventApi, hidden: false,
    createElement: () => ({
      attachShadow() { return { getElementById: el }; },
      remove() { this.isConnected = false; },
    }),
  };
  class Recognition {
    constructor() { captures.push(this); }
    start() { this.recording = true; }
    abort() { this.recording = false; this.onend(); }
    result(text, final = true) {
      const result = [{ transcript: text }];
      result.isFinal = final;
      this.onresult({ resultIndex: 0, results: [result] });
    }
  }
  class Speech { constructor(text) { this.text = text; } }
  const win = {
    ...eventApi,
    isSecureContext: secure,
    webkitSpeechRecognition: input ? Recognition : undefined,
    SpeechSynthesisUtterance: speech ? Speech : undefined,
    speechSynthesis: {
      speak(msg) {
        assert(!captures.some(c => c.recording), 'speaker overlaps active microphone');
        spoken.push(msg);
      },
      cancel() { ++cancels; },
    },
  };
  vm.runInNewContext(source, {
    window: win, document: doc,
    localStorage: { getItem: k => saved[k], setItem(k, v) { saved[k] = v; } },
    clearTimeout(id) { timers.delete(id); },
    setTimeout(fn, delay) { timers.set(++seq, { fn, delay }); return seq; },
  });
  const container = { append(el) { el.isConnected = true; } };
  const voice = new win.CompanionVoice({
    lang, onTranscript: text => draft.push(text),
    onQuestion(text) {
      assert(!captures.some(c => c.recording), 'question sent before mic stopped');
      posted.push(text);
      return answer ? answer(text) : 'Answer [1] · 4 m/s².';
    },
  }).mount(container);
  const tick = () => {
    for (const [id, { fn, delay }] of [...timers]) if (delay <= 1000) {
      timers.delete(id);
      fn();
    }
  };
  return { el, voice, doc, events, captures, spoken, posted, draft, saved, container, tick, timers, cancels: () => cancels };
}

(async () => {
  let resolve;
  const s = fixture({ answer: () => new Promise(done => { resolve = done; }) });
  assert.equal(s.captures.length, 0);
  s.el('loop').onclick();
  const rec = s.captures[0];
  assert.equal(rec.lang, 'en-US');
  assert(s.voice.active && s.voice.listening && !s.el('stop').hidden);
  rec.result('what', false);
  assert.deepEqual(s.draft, ['what']); assert.equal(s.posted.length, 0);
  rec.result('  what is that? '); rec.result('stale');
  assert.deepEqual(s.posted, ['what is that?']);
  assert(s.voice.active && !s.voice.listening);
  s.voice.mount(s.container); // the panel re-renders while waiting for research
  s.tick(); assert.equal(s.captures.length, 1);
  resolve('Gravity [1] · 1.62 m/s²'); await new Promise(setImmediate);
  assert.match(s.spoken[0].text, /metres per second squared/);
  assert(!s.spoken[0].text.includes('[1]'));
  s.tick(); assert.equal(s.captures.length, 1);
  s.spoken[0].onend();
  assert.equal(s.captures.length, 1);
  s.tick(); assert.equal(s.captures.length, 2);
  s.captures.at(-1).result('Stop listening.');
  assert(!s.voice.active); assert.equal(s.posted.length, 1);
  assert.equal(s.timers.size, 0);
  s.el('loop').onclick(); s.captures.at(-1).result('Long search');
  s.el('stop').onclick(); resolve('Ignore this'); await new Promise(setImmediate); s.tick();
  assert.equal(s.spoken.length, 1);
  assert(!s.voice.active); assert.equal(s.captures.length, 3);

  const d = fixture();
  d.el('mic').onclick();
  d.captures[0].onerror({error:'not-allowed'});
  assert.match(d.el('status').textContent, /blocked/);
  assert(!d.voice.active);
  d.voice.setLanguage('hi');
  assert.equal(d.saved['sm-companion-language'], '"hi"');
  d.el('loop').onclick();
  assert.equal(d.captures[1].lang, 'hi-IN');
  d.captures[1].result('सुनना बंद करो।'); assert(!d.voice.active);
  d.voice.setLanguage('hinglish'); d.el('mic').onclick();
  assert.equal(d.captures[2].lang, 'en-IN');
  d.captures[2].result('Mars par kya hai?'); await new Promise(setImmediate);
  assert.equal(d.spoken[0].lang, 'en-IN');
  d.spoken[0].onend(); d.tick(); assert(!d.voice.active);
  d.el('loop').onclick(); d.doc.hidden = true; d.events.visibilitychange();
  assert(!d.captures.at(-1).recording && !d.voice.active);
  d.captures.at(-1).result('late'); assert.equal(d.posted.length, 1);
  d.doc.hidden = false;
  d.voice.callout('Muted'); assert.equal(d.spoken.length, 1);
  d.el('radio').checked = true; d.el('radio').onchange();
  d.el('guidance').checked = true; d.el('guidance').onchange();
  assert.equal(d.saved['px-flight-speech'], 'true');
  assert(d.spoken.at(-1).pitch < 1);
  d.events.pagehide(); assert.equal(d.cancels(), 1);
  d.spoken.at(-1).onend(); d.tick();
  assert(!d.voice.active && !d.timers.size);
  d.voice.destroy(); assert.equal(d.events.pagehide, undefined);

  for (const options of [{input:false},{secure:false}]) {
    const e = fixture(options);
    e.voice.start(true);
    assert(e.el('mic').hidden && e.el('loop').hidden);
    assert.match(e.el('status').textContent, /type/);
    assert.equal(e.captures.length, 0);
  }
  const noSpeech = fixture({speech:false});
  assert(noSpeech.el('loop').hidden && !noSpeech.el('mic').hidden);
  noSpeech.el('mic').onclick(); noSpeech.captures[0].result('Mars'); await new Promise(setImmediate);
  assert(!noSpeech.voice.active && !noSpeech.spoken.length);
  const f = fixture({answer:() => {throw Error('Offline');}});
  f.el('loop').onclick(); f.captures[0].result('A question'); f.tick();
  assert(!f.voice.active && f.captures.length === 1);
  console.log('Companion voice passed permissions, three locales, follow-ups, interruption, stale results and typed fallback.');
})().catch(error => { console.error(error); process.exitCode = 1; });
