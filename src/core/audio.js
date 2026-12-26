/** Chiptune music and sound effects, synthesized live. No audio files. */
let ac, master, musicGain, sfxGain, timer, cur, step = 0, next = 0, want = null;
export const audio = { music: 0.5, sfx: 0.7 };
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const freq = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (m[2] - 4) * 12 - 9) / 12); };

// Each token is an eighth note: a pitch, "-" to hold, "." to rest. Bass entries last a whole bar.
const TRACKS = {
  title: { bpm: 84, wave: 'triangle', lead: 'E5 - G5 - B5 - A5 G5 | F#5 - - D5 A5 - - - | G5 - E5 - C5 - D5 E5 | D5 - - - - - . . | E5 - G5 - B5 - D6 - | C6 - B5 A5 G5 - E5 - | A5 - G5 F#5 D5 - F#5 - | E5 - - - - - . .', bass: 'E3 D3 C3 G2 E3 C3 D3 E3', minor: [1, 0, 0, 0, 1, 0, 0, 1] },
  town: { bpm: 104, wave: 'square', lead: 'G4 - B4 D5 - B4 C5 - | A4 - C5 E5 - D5 C5 - | B4 - D5 G5 - F#5 E5 D5 | C5 - A4 - D5 - - . | G4 - B4 D5 - B4 E5 - | C5 - E5 G5 - E5 D5 C5 | B4 - D5 - C5 - A4 - | G4 - - - . . . .', bass: 'G2 A2 G2 D3 E3 C3 D3 G2', minor: [0, 1, 0, 0, 1, 0, 0, 0] },
  world: { bpm: 118, wave: 'square', lead: 'D5 - - A4 D5 E5 F5 - | E5 - C5 - A4 - - - | A#4 - - D5 F5 - E5 D5 | C5 - D5 E5 A4 - - . | D5 - - A4 D5 E5 F5 G5 | A5 - G5 F5 E5 - C5 - | A#4 - D5 - C5 - E5 - | D5 - - - - - . .', bass: 'D3 A2 A#2 A2 D3 F2 A#2 D3', minor: [1, 1, 0, 0, 1, 0, 0, 1], drums: 1 },
  dungeon: { bpm: 88, wave: 'triangle', lead: 'A4 . . C5 . . B4 . | G#4 . . . . . . . | A4 . . E5 . . D#5 . | E5 - - - . . . . | F5 . . E5 . . C5 . | B4 . . . G#4 . . . | A4 . C5 . B4 . G#4 . | A4 - - - . . . .', bass: 'A2 E2 A2 E2 F2 E2 E2 A2', minor: [1, 0, 1, 0, 0, 0, 0, 1] },
  ember: { bpm: 100, wave: 'square', lead: 'E4 - - B4 A4 - G4 - | A4 - F4 - E4 - - - | E4 - - B4 C5 - B4 A4 | B4 - - - - - . . | C5 - - B4 A4 - G4 A4 | B4 - G4 - E4 - - - | F4 - A4 - C5 - B4 A4 | G#4 - B4 - E4 - - .', bass: 'E2 F2 A2 E2 A2 E2 F2 E2', minor: [1, 0, 1, 0, 1, 1, 0, 0], drums: 1 },
  cinderhold: { bpm: 92, wave: 'triangle', lead: 'A4 - C5 - E5 - D5 C5 | B4 - - G4 A4 - - - | C5 - E5 - G5 - F5 E5 | E5 - D5 - B4 - - . | F5 - E5 D5 C5 - A4 - | E5 - D5 C5 B4 - G4 - | A4 - B4 C5 D5 - B4 G#4 | A4 - - - - - . .', bass: 'A2 G2 C3 G2 F2 C3 E2 A2', minor: [1, 0, 0, 0, 0, 0, 0, 1] },
  delve: { bpm: 96, wave: 'triangle', lead: 'E4 . G4 . B4 . A#4 . | B4 - - . . . G4 . | E4 . G4 . C5 . B4 . | A#4 - - . . . . . | E5 . . D5 . . B4 . | C5 . . B4 . . G4 . | F4 . A4 . B4 . D#5 . | E5 - - - . . . .', bass: 'E2 E2 C2 F#2 E2 C2 B1 E2', minor: [1, 1, 0, 0, 1, 0, 0, 1], drums: 1 },
  battle: { bpm: 152, wave: 'square', lead: 'A4 A4 C5 A4 E5 - D5 C5 | B4 - G4 B4 D5 - - - | A4 A4 C5 A4 F5 - E5 D5 | E5 - - B4 G#4 - B4 - | C5 C5 E5 C5 G5 - F5 E5 | D5 - B4 D5 G5 - - - | F5 E5 D5 C5 B4 - G#4 - | A4 - C5 - E5 - A5 -', bass: 'A2 G2 F2 E2 C3 G2 E2 A2', minor: [1, 0, 0, 0, 0, 0, 0, 1], drums: 2, arp: 1 },
  boss: { bpm: 164, wave: 'sawtooth', lead: 'E5 - E5 F5 E5 - B4 - | C5 - B4 A4 B4 - - - | E5 - E5 G5 F#5 - D#5 - | E5 - - - B4 - E5 - | A5 - G5 F#5 G5 - E5 - | F5 - E5 D5 E5 - C5 - | B4 - D#5 - F#5 - A5 - | G5 - F#5 - E5 - - -', bass: 'E2 C3 B2 E2 A2 F2 B2 E2', minor: [1, 0, 0, 1, 1, 0, 0, 1], drums: 2, arp: 1 },
};
const song = {};
for (const [k, t] of Object.entries(TRACKS)) song[k] = { ...t, L: t.lead.replaceAll('|', ' ').split(/\s+/), B: t.bass.split(' ') };

export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    musicGain = ac.createGain(); sfxGain = ac.createGain(); musicGain.connect(master); sfxGain.connect(master); setVolumes();
    timer = setInterval(tick, 60);
    document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
  }
  if (ac.state === 'suspended') ac.resume();
  if (want && want !== cur) play(want);
}
export function setVolumes() { if (!ac) return; musicGain.gain.value = audio.music * 0.5; sfxGain.gain.value = audio.sfx; }
export function play(name) { want = name; if (!ac || cur === name) return; cur = name; step = 0; next = ac.currentTime + 0.08; }

function note(f, t, d, wave, vol, out = musicGain, slide = 0) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol * 0.8, t + d * 0.55); g.gain.linearRampToValueAtTime(0, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
}
let nbuf;
function hiss(t, d, vol, type = 'highpass', f = 5000, out = musicGain) {
  if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = nbuf; s.loop = true; b.type = type; b.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d);
}
function tick() {
  if (!cur || ac.state !== 'running') return;
  const s = song[cur], e = 30 / s.bpm; if (next < ac.currentTime) next = ac.currentTime + 0.02;
  while (next < ac.currentTime + 0.25) {
    const i = step % s.L.length, bar = (i / 8) | 0, q = i % 8, n = s.L[i];
    if (n !== '.' && n !== '-') { let len = 1; while (s.L[i + len] === '-') len++; note(freq(n), next, e * len * 0.92, s.wave, s.wave === 'triangle' ? 0.24 : s.wave === 'sawtooth' ? 0.08 : 0.1); }
    const root = freq(s.B[bar]), third = s.minor[bar] ? 6 / 5 : 5 / 4;
    if (q % 2 === 0) note(q === 4 ? root * 1.5 : root, next, e * 1.7, 'triangle', 0.3);
    if (s.arp || q % 2) note(root * 2 * [1, third, 1.5, 2][(step * (s.arp ? 1 : 3)) % 4], next, e * 0.8, 'square', 0.028);
    if (s.drums) { if (q % 4 === 0) note(120, next, 0.1, 'sine', 0.4, musicGain, 0.35); if (s.drums > 1 && q % 4 === 2) hiss(next, 0.12, 0.16, 'highpass', 1800); if (q % 2) hiss(next, 0.04, 0.06); }
    next += e; step++;
  }
}
const SFX = {
  move: (t) => note(620, t, 0.05, 'square', 0.06, sfxGain), ok: (t) => { note(700, t, 0.05, 'square', 0.09, sfxGain); note(1050, t + 0.05, 0.08, 'square', 0.09, sfxGain); }, back: (t) => note(420, t, 0.09, 'square', 0.08, sfxGain, 0.7),
  no: (t) => note(160, t, 0.14, 'square', 0.12, sfxGain), talk: (t) => note(420 + Math.random() * 80, t, 0.03, 'square', 0.03, sfxGain), hop: (t) => note(260, t, 0.16, 'square', 0.1, sfxGain, 2.2), splash: (t) => hiss(t, 0.25, 0.25, 'bandpass', 900, sfxGain),
  pipe_t: (t) => note(131, t, 0.9, 'triangle', 0.35, sfxGain), pipe_u: (t) => note(392, t, 0.7, 'triangle', 0.28, sfxGain), pipe_v: (t) => note(262, t, 0.8, 'triangle', 0.3, sfxGain), pipe_w: (t) => { note(784, t, 0.9, 'triangle', 0.24, sfxGain); note(1175, t + 0.05, 0.8, 'sine', 0.08, sfxGain); },
  hit: (t) => { hiss(t, 0.14, 0.5, 'lowpass', 1800, sfxGain); note(180, t, 0.1, 'square', 0.16, sfxGain, 0.4); }, crit: (t) => { hiss(t, 0.25, 0.6, 'lowpass', 3000, sfxGain); note(320, t, 0.2, 'sawtooth', 0.2, sfxGain, 0.25); }, block: (t) => note(900, t, 0.08, 'triangle', 0.25, sfxGain, 0.8),
  fire: (t) => { hiss(t, 0.45, 0.45, 'lowpass', 1200, sfxGain); note(140, t, 0.4, 'sawtooth', 0.1, sfxGain, 2); }, ice: (t) => [1500, 1900, 2400].forEach((f, i) => note(f, t + i * 0.05, 0.16, 'triangle', 0.14, sfxGain, 0.8)), bolt: (t) => { hiss(t, 0.2, 0.5, 'highpass', 2500, sfxGain); note(1600, t, 0.2, 'sawtooth', 0.14, sfxGain, 0.12); },
  magic: (t) => [500, 750, 1000].forEach((f, i) => note(f, t + i * 0.04, 0.2, 'sine', 0.16, sfxGain, 1.4)), heal: (t) => [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * 0.07, 0.2, 'triangle', 0.18, sfxGain)), buff: (t) => [440, 660, 880].forEach((f, i) => note(f, t + i * 0.05, 0.12, 'square', 0.07, sfxGain)), debuff: (t) => note(500, t, 0.3, 'square', 0.08, sfxGain, 0.4),
  arrow: (t) => { hiss(t, 0.12, 0.3, 'bandpass', 3000, sfxGain); note(900, t, 0.1, 'triangle', 0.1, sfxGain, 0.4); }, quake: (t) => { hiss(t, 0.6, 0.7, 'lowpass', 300, sfxGain); note(60, t, 0.5, 'square', 0.2, sfxGain, 0.6); }, ko: (t) => note(300, t, 0.5, 'square', 0.14, sfxGain, 0.2),
  chest: (t) => [392, 523, 659, 784].forEach((f, i) => note(f, t + i * 0.08, 0.15, 'square', 0.09, sfxGain)), coin: (t) => { note(988, t, 0.06, 'square', 0.08, sfxGain); note(1319, t + 0.06, 0.2, 'square', 0.08, sfxGain); }, door: (t) => note(200, t, 0.12, 'triangle', 0.3, sfxGain, 0.6),
  encounter: (t) => [0, 1, 2, 3, 4].forEach((i) => note(300 + i * 160, t + i * 0.07, 0.07, 'sawtooth', 0.12, sfxGain)), level: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, t + i * 0.09, 0.22, 'square', 0.1, sfxGain)), quest: (t) => [659, 784, 988].forEach((f, i) => note(f, t + i * 0.1, 0.24, 'triangle', 0.22, sfxGain)),
  win: (t) => [[523, 0], [523, 0.12], [523, 0.24], [523, 0.36], [415, 0.6], [466, 0.84], [523, 1.08], [466, 1.26], [523, 1.38]].forEach(([f, d], i) => { note(f, t + d, i === 8 ? 0.8 : 0.13, 'square', 0.12, sfxGain); note(f * 0.75, t + d, i === 8 ? 0.8 : 0.13, 'triangle', 0.16, sfxGain); }), join: (t) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * 0.13, 0.26, 'square', 0.1, sfxGain)),
};
export function sfx(name) { if (ac && ac.state === 'running' && audio.sfx > 0) SFX[name]?.(ac.currentTime + 0.005); }
export const stopMusic = () => { cur = null; want = null; };
