// 語音導覽：僅使用臺灣中文（zh-TW）語音；沒有時改以字幕計時播放
export class Speech {
  constructor() { this.on = localStorage.gsVoice !== '0'; this.rate = +(localStorage.gsRate ?? 1); this.id = 0; const f = () => { const v = globalThis.speechSynthesis?.getVoices() || []; const z = v.filter(o => /zh[-_]TW|zh[-_]Hant[-_]TW/i.test(o.lang)); this.voice = z.find(o => /Natural|Online|HsiaoChen|HsiaoYu|Google|Yating|Meijia/i.test(o.name)) || z[0] || null; this.checked = v.length > 0; }; f(); globalThis.speechSynthesis?.addEventListener?.('voiceschanged', f); }
  static split(t) { return t.match(/[^。！？]+[。！？」]*/g).map(s => s.trim()).filter(Boolean); }
  stop() { this.id++; clearTimeout(this.t); clearInterval(this.k); try { speechSynthesis.cancel(); } catch { } this.busy = false; this.paused = false; this.res?.(false); this.res = null; }
  /** 逐句朗讀；onS(i) 通知目前句子；回傳是否完整播完 */
  say(text, onS = () => { }) {
    this.stop(); const id = ++this.id, S = Speech.split(text); this.busy = true; return new Promise((res) => { this.res = res; let i = 0; const next = () => { if (id !== this.id) return; if (i >= S.length) { this.busy = false; this.res = null; res(true); return; } const s = S[i]; onS(i, s); const dur = (s.length / 4.6 + .7) / this.rate * 1000; let done = false; const fin = () => { if (done || id !== this.id) return; done = true; clearTimeout(this.t); i++; this.t = setTimeout(next, 220); };
      if (this.on && this.voice) { const u = new SpeechSynthesisUtterance(s.replace(/（[^）]*）/g, '')); u.voice = this.voice; u.lang = 'zh-TW'; u.rate = this.rate; u.onend = fin; u.onerror = (e) => { if (e.error === 'canceled' || e.error === 'interrupted') return; this.t = setTimeout(fin, dur); }; this.u = u; speechSynthesis.speak(u); this.t = setTimeout(fin, dur * 2.4 + 5000); } else this.t = setTimeout(fin, dur); }; next(); });
  }
  set(k, v) { this[k] = v; localStorage[k === 'on' ? 'gsVoice' : 'gsRate'] = k === 'on' ? (v ? 1 : 0) : v; }
}
