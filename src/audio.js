// WebAudio 合成音效与氛围音乐，无外部资源
export class Sfx {
  constructor() { this.on = true; this.last = {}; }
  init() { if (this.c) { this.c.resume(); return; } try { const c = this.c = new AudioContext(); this.m = c.createGain(); this.m.gain.value = this.on ? 0.5 : 0; const k = c.createDynamicsCompressor(); this.m.connect(k).connect(c.destination); const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.n = n; this.beat = 0; this.next = c.currentTime + 0.2; } catch { this.c = null; } }
  toggle() { this.on = !this.on; if (this.m) this.m.gain.value = this.on ? 0.5 : 0; return this.on; }
  tone(f, f2, d, type = 'sine', v = 0.2, at = 0, atk = 0.005) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.m); o.start(t); o.stop(t + d + 0.02); }
  noise(d, f, f2, v = 0.2, q = 1, at = 0, type = 'bandpass') { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.n; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(this.m); s.start(t, Math.random() * 0.5); s.stop(t + d); }
  play(n) {
    if (!this.c || !this.on || this.c.state !== 'running') return; const t = this.c.currentTime, gap = { slash: 0.09, arrow: 0.07, arcane: 0.1, holy: 0.12, die: 0.1, heal: 0.25, hurt: 0.35 }[n] || 0.05; if (t - (this.last[n] || 0) < gap) return; this.last[n] = t;
    const T = (...a) => this.tone(...a), Z = (...a) => this.noise(...a);
    switch (n) {
      case 'slash': Z(0.12, 3200, 1200, 0.07, 2); T(900, 500, 0.08, 'triangle', 0.03); break; case 'arrow': Z(0.1, 1800, 4200, 0.04, 3); break;
      case 'arcane': T(300, 80, 0.3, 'sawtooth', 0.05); Z(0.25, 900, 200, 0.08); break; case 'holy': T(1200, 1600, 0.25, 'sine', 0.03); break;
      case 'die': Z(0.2, 700, 180, 0.07, 1.5); break; case 'heal': T(880, 1320, 0.4, 'sine', 0.035); break; case 'hurt': T(140, 60, 0.4, 'triangle', 0.22); T(620, 420, 0.4, 'sine', 0.05); break;
      case 'join': [523, 659, 784].forEach((f, i) => T(f, f, 0.3, 'triangle', 0.07, i * 0.07)); break; case 'ult': [392, 523, 784, 1046].forEach((f, i) => T(f, f * 1.01, 0.6, 'triangle', 0.08, i * 0.05)); Z(0.7, 400, 3000, 0.06); break;
      case 'boom': T(120, 30, 0.9, 'sine', 0.55); Z(0.9, 900, 80, 0.4, 0.6); break; case 'horn': for (const [f, a] of [[146.8, 0], [220, 0.35]]) { T(f, f, 1.3, 'sawtooth', 0.08, a, 0.12); T(f * 1.005, f, 1.3, 'square', 0.04, a, 0.12); } break;
      case 'doom': T(55, 48, 3, 'sawtooth', 0.25, 0, 0.5); T(58, 50, 3, 'sawtooth', 0.2, 0, 0.5); break; case 'vote': T(700, 1100, 0.15, 'square', 0.05); break; case 'nova': [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, f, 1.6, 'sine', 0.08, i * 0.06, 0.05)); break;
      case 'win': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => { T(f, f, 0.9, 'triangle', 0.1, i * 0.18); T(f / 2, f / 2, 0.9, 'sawtooth', 0.04, i * 0.18); }); break; case 'lose': [330, 294, 262, 196].forEach((f, i) => T(f, f * 0.98, 1.4, 'sawtooth', 0.07, i * 0.4, 0.08)); break;
    }
  }
  music(intense) { // 简单的小调和弦铺底 + 战鼓
    if (!this.c || !this.on || this.c.state !== 'running') return; const c = this.c; if (this.next < c.currentTime - 1) this.next = c.currentTime + 0.1;
    while (this.next < c.currentTime + 0.35) { const at = this.next - c.currentTime, b = this.beat++, ch = [[146.8, 174.6, 220], [116.5, 146.8, 174.6], [130.8, 164.8, 196], [110, 138.6, 164.8]][(b >> 3) % 4];
      if (b % 8 === 0) for (const f of ch) { this.tone(f, f, 4, 'triangle', 0.035, at, 0.8); this.tone(f * 1.004, f, 4, 'sawtooth', 0.008, at, 1); }
      if (b % 2 === 0 || intense) this.tone(ch[(b * 5) % 3] * (b % 4 === 3 ? 4 : 2), ch[(b * 5) % 3] * 2, 0.5, 'sine', 0.022, at);
      if (intense && [0, 3, 4, 6].includes(b % 8)) { this.tone(95, 42, 0.32, 'sine', b % 4 ? 0.14 : 0.26, at); this.noise(0.07, 300, 120, 0.08, 1, at); } this.next += intense ? 0.42 : 0.52; }
  }
}
