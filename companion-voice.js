// Shared by Planet X and SpaceMind. Only preferences are persisted.
// Audio processing is delegated to the browser's Web Speech implementation.
(() => {
  'use strict';
  const locale = { en: 'en-US', hi: 'hi-IN', hinglish: 'en-IN' };
  const LANG = 'sm-companion-language', GUIDANCE = 'px-flight-speech', RADIO = 'sm-radio-tone';
  const read = key => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Session only. */ }
  };
  const language = code => Object.hasOwn(locale, code) ? code : 'en';
  const markup = `
    <style>
      :host{display:block;min-width:0;color:#edf3fb;font:12px/1.4 system-ui,sans-serif;color-scheme:dark;container-type:inline-size}
      *{box-sizing:border-box} [hidden]{display:none!important}
      .tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 0}
      button,select{border:1px solid #afc7e330;border-radius:18px;display:inline-flex;align-items:center;
        justify-content:center;gap:5px;min-height:34px;padding:0 10px;color:inherit;background:#8099bd11;
        font:inherit;font-weight:550;cursor:pointer;white-space:nowrap}
      button:hover,select:hover,button[aria-expanded=true]{background:#7bc9ef26}
      button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #86dffd;outline-offset:2px}
      #mic{background:#59d1f61c;color:#abe8ff;border-color:#59d1f63d}
      #stop{background:#f78c851e;color:#ffc8c4;border-color:#ffad9e69}
      #settings{width:34px;padding:0} select{padding:0 5px;max-width:100%;margin-left:auto}
      option{background:#131c29} svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
      #prefs{display:flex;flex-wrap:wrap;gap:4px 13px;padding:4px 0}
      label{display:flex;align-items:center;gap:6px;min-height:28px;cursor:pointer}
      input{accent-color:#90dfff;margin:0}
      #status{color:#b6c3d3;font-size:11px;line-height:1.48;margin:0 0 5px;overflow-wrap:anywhere}
      #status[data-live]{color:#a7e5ff}
      @container(max-width:330px){#mic span{display:none}#mic{width:34px;padding:0}.tools{gap:4px}button{padding:0 7px}}
      @container(max-width:270px){.tools{gap:3px}button,select{font-size:11px;padding-inline:4px}}
      @media(pointer:coarse){button,select{min-height:38px}}
    </style>
    <div class="tools" role="group" aria-label="Voice controls">
      <button type="button" id="mic" aria-describedby="status">
        <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="1.5" width="6" height="11" rx="3"/><path d="M4 9.5a6 6 0 0 0 12 0M10 16v2.5"/></svg>
        <span id="ask"></span>
      </button>
      <button type="button" id="loop" aria-describedby="status"></button>
      <button type="button" id="stop" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor"/></svg><span id="stopText"></span></button>
      <select id="lang" aria-label="Response and voice language">
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
      </select>
      <button type="button" id="settings" aria-controls="prefs" aria-expanded="false" aria-label="Voice settings" title="Voice settings">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h3m4 0h9M2 15h9m4 0h3"/><circle cx="7" cy="5" r="2"/><circle cx="13" cy="15" r="2"/></svg>
      </button>
    </div>
    <div id="prefs" hidden>
      <label><input type="checkbox" id="guidance"><span id="guideLabel"></span></label>
      <label><input type="checkbox" id="radio"><span id="radioLabel"></span></label>
    </div>
    <div id="status" role="status" aria-live="polite"></div>`;

  function speechText(text, lang) {
    return String(text || '')
      .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gi,'$1')
      .replace(/https?:\/\/\S+|\[[\d, ]+\]|[*#`]/g, '')
      .replace(/m\/s²/g, lang === 'hi' ? 'मीटर प्रति सेकंड वर्ग' : 'metres per second squared')
      .replace(/m\/s/g, lang === 'hi' ? 'मीटर प्रति सेकंड' : 'metres per second')
      .replace(/·/g, ', ').replace(/\s+/g, ' ').trim();
  }

  class CompanionVoice {
    constructor(options = {}) {
      this.options = options;
      this.lang = language(options.lang || read(LANG));
      this.Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.canHear = !!(this.Recognition && options.onQuestion && window.isSecureContext !== false);
      this.canSpeak = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
      this.enabled = this.canSpeak && read(GUIDANCE) === true;
      this.radio = read(RADIO) === true;
      this.phase = 'idle';
      this.handsFree = false;
      this.turn = 0;
      this.hidden = () => { if (document.hidden) this.stop(); };
      this.leave = () => this.stop();
      // A parent observatory and its flight frame share the same preferences.
      this.sync = event => {
        if (event.key === LANG) {
          const code = language(read(LANG));
          if (this.lang === code) return;
          this.stop();
          this.lang = code;
          this.options.onLanguage?.(code);
        } else if (event.key === GUIDANCE) {
          this.enabled = this.canSpeak && read(GUIDANCE) === true;
          if (!this.enabled) this.stop();
        } else if (event.key === RADIO) {
          this.radio = read(RADIO) === true;
        } else return;
        this.render();
      };
      window.addEventListener('storage', this.sync);
      document.addEventListener('visibilitychange', this.hidden);
      window.addEventListener('pagehide', this.leave);
    }

    get active() { return this.phase !== 'idle'; }
    get listening() { return this.phase === 'listen'; }
    t(en, hi, mix = en) { return this.lang === 'hi' ? hi : this.lang === 'hinglish' ? mix : en; }

    mount(container) {
      if (!this.host) {
        this.host = document.createElement('div');
        this.host.className = 'sm-voice';
        const root = this.host.attachShadow({mode:'open'});
        root.innerHTML = markup;
        this.el = id => root.getElementById(id);
        const el = this.el;
        el('mic').onclick = () => this.start(false);
        el('loop').onclick = () => this.start(true);
        el('stop').onclick = () => {
          this.stop();
          el(this.canHear ? 'mic' : 'lang').focus?.();
        };
        this.host.onkeydown = event => {
          if (event.key === 'Escape' && this.active) {
            event.stopPropagation();
            event.preventDefault();
            this.stop();
          }
        };
        el('lang').onchange = () => this.setLanguage(el('lang').value);
        el('settings').onclick = () => {
          el('prefs').hidden = !el('prefs').hidden;
          el('settings').setAttribute('aria-expanded', String(!el('prefs').hidden));
        };
        el('guidance').onchange = () => {
          this.enabled = el('guidance').checked;
          save(GUIDANCE, this.enabled);
          this.stop();
          this.callout(this.t('Spoken guidance on.', 'आवाज़ में मार्गदर्शन चालू है।','Voice guidance on hai.'));
        };
        el('radio').onchange = () => {
          this.radio = el('radio').checked;
          save(RADIO, this.radio);
        };
      }
      container.append(this.host);
      if (this.observer) this.watchPanel();
      this.render();
      return this;
    }

    setLanguage(code) {
      this.stop();
      this.lang = language(code);
      save(LANG, this.lang);
      this.render();
      this.options.onLanguage?.(this.lang);
    }

    render() {
      if (!this.el) return;
      const el = this.el;
      el('lang').value = this.lang;
      el('guidance').checked = this.enabled;
      el('radio').checked = this.radio;
      el('settings').hidden = !this.canSpeak;
      el('mic').hidden = this.active || !this.canHear;
      el('loop').hidden = this.active || !this.canHear || !this.canSpeak;
      el('stop').hidden = !this.active;
      el('stopText').textContent = this.t('Stop', 'रोकें', 'Stop');
      const mic = this.t('Ask by voice', 'बोलकर पूछें', 'Bolkar puchho');
      el('mic').title = mic;
      el('mic').setAttribute('aria-label', mic);
      el('ask').textContent = mic;
      el('loop').textContent = this.t('Hands-free', 'हैंड्स फ़्री');
      el('loop').title = this.t('Listen again after each answer. Say “stop listening” to end.', 'हर जवाब के बाद फिर सुनें। बंद करने के लिए “सुनना बंद करो” कहें।');
      el('guideLabel').textContent = this.t('Speak guidance', 'मार्गदर्शन सुनें', 'Guidance suno');
      el('radioLabel').textContent = this.t('Radio tone', 'रेडियो की आवाज़');
      const status = el('status');
      status.toggleAttribute('data-live', this.active);
      const hint = this.canHear
        ? this.t('Speech may be processed online. Each spoken question is sent automatically.', 'ब्राउज़र आवाज़ को ऑनलाइन प्रोसेस कर सकता है। बोलना पूरा होते ही सवाल भेजा जाएगा।', 'Browser speech online process kar sakta hai. Bolte hi sawaal send hoga.')
        : this.t('Voice input is unavailable here. You can type.', 'यहाँ आवाज़ से सवाल नहीं पूछ सकते। लिखकर पूछें।', 'Voice input available nahi hai. Type karein.');
      status.textContent = this.notice || hint;
    }

    state(phase, message) {
      this.phase = phase;
      this.notice = message;
      this.render();
    }

    stop(message = '') {
      this.turn++;
      clearTimeout(this.timer);
      this.observer?.disconnect();
      this.observer = null;
      clearTimeout(this.timeout);
      this.handsFree = false;
      const capture = this.capture;
      this.capture = null;
      if (capture) { try { capture.abort(); } catch { /* Already ended. */ } }
      if (this.utterance) {
        this.utterance = null;
        window.speechSynthesis.cancel();
      }
      this.state('idle', message);
    }

    destroy() {
      this.stop();
      document.removeEventListener('visibilitychange', this.hidden);
      window.removeEventListener('pagehide', this.leave);
      window.removeEventListener('storage', this.sync);
      this.host?.remove();
    }

    watchPanel() {
      // Limit the watch to the containing panels. The observatory animates
      // hundreds of unrelated labels and points of interest on each frame.
      this.observer.disconnect();
      for (let node = this.host; node; node = node.parentElement) {
        this.observer.observe(node, {
          childList:true, attributes:true, attributeFilter:['hidden', 'inert', 'open', 'class'],
        });
      }
    }

    start(handsFree) {
      if (this.active || !this.canHear || document.hidden || !this.host?.isConnected) return;
      this.handsFree = !!(handsFree && this.canSpeak);
      // Synchronous remounts are fine. Never leave an invisible live microphone behind.
      if (window.MutationObserver) {
        this.observer = new window.MutationObserver(() => {
          if (!this.host.isConnected || this.host.closest('[inert]') || !this.host.getClientRects().length) this.stop();
        });
        this.watchPanel();
      }
      this.listen(++this.turn);
      if (this.listening) this.el('stop').focus?.({preventScroll:true});
    }

    listen(turn) {
      if (turn !== this.turn) return;
      if (document.hidden || !this.host?.isConnected) return this.stop();
      const denied = this.t('Microphone blocked. Allow access or type your question.', 'माइक्रोफ़ोन की अनुमति दें या सवाल लिखें।', 'Mic blocked hai. Permission dein ya type karein.');
      const unavailable = this.t('Speech input failed. Try again or type.', 'आवाज़ नहीं मिली। फिर कोशिश करें या लिखें।', 'Voice input fail hua. Retry ya type karein.');
      this.state('listen', this.handsFree
        ? this.t('Hands-free · Listening. Say “stop listening” to end.', 'सुन रहा हूँ। रोकने के लिए “सुनना बंद करो” कहें।', 'Sun raha hoon. “Sunna band karo” bolkar rokein.')
        : this.t('Listening for one question…', 'एक सवाल सुन रहा हूँ…', 'Ek sawaal sun raha hoon…'));
      try {
        const capture = this.capture = new this.Recognition();
        capture.lang = locale[this.lang];
        capture.interimResults = true;
        capture.continuous = false;
        capture.onerror = event => {
          if (this.capture === capture) this.stop(['not-allowed','service-not-allowed'].includes(event.error) ? denied : unavailable);
        };
        capture.onend = () => {
          if (this.capture === capture) this.stop(this.t('Microphone off. Tap to try again.', 'माइक्रोफ़ोन बंद है। फिर कोशिश करें।'));
        };
        capture.onresult = event => {
          if (turn !== this.turn || this.capture !== capture) return;
          if (document.hidden || !this.host?.isConnected) return this.stop();
          const result = event.results[event.resultIndex];
          const question = result[0].transcript.trim().slice(0,500);
          if (!question) return;
          if (/^(stop( listening)?|stop voice|sunna band karo|suno mat|सुनना बंद करो|रुको)[.!?।]*$/i.test(question) && result.isFinal) return this.stop();
          this.options.onTranscript?.(question);
          if (!result.isFinal || turn !== this.turn) return;
          // Invalidate stale callbacks before stopping capture or sending any text.
          this.capture = null;
          clearTimeout(this.timeout);
          try { capture.abort(); } catch { /* Recognition already ended. */ }
          this.answer(question, turn);
        };
        this.timeout = setTimeout(() => { if (this.capture === capture) this.stop(); }, 45000);
        capture.start();
      } catch (error) {
        this.stop(error.name === 'NotAllowedError' ? denied : unavailable);
      }
    }

    async answer(question, turn) {
      this.state('answer', this.t('Mic off · Preparing your answer…', 'माइक्रोफ़ोन बंद है। जवाब ढूँढ रहा हूँ…', 'Mic off · Jawaab dhoondh raha hoon…'));
      try {
        const result = await this.options.onQuestion(question);
        if (this.turn !== turn) return;
        if (document.hidden || !this.host?.isConnected || !this.canSpeak) return this.stop();
        const text = typeof result === 'string' ? result : result?.answer;
        if (!text) return this.stop();
        this.speak(text, turn);
      } catch {
        if (this.turn === turn) this.stop(this.t('No answer received. Try again or type.', 'जवाब नहीं मिला। फिर कोशिश करें या लिखें।'));
      }
    }

    callout(text) {
      if (this.enabled && !this.active) this.say(text);
    }

    say(text) {
      if (!this.canSpeak || !text || document.hidden || this.listening || this.phase === 'answer') return;
      this.stop();
      this.speak(text, this.turn);
    }

    speak(text, turn) {
      const pieces = speechText(text, this.lang).slice(0,2400).match(/.{1,180}(?:\s+|$)|.{1,180}/g) || [];
      const failed = () => this.stop(this.t('Speech output unavailable. Read the answer on screen.', 'आवाज़ उपलब्ध नहीं है। स्क्रीन पर जवाब पढ़ें।'));
      const next = () => {
        if (this.turn !== turn) return;
        if (document.hidden) return this.stop();
        if (!pieces.length) {
          if (!this.handsFree) return this.stop();
          // Leave a short quiet interval so the speaker never feeds the microphone.
          this.state('wait', this.t('Mic off · Listening resumes shortly…','थोड़ी देर में फिर सुनूँगा…'));
          this.timer = setTimeout(() => this.listen(turn), 500);
          return;
        }
        this.state('speak', this.t('Speaking · Mic off', 'जवाब बोल रहा हूँ। माइक्रोफ़ोन बंद है।', 'Bol raha hoon · Mic off'));
        try {
          const utterance = this.utterance = new window.SpeechSynthesisUtterance(pieces.shift());
          utterance.lang = locale[this.lang];
          utterance.rate = this.radio ? 1.09 : 1;
          utterance.pitch = this.radio ? .84 : 1;
          utterance.onend = () => {
            if (this.utterance !== utterance) return;
            clearTimeout(this.timeout);
            this.utterance = null;
            next();
          };
          utterance.onerror = () => { if (this.utterance === utterance) failed(); };
          this.timeout = setTimeout(() => { if (this.utterance === utterance) failed(); }, 45000);
          window.speechSynthesis.speak(utterance);
        } catch { failed(); }
      };
      next();
    }
  }

  window.CompanionVoice = CompanionVoice;
})();
