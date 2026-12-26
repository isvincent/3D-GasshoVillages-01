// Tone.js：環境聲、音效、原創配樂（日本音階）。第一次手勢後才載入
let T = null;
export class Audio {
  constructor() { this.on = localStorage.gsSound !== '0'; this.vol = +(localStorage.gsVol ?? .7); this.music = localStorage.gsMusic !== '0'; this.season = 'autumn'; this.place = 'valley'; this.hour = 15; this.q = []; }
  async start() { if (this.ready || this.loading || !this.on) return; this.loading = true; try { T = await import('tone/build/esm/index.js'); await T.start(); this.build(); this.ready = true; this.refresh(); } catch (e) { console.warn('audio', e); } this.loading = false; }
  build() {
    this.master = new T.Gain(this.vol).toDestination(); this.duckG = new T.Gain(1).connect(this.master); this.rev = new T.Reverb({ decay: 4.5, wet: 1 }).connect(this.duckG); this.dry = new T.Gain(.9).connect(this.duckG); const send = this.send = new T.Gain(.3).connect(this.rev);
    const out = (n, s = .3) => { n.connect(this.dry); const g = new T.Gain(s).connect(this.rev); n.connect(g); return n; };
    // 風、水
    this.windF = new T.AutoFilter({ frequency: .06, baseFrequency: 160, octaves: 2.2 }).start(); this.windG = new T.Gain(0); new T.Noise('pink').start().chain(this.windF, this.windG, this.dry); this.watF = new T.Filter(900, 'bandpass'); this.watF.Q.value = .5; this.watG = new T.Gain(0); new T.Noise('white').start().chain(this.watF, this.watG, this.dry); this.rainG = new T.Gain(0); new T.Noise('white').start().chain(new T.Filter(2600, 'highpass'), this.rainG, this.dry);
    this.jetG = new T.Gain(0); new T.Noise('white').start().chain(new T.Filter(1300, 'bandpass'), this.jetG, this.dry);
    // 樂器
    this.koto = out(new T.PolySynth(T.FMSynth, { harmonicity: 2.01, modulationIndex: 7, envelope: { attack: .002, decay: 1.1, sustain: 0, release: 1.2 }, modulationEnvelope: { attack: .002, decay: .22, sustain: 0, release: .3 }, volume: -17 }), .5);
    this.fue = out(new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .09, decay: .2, sustain: .7, release: .6 }, volume: -19 }), .7); this.vib = new T.Vibrato(5, .09); this.fue.disconnect(); this.fue.chain(this.vib); out(this.vib, .7);
    this.drum = out(new T.MembraneSynth({ pitchDecay: .06, octaves: 4, envelope: { attack: .001, decay: .7, sustain: 0, release: .4 }, volume: -5 }), .35);
    this.wood = out(new T.MembraneSynth({ pitchDecay: .008, octaves: 2, envelope: { attack: .001, decay: .09, sustain: 0, release: .05 }, volume: -8 }), .3);
    this.clk = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: .001, decay: .035, sustain: 0 }, volume: -18 }); this.clkF = new T.Filter(3400, 'bandpass'); this.clk.connect(this.clkF); out(this.clkF, .25);
    this.bellS = [1, 2.02, 2.74, 4.1, 5.43].map((r, i) => out(new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .004, decay: 7 / (1 + i * .75), sustain: 0, release: 2 }, volume: -9 - i * 5 }), .5)); this.bellR = [1, 2.02, 2.74, 4.1, 5.43];
    this.bird = out(new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .012, decay: .09, sustain: .1, release: .05 }, volume: -25 }), .8); this.ins = new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: .02, decay: .05, sustain: .5, release: .05 }, volume: -44 }); out(this.ins, .3);
    this.timer = setInterval(() => this.ambient(), 900); this.mt = setInterval(() => this.compose(), 3400);
  }
  set(k, v) { this[k] = v; if (k === 'vol') { localStorage.gsVol = v; this.master?.gain.rampTo(v, .1); } if (k === 'on') { localStorage.gsSound = v ? 1 : 0; if (v) this.start(); this.master?.gain.rampTo(v ? this.vol : 0, .25); } if (k === 'music') localStorage.gsMusic = v ? 1 : 0; this.refresh(); }
  duck(d) { this.duckG?.gain.rampTo(d ? .38 : 1, .5); }
  refresh() { if (!this.ready) return; const w = this.season === 'winter'; this.windG.gain.rampTo(w ? .16 : .07, 2); this.watG.gain.rampTo({ ogi: .02, sug: .035, ain: .008, lab: 0, valley: .012 }[this.place] ?? .01, 2); this.rainG.gain.rampTo(this.weather === 'rain' ? .05 : 0, 1.5); }
  ok() { return this.ready && this.on && document.visibilityState === 'visible'; }
  ambient() { if (!this.ok()) return; const n = T.now() + .05, day = this.hour > 5 && this.hour < 18.5, s = this.season; try { if (day && (s === 'spring' || s === 'summer' || s === 'autumn') && Math.random() < (s === 'spring' ? .5 : .22)) { const f = 2100 + Math.random() * 1500, k = 2 + Math.random() * 4 | 0; for (let i = 0; i < k; i++) this.bird.triggerAttackRelease(f * (1 + (i % 2) * .12), .06, n + i * .13); } else if (s === 'summer' && day) { for (let i = 0; i < 12; i++) this.ins.triggerAttackRelease(4100, .03, n + i * .06, .5); } else if (!day && (s === 'autumn' || s === 'summer') && Math.random() < .7) { for (let i = 0; i < 5; i++) this.ins.triggerAttackRelease(4600, .035, n + i * .09, .6); } } catch { } }
  /** 都節音階隨機樂句 */
  compose() { if (!this.ok() || !this.music || this.song) return; const S = this.season === 'winter' ? ['D4', 'Eb4', 'G4', 'A4', 'Bb4', 'D5', 'Eb5', 'G5'] : ['D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5'], n = T.now() + .1; let i = this.mi ?? 3, t = 0; const len = 3 + Math.random() * 4 | 0; try { for (let k = 0; k < len; k++) { i = Math.max(0, Math.min(7, i + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); this.koto.triggerAttackRelease(S[i], 1, n + t, .35 + Math.random() * .4); if (Math.random() < .15) this.koto.triggerAttackRelease(S[Math.max(0, i - 3)], 1, n + t + .04, .3); t += [.32, .32, .64, .48][Math.random() * 4 | 0]; } if (Math.random() < .3) this.koto.triggerAttackRelease('D3', 2, n, .5); } catch { } this.mi = i; }
  play(f) { this.start().then?.(() => this.ok() && f(T.now() + .02)); if (this.ok()) return; }
  fx(f) { if (this.ok()) { try { f(T.now() + .02); } catch { } } else if (this.on && !this.ready) this.start(); }
  bell() { this.fx(n => this.bellS.forEach((s, i) => s.triggerAttackRelease(98 * this.bellR[i], 6, n + .3))); }
  chime() { this.fx(n => this.bellS.slice(0, 3).forEach((s, i) => s.triggerAttackRelease(392 * this.bellR[i], 4, n))); }
  knock() { this.fx(n => this.wood.triggerAttackRelease('G2', .1, n)); }
  clap() { this.fx(n => { for (const t of [1.6, 2.2]) { this.clk.triggerAttackRelease(.03, n + t); this.clk.triggerAttackRelease(.03, n + t + .03); } }); }
  splash() { this.fx(n => { this.jetG.gain.setValueAtTime(.09, n); this.jetG.gain.linearRampToValueAtTime(0, n + 1.2); }); }
  fire() { this.fx(n => { for (let i = 0; i < 9; i++) this.clk.triggerAttackRelease(.02, n + i * .12 + Math.random() * .06, .3 + Math.random() * .6); }); }
  creak() { this.fx(n => { for (let i = 0; i < 5; i++) this.wood.triggerAttackRelease(['C2', 'D2', 'B1'][i % 3], .1, n + i * .55, .35); }); }
  taiko(k = 4) { this.fx(n => { for (let i = 0; i < k; i++) this.drum.triggerAttackRelease(i % 3 ? 'E1' : 'C1', .5, n + i * .42, i % 3 ? .5 : .95); }); }
  water(on) { this.fx(n => this.jetG.gain.rampTo(on ? .2 : 0, 1.6)); }
  loop(id, on, bar, beat) { clearInterval(this.lp); this.song = on ? id : null; if (!on) return; let k = 0; const go = () => { if (!this.ok()) { if (this.on) this.start(); return; } const n = T.now() + .1; try { bar(n, k++); } catch { } }; go(); this.lp = setInterval(go, beat); }
  matsuri(on) { const F = ['D5', 'E5', 'G5', 'E5', 'D5', 'B4', 'A4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', 'G4', 'A4', 'B4']; this.loop('m', on, (n, k) => { for (let i = 0; i < 8; i++) { this.drum.triggerAttackRelease(i % 4 === 0 ? 'C1' : 'F1', .3, n + i * .25, i % 4 ? .35 : .85); if (i % 2) this.wood.triggerAttackRelease('C4', .05, n + i * .25, .4); } for (let i = 0; i < 4; i++) this.fue.triggerAttackRelease(F[(k * 4 + i) % 16], .42, n + i * .5, .7); }, 2000); }
  kokiriko(on) { const F = [['A4', 1], ['C5', 1], ['D5', 2], ['C5', 1], ['A4', 1], ['G4', 2], ['E4', 1], ['G4', 1], ['A4', 2], ['G4', 1], ['E4', 1], ['D4', 2]]; this.loop('k', on, (n, k) => { const p = (k % 2) * 6; let t = 0; for (let i = 0; i < 6; i++) { const [q, d] = F[p + i]; this.fue.triggerAttackRelease(q, d * .36, n + t, .7); t += d * .4; } for (let i = 0; i < 8; i++) { this.wood.triggerAttackRelease(i % 2 ? 'E4' : 'B3', .04, n + i * .4, .5); if (i % 4 === 0) this.drum.triggerAttackRelease('D1', .3, n + i * .4, .6); if (i % 4 === 2) for (let s = 0; s < 14; s++) this.clk.triggerAttackRelease(.012, n + i * .4 + s * .013, .5); } }, 3200); }
}
