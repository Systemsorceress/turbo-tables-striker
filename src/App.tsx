import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  Trophy,
  Flame,
  Zap,
  RotateCcw,
  Check,
  Lock,
  ChevronRight,
  Award,
  BookOpen,
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'SUDDEN_DEATH'
  | 'SUDDEN_DEATH_DONE'
  | 'CHAMPION';

interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  tables: (7 | 8 | 9)[];
  goalsNeeded: number;
  shotClock: number;
  defenders: number;
  defenderSpeed: number;
  goalieMode: 'static' | 'slow' | 'active' | 'boss';
  shuffleInterval: number;
  movingGoals: boolean;
  boostPads: boolean;
  foggy: boolean;
  counterAttackPenalty: boolean;
  goldenBallChance: number;
  instantRespawn: boolean;
  wideZones: boolean;
}

interface FactStats {
  consecutiveCorrect: number;
  correct: number;
  misses: number;
}

interface SaveData {
  highScore: number;
  unlockedLevel: number;
  suddenDeathUnlocked: boolean;
  suddenDeathBest: number;
  factStats: Record<string, FactStats>;
  totalSecondsPlayed: number;
}

interface MathPrompt {
  a: 7 | 8 | 9;
  b: number;
  answer: number;
  key: string;
  options: number[];
  correctIndex: number;
}

interface HudState {
  score: number;
  streak: number;
  rapidCombo: number;
  fireMode: boolean;
  levelGoals: number;
  goalsNeeded: number;
  shotClock: number;
  maxShotClock: number;
  promptText: string;
  options: number[];
  isGoldenBall: boolean;
  sdTimeLeft: number;
  sdGoals: number;
  sdScore: number;
  sdCombo: number;
  fogRevealed: boolean;
  jumpReady: boolean;
  jumpCooldownPct: number;
  turboEnergy: number;
  hasBall: boolean;
}

const SAVE_KEY = 'turbo_tables_striker_789_v1';
const CANVAS_W = 1200;
const CANVAS_H = 720;

const PITCH = {
  left: 64,
  right: 1022,
  top: 72,
  bottom: 648,
  midX: 543,
  midY: 360,
  goalX: 1022,
  goalDepth: 104,
};

const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Warm-Up Pitch',
    subtitle: '7s Table · Static goalie · Wide target zones · 12s clock',
    tables: [7],
    goalsNeeded: 12,
    shotClock: 12,
    defenders: 0,
    defenderSpeed: 0,
    goalieMode: 'static',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: false,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: true,
  },
  {
    id: 2,
    name: 'Rookie Dribbler',
    subtitle: '8s Table · 1 patrolling box defender',
    tables: [8],
    goalsNeeded: 12,
    shotClock: 11,
    defenders: 1,
    defenderSpeed: 120,
    goalieMode: 'slow',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: false,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 3,
    name: 'Curveball Corner',
    subtitle: '9s Table · Target zones shuffle every 4s',
    tables: [9],
    goalsNeeded: 12,
    shotClock: 11,
    defenders: 1,
    defenderSpeed: 130,
    goalieMode: 'slow',
    shuffleInterval: 4.0,
    movingGoals: false,
    boostPads: false,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 4,
    name: 'Mix-Up Match',
    subtitle: '7s & 8s Mixed · Moving goalie + 1 chasing defender',
    tables: [7, 8],
    goalsNeeded: 14,
    shotClock: 10,
    defenders: 1,
    defenderSpeed: 165,
    goalieMode: 'active',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: false,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 5,
    name: 'Defender Dash',
    subtitle: '7s, 8s & 9s · 2 defenders + Pitch speed boost pads',
    tables: [7, 8, 9],
    goalsNeeded: 14,
    shotClock: 10,
    defenders: 2,
    defenderSpeed: 165,
    goalieMode: 'active',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: true,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 6,
    name: 'Moving Goalposts',
    subtitle: '7s, 8s & 9s · Target zones slide along the goal line',
    tables: [7, 8, 9],
    goalsNeeded: 14,
    shotClock: 10,
    defenders: 1,
    defenderSpeed: 175,
    goalieMode: 'active',
    shuffleInterval: 0,
    movingGoals: true,
    boostPads: true,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 7,
    name: 'Lightning Blitz',
    subtitle: '7s, 8s & 9s · 7s shot clock + Instant ball respawn',
    tables: [7, 8, 9],
    goalsNeeded: 15,
    shotClock: 7,
    defenders: 1,
    defenderSpeed: 185,
    goalieMode: 'active',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: true,
    foggy: false,
    counterAttackPenalty: false,
    goldenBallChance: 0.2,
    instantRespawn: true,
    wideZones: false,
  },
  {
    id: 8,
    name: 'Foggy Finals',
    subtitle: '7s, 8s & 9s · Numbers reveal when crossing midfield',
    tables: [7, 8, 9],
    goalsNeeded: 15,
    shotClock: 9,
    defenders: 2,
    defenderSpeed: 180,
    goalieMode: 'active',
    shuffleInterval: 0,
    movingGoals: false,
    boostPads: true,
    foggy: true,
    counterAttackPenalty: false,
    goldenBallChance: 0.2,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 9,
    name: 'Pro Keeper Boss',
    subtitle: '7s, 8s & 9s · Fast boss keeper + Counter-attack penalty',
    tables: [7, 8, 9],
    goalsNeeded: 16,
    shotClock: 9,
    defenders: 2,
    defenderSpeed: 195,
    goalieMode: 'boss',
    shuffleInterval: 5.0,
    movingGoals: false,
    boostPads: true,
    foggy: false,
    counterAttackPenalty: true,
    goldenBallChance: 0.25,
    instantRespawn: false,
    wideZones: false,
  },
  {
    id: 10,
    name: 'World Cup Champion',
    subtitle: 'All 7, 8, 9 ×1–10 · Shifting zones + 3× Golden Balls',
    tables: [7, 8, 9],
    goalsNeeded: 18,
    shotClock: 8.5,
    defenders: 2,
    defenderSpeed: 205,
    goalieMode: 'boss',
    shuffleInterval: 3.5,
    movingGoals: true,
    boostPads: true,
    foggy: false,
    counterAttackPenalty: true,
    goldenBallChance: 0.45,
    instantRespawn: true,
    wideZones: false,
  },
];

// ============================================================================
// PERSISTENCE & FACT ENGINE
// ============================================================================

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
        unlockedLevel:
          typeof parsed.unlockedLevel === 'number'
            ? Math.min(10, Math.max(1, parsed.unlockedLevel))
            : 1,
        suddenDeathUnlocked: Boolean(parsed.suddenDeathUnlocked),
        suddenDeathBest:
          typeof parsed.suddenDeathBest === 'number' ? parsed.suddenDeathBest : 0,
        factStats: parsed.factStats && typeof parsed.factStats === 'object' ? parsed.factStats : {},
        totalSecondsPlayed:
          typeof parsed.totalSecondsPlayed === 'number' ? parsed.totalSecondsPlayed : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    highScore: 0,
    unlockedLevel: 1,
    suddenDeathUnlocked: false,
    suddenDeathBest: 0,
    factStats: {},
    totalSecondsPlayed: 0,
  };
}

function writeSaveData(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function buildDistractors(a: number, b: number, answer: number): number[] {
  const candidates = new Set<number>();

  candidates.add(answer + 1);
  candidates.add(answer - 1);
  candidates.add(answer + 2);
  candidates.add(answer - 2);
  candidates.add(answer + a);
  candidates.add(answer - a);
  candidates.add(answer + b);
  candidates.add(answer - b);
  candidates.add((a - 1) * b);
  candidates.add((a + 1) * b);

  if (answer >= 10 && answer < 100) {
    const tens = Math.floor(answer / 10);
    const ones = answer % 10;
    const flipped = ones * 10 + tens;
    if (flipped !== answer && flipped > 0) {
      candidates.add(flipped);
    }
  }

  candidates.add(answer + 10);
  candidates.add(answer - 10);

  const pool = Array.from(candidates).filter((n) => n > 0 && n !== answer && n <= 110);

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const prioritized = pool.filter(
    (n) =>
      Math.abs(n - answer) <= 10 ||
      Math.abs(n - answer) === a ||
      Math.abs(n - answer) === b ||
      (answer >= 10 && n === (answer % 10) * 10 + Math.floor(answer / 10))
  );

  const chosen: number[] = [];
  for (const val of prioritized) {
    if (chosen.length < 3 && !chosen.includes(val)) chosen.push(val);
  }
  for (const val of pool) {
    if (chosen.length < 3 && !chosen.includes(val)) chosen.push(val);
  }
  while (chosen.length < 3) {
    const fallback = answer + chosen.length + 3;
    if (!chosen.includes(fallback) && fallback !== answer) chosen.push(fallback);
  }
  return chosen;
}

function createPrompt(
  tables: (7 | 8 | 9)[],
  factStats: Record<string, FactStats>,
  requeueQueue: { a: 7 | 8 | 9; b: number; dueIn: number }[],
  lastKey: string
): MathPrompt {
  for (const item of requeueQueue) {
    item.dueIn -= 1;
  }

  let picked: { a: 7 | 8 | 9; b: number } | null = null;

  const readyIdx = requeueQueue.findIndex(
    (item) => item.dueIn <= 0 && `${item.a}x${item.b}` !== lastKey
  );
  if (readyIdx !== -1) {
    const item = requeueQueue.splice(readyIdx, 1)[0];
    picked = { a: item.a, b: item.b };
  }

  if (!picked) {
    const missedInScope: { a: 7 | 8 | 9; b: number; misses: number }[] = [];
    for (const a of tables) {
      for (let b = 1; b <= 10; b++) {
        const key = `${a}x${b}`;
        const st = factStats[key];
        if (st && st.misses > 0 && st.consecutiveCorrect < 3 && key !== lastKey) {
          missedInScope.push({ a, b, misses: st.misses });
        }
      }
    }
    if (missedInScope.length > 0 && Math.random() < 0.55) {
      missedInScope.sort((x, y) => y.misses - x.misses);
      const topSlice = missedInScope.slice(0, Math.min(4, missedInScope.length));
      const choice = topSlice[Math.floor(Math.random() * topSlice.length)];
      picked = { a: choice.a, b: choice.b };
    }
  }

  if (!picked) {
    const candidates: { a: 7 | 8 | 9; b: number; weight: number }[] = [];
    for (const a of tables) {
      for (let b = 1; b <= 10; b++) {
        const key = `${a}x${b}`;
        if (key === lastKey) continue;
        const st = factStats[key];
        const mastered = st && st.consecutiveCorrect >= 3;
        const baseW = b >= 6 && b <= 9 ? 2.2 : 1.3;
        const w = mastered ? 0.6 : baseW;
        candidates.push({ a, b, weight: w });
      }
    }
    const totalW = candidates.reduce((acc, c) => acc + c.weight, 0);
    let r = Math.random() * totalW;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) {
        picked = { a: c.a, b: c.b };
        break;
      }
    }
    if (!picked) {
      picked = { a: tables[0], b: 7 };
    }
  }

  const answer = picked.a * picked.b;
  const distractors = buildDistractors(picked.a, picked.b, answer);
  const options = [answer, ...distractors];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const correctIndex = options.indexOf(answer);

  return {
    a: picked.a,
    b: picked.b,
    answer,
    key: `${picked.a}x${picked.b}`,
    options,
    correctIndex,
  };
}

// ============================================================================
// WEB AUDIO API SOUND ENGINE
// ============================================================================

class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
  }

  public kick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public jumpTackle() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public dash() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public whistle() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(2750, now);
    osc2.frequency.setValueAtTime(2830, now);

    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(90, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gain.gain.setValueAtTime(0.12, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    lfo.stop(now + 0.35);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  }

  public cheer(big = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * (big ? 0.85 : 0.48));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.linearRampToValueAtTime(1400, now + 0.25);
    filter.Q.value = 1.2;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(big ? 0.22 : 0.14, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (big ? 0.82 : 0.46));

    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public fireMode() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(filter).connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public buzzer() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(145, now);
    osc2.frequency.setValueAtTime(153, now);
    osc1.frequency.linearRampToValueAtTime(98, now + 0.3);
    osc2.frequency.linearRampToValueAtTime(102, now + 0.3);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc1.connect(g);
    osc2.connect(g);
    g.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.33);
    osc2.stop(now + 0.33);
  }

  public block() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public tick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public levelUp() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [
      { f: 523.25, t: 0, d: 0.12 },
      { f: 659.25, t: 0.11, d: 0.12 },
      { f: 783.99, t: 0.22, d: 0.12 },
      { f: 1046.5, t: 0.34, d: 0.45 },
    ];
    fanfare.forEach((n) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.16, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }
}

const sfx = new SoundFX();

// ============================================================================
// ARTICULATED 2D SOCCER PLAYER RENDERER
// ============================================================================

interface PlayerRenderOpts {
  x: number;
  y: number;
  angle: number;
  stride: number;
  jerseyPrimary: string;
  jerseyStripe: string;
  shortsColor: string;
  skinColor: string;
  hairColor: string;
  numberLabel: string;
  jumpHeight: number;
  isTackling: boolean;
  kickProgress: number; // 0..1
  isGoalie?: boolean;
  isBoss?: boolean;
  stunTime?: number;
  auraColor?: string;
  timeSec: number;
}

function drawArticulatedPlayer(ctx: CanvasRenderingContext2D, o: PlayerRenderOpts) {
  ctx.save();

  // Ground shadow (shrinks & shifts when jumping!)
  const shadowScale = Math.max(0.55, 1 - o.jumpHeight * 0.015);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(
    o.x + o.jumpHeight * 0.25,
    o.y + 18,
    20 * shadowScale,
    9 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Translate to player body (lifted by jumpHeight)
  ctx.translate(o.x, o.y - o.jumpHeight);

  // Stunned indicator (when defenders are jump-tackled!)
  if (o.stunTime && o.stunTime > 0) {
    ctx.globalAlpha = 0.72;
    for (let s = 0; s < 3; s++) {
      const sa = o.timeSec * 6 + (s * Math.PI * 2) / 3;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * 20, -24 + Math.sin(sa) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Aura ring (Fire Mode, Turbo, or Jump Tackle!)
  if (o.auraColor) {
    ctx.fillStyle = o.auraColor;
    ctx.beginPath();
    ctx.arc(0, 0, 29 + Math.sin(o.timeSec * 14) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotate sprite to face movement / aim direction
  ctx.rotate(o.angle);

  // Subtle squash/stretch when jump-tackling or kicking
  if (o.isTackling) {
    ctx.scale(1.24, 0.86);
  }

  const legSwing = Math.sin(o.stride) * 10;
  const kickSwing = o.kickProgress > 0 ? Math.sin(o.kickProgress * Math.PI) * 17 : 0;

  // --- LEGS & CLEATS (drawn underneath torso) ---
  // Left leg
  const leftLegX = o.isTackling ? 16 : -legSwing;
  const leftLegY = -8;
  ctx.strokeStyle = o.shortsColor;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, leftLegY);
  ctx.lineTo(leftLegX * 0.55, leftLegY);
  ctx.stroke();

  // Left sock
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(leftLegX * 0.55, leftLegY);
  ctx.lineTo(leftLegX, leftLegY);
  ctx.stroke();

  // Left cleat
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(leftLegX + 3, leftLegY, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Right leg (kicking leg)
  const rightLegX = o.isTackling ? 21 : legSwing + kickSwing;
  const rightLegY = 8;
  ctx.strokeStyle = o.shortsColor;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, rightLegY);
  ctx.lineTo(rightLegX * 0.55, rightLegY);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(rightLegX * 0.55, rightLegY);
  ctx.lineTo(rightLegX, rightLegY);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(rightLegX + 3, rightLegY, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- ARMS & HANDS / KEEPER GLOVES ---
  const armSwing = Math.sin(o.stride) * 6;
  const armSpread = o.isGoalie ? 21 : o.isTackling ? 17 : 15;
  const armFwdLeft = o.isGoalie ? 7 : o.isTackling ? 10 : armSwing;
  const armFwdRight = o.isGoalie ? 7 : o.isTackling ? 10 : -armSwing;

  // Jersey sleeves + bare arms
  ctx.lineCap = 'round';
  [
    { sy: -13, fx: armFwdLeft, ty: -armSpread },
    { sy: 13, fx: armFwdRight, ty: armSpread },
  ].forEach((arm) => {
    ctx.strokeStyle = o.jerseyPrimary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, arm.sy);
    ctx.lineTo(arm.fx * 0.4, arm.ty * 0.85);
    ctx.stroke();

    ctx.strokeStyle = o.skinColor;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(arm.fx * 0.4, arm.ty * 0.85);
    ctx.lineTo(arm.fx, arm.ty);
    ctx.stroke();

    if (o.isGoalie) {
      // Oversized padded keeper gloves
      ctx.fillStyle = o.isBoss ? '#F43F5E' : '#FACC15';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(arm.fx + 2, arm.ty, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = o.skinColor;
      ctx.beginPath();
      ctx.arc(arm.fx, arm.ty, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // --- TORSO / JERSEY ---
  ctx.fillStyle = o.jerseyPrimary;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-11, -15, 22, 30, 8);
  ctx.fill();
  ctx.stroke();

  // Center kit stripe
  ctx.fillStyle = o.jerseyStripe;
  ctx.fillRect(-10, -4, 20, 8);

  // White collar highlight
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(4, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // --- HEAD & HAIR / HEADBAND ---
  ctx.fillStyle = o.skinColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(4, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap on back/top of head so facing direction is crystal clear
  ctx.fillStyle = o.hairColor;
  ctx.beginPath();
  ctx.arc(2, 0, 9.2, Math.PI * 0.55, Math.PI * 1.45);
  ctx.closePath();
  ctx.fill();

  // Athletic headband on striker & boss keeper
  if (!o.isGoalie || o.isBoss) {
    ctx.strokeStyle = o.jerseyStripe;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(4, 0, 8.6, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  // Eyes looking forward
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(9.5, -3, 1.4, 0, Math.PI * 2);
  ctx.arc(9.5, 3, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Upright crisp jersey number tag right above/below shoulders so it never spins upside down
  ctx.save();
  ctx.translate(o.x, o.y - o.jumpHeight);
  ctx.font = '800 12px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-10, -32, 20, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(o.numberLabel, 0, -25);
  ctx.restore();
}

// ============================================================================
// GAME ENGINE TYPES
// ============================================================================

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'rect' | 'star';
  rot: number;
  vRot: number;
}

interface Popup {
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Defender {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  stride: number;
  radius: number;
  role: 'patrol' | 'chase';
  patrolMinY: number;
  patrolMaxY: number;
  patrolDir: number;
  stunTimer: number;
  jersey: number;
  skin: string;
  hair: string;
}

interface BoostPad {
  x: number;
  y: number;
  radius: number;
  cooldown: number;
}

interface NetNode {
  rx: number;
  ry: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface CrowdMember {
  x: number;
  y: number;
  color: string;
  phase: number;
  speed: number;
  row: 'top' | 'bottom';
}

interface ZoneRect {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  value: number;
  flash: number;
  flashColor: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(() =>
    loadSaveData().unlockedLevel
  );
  const [muted, setMuted] = useState(false);
  const [showMasteryModal, setShowMasteryModal] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [justUnlockedSD, setJustUnlockedSD] = useState(false);
  const [lastCompletedLevel, setLastCompletedLevel] = useState<LevelConfig>(LEVELS[0]);

  const [hud, setHud] = useState<HudState>({
    score: 0,
    streak: 0,
    rapidCombo: 0,
    fireMode: false,
    levelGoals: 0,
    goalsNeeded: 12,
    shotClock: 12,
    maxShotClock: 12,
    promptText: '7 × 6 = ?',
    options: [42, 43, 36, 48],
    isGoldenBall: false,
    sdTimeLeft: 30,
    sdGoals: 0,
    sdScore: 0,
    sdCombo: 0,
    fogRevealed: true,
    jumpReady: true,
    jumpCooldownPct: 100,
    turboEnergy: 100,
    hasBall: true,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenRef = useRef<GameScreen>('TITLE');
  const saveRef = useRef<SaveData>(saveData);
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualInputRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    turbo: false,
  });

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    saveRef.current = saveData;
    writeSaveData(saveData);
  }, [saveData]);

  // Session timer
  useEffect(() => {
    const id = window.setInterval(() => {
      if (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH') {
        setSessionSeconds((s) => s + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Live simulation state
  const simRef = useRef({
    level: LEVELS[0],
    score: 0,
    streak: 0,
    rapidCombo: 0,
    promptElapsed: 0,
    levelGoals: 0,
    shotClock: 12,
    lastTickSecond: 99,
    prompt: createPrompt([7], {}, [], ''),
    requeueQueue: [] as { a: 7 | 8 | 9; b: number; dueIn: number }[],
    isGoldenBall: false,
    roundResetTimer: 0,
    shuffleTimer: 0,
    goalSlidePhase: 0,
    shakeTime: 0,
    shakeMag: 0,
    bannerText: '',
    bannerSub: '',
    bannerColor: '#FACC15',
    bannerTimer: 0,

    // Player
    player: {
      x: 240,
      y: 360,
      vx: 0,
      vy: 0,
      radius: 21,
      angle: 0,
      jumpTackleTimer: 0,
      jumpTackleDuration: 0.34,
      jumpTackleCooldown: 0,
      jumpTackleMaxCd: 1.15,
      kickTimer: 0,
      turboEnergy: 100,
      boostTimer: 0,
      stride: 0,
    },

    // Ball
    ball: {
      x: 270,
      y: 360,
      vx: 0,
      vy: 0,
      radius: 13,
      owner: 'player' as 'player' | 'none' | 'counter',
      rotation: 0,
      trail: [] as { x: number; y: number; fire: boolean; gold: boolean; rapid: boolean }[],
      targetZoneHint: -1,
      isRapidShot: false,
    },

    // Goalie
    goalie: {
      x: 984,
      y: 360,
      vy: 0,
      stride: 0,
      radius: 23,
      diveTimer: 0,
    },

    defenders: [] as Defender[],
    boostPads: [] as BoostPad[],
    zones: [] as ZoneRect[],
    particles: [] as Particle[],
    popups: [] as Popup[],
    netNodes: [] as NetNode[],
    crowd: [] as CrowdMember[],

    // Sudden death state
    sdTimeLeft: 30,
    sdGoals: 0,
    sdScore: 0,
    sdCombo: 0,
  });

  // Initialize crowd & net spring mesh
  useEffect(() => {
    const sim = simRef.current;
    const crowdColors = ['#FACC15', '#38BDF8', '#F43F5E', '#FFFFFF', '#34D399', '#FB923C'];
    const crowd: CrowdMember[] = [];
    for (let x = 76; x <= 1124; x += 22) {
      crowd.push({
        x: x + (Math.random() * 8 - 4),
        y: 22 + Math.random() * 26,
        color: crowdColors[Math.floor(Math.random() * crowdColors.length)],
        phase: Math.random() * Math.PI * 2,
        speed: 3 + Math.random() * 3,
        row: 'top',
      });
      crowd.push({
        x: x + (Math.random() * 8 - 4),
        y: 672 + Math.random() * 28,
        color: crowdColors[Math.floor(Math.random() * crowdColors.length)],
        phase: Math.random() * Math.PI * 2,
        speed: 3 + Math.random() * 3,
        row: 'bottom',
      });
    }
    sim.crowd = crowd;

    const netNodes: NetNode[] = [];
    const cols = 4;
    const rows = 14;
    for (let c = 0; c <= cols; c++) {
      for (let r = 0; r <= rows; r++) {
        const rx = PITCH.goalX + (c / cols) * PITCH.goalDepth;
        const ry = 84 + (r / rows) * (CANVAS_H - 168);
        netNodes.push({ rx, ry, x: rx, y: ry, vx: 0, vy: 0 });
      }
    }
    sim.netNodes = netNodes;
  }, []);

  const syncHud = useCallback(() => {
    const sim = simRef.current;
    const fogRevealed = !sim.level.foggy || sim.player.x >= PITCH.midX;
    const cdPct = Math.min(
      100,
      Math.max(
        0,
        (1 - sim.player.jumpTackleCooldown / sim.player.jumpTackleMaxCd) * 100
      )
    );
    setHud({
      score: sim.score,
      streak: sim.streak,
      rapidCombo: sim.rapidCombo,
      fireMode: sim.streak >= 3,
      levelGoals: sim.levelGoals,
      goalsNeeded: sim.level.goalsNeeded,
      shotClock: Math.max(0, sim.shotClock),
      maxShotClock: sim.level.shotClock,
      promptText: `${sim.prompt.a} × ${sim.prompt.b} = ?`,
      options: [...sim.prompt.options],
      isGoldenBall: sim.isGoldenBall,
      sdTimeLeft: Math.max(0, sim.sdTimeLeft),
      sdGoals: sim.sdGoals,
      sdScore: sim.sdScore,
      sdCombo: sim.sdCombo,
      fogRevealed,
      jumpReady: sim.player.jumpTackleCooldown <= 0,
      jumpCooldownPct: cdPct,
      turboEnergy: Math.round(sim.player.turboEnergy),
      hasBall: sim.ball.owner === 'player',
    });
  }, []);

  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speedRange: [number, number],
      shape: 'circle' | 'rect' | 'star' = 'rect'
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0.5 + Math.random() * 0.65,
          maxLife: 1.15,
          size: shape === 'rect' ? 5 + Math.random() * 6 : 3 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
        });
      }
    },
    []
  );

  const addPopup = useCallback(
    (x: number, y: number, text: string, color: string, subtext?: string, scale = 1) => {
      simRef.current.popups.push({
        x,
        y,
        vy: -58,
        text,
        subtext,
        color,
        life: 1.1,
        maxLife: 1.1,
        scale,
      });
    },
    []
  );

  const deformNet = useCallback((hitX: number, hitY: number, forceX: number) => {
    for (const node of simRef.current.netNodes) {
      const dist = Math.hypot(node.rx - hitX, node.ry - hitY);
      if (dist < 135) {
        const falloff = 1 - dist / 135;
        node.vx += forceX * falloff;
        node.vy += (node.ry - hitY) * 1.45 * falloff;
      }
    }
  }, []);

  const buildZones = useCallback((prompt: MathPrompt, level: LevelConfig, phase: number) => {
    const sim = simRef.current;
    const totalSpan = level.wideZones ? 552 : 504;
    const gap = 12;
    const zoneH = (totalSpan - gap * 3) / 4;
    const baseTop = PITCH.midY - totalSpan / 2;
    const slideOffset = level.movingGoals ? Math.sin(phase * 1.35) * 34 : 0;

    sim.zones = prompt.options.map((val, idx) => ({
      index: idx,
      x: PITCH.goalX + 4,
      y: baseTop + idx * (zoneH + gap) + slideOffset,
      w: 84,
      h: zoneH,
      value: val,
      flash: 0,
      flashColor: '#FFFFFF',
    }));
  }, []);

  const resetRoundPositions = useCallback((level: LevelConfig, keepPlayerPos = false) => {
    const sim = simRef.current;
    if (!keepPlayerPos) {
      sim.player.x = 240;
      sim.player.y = PITCH.midY + (Math.random() * 140 - 70);
      sim.player.vx = 0;
      sim.player.vy = 0;
      sim.player.angle = 0;
    }
    sim.player.jumpTackleTimer = 0;
    sim.ball.owner = 'player';
    sim.ball.x = sim.player.x + 28;
    sim.ball.y = sim.player.y;
    sim.ball.vx = 0;
    sim.ball.vy = 0;
    sim.ball.trail = [];
    sim.ball.targetZoneHint = -1;
    sim.ball.isRapidShot = false;

    sim.goalie.x = 984;
    if (level.goalieMode === 'static') {
      sim.goalie.y = PITCH.midY;
    }

    sim.defenders.forEach((d, idx) => {
      if (!keepPlayerPos) {
        d.x = idx === 0 ? 700 : 850;
        d.y = idx === 0 ? 245 : 475;
        d.vx = 0;
        d.vy = 0;
      }
      d.stunTimer = 0;
    });
  }, []);

  const setupNextPrompt = useCallback(
    (level: LevelConfig, instantKeepPos = false) => {
      const sim = simRef.current;
      const nextP = createPrompt(
        level.tables,
        saveRef.current.factStats,
        sim.requeueQueue,
        sim.prompt.key
      );
      sim.prompt = nextP;
      sim.promptElapsed = 0;
      sim.shotClock = level.shotClock;
      sim.lastTickSecond = Math.ceil(level.shotClock);
      sim.shuffleTimer = level.shuffleInterval;
      sim.isGoldenBall =
        level.goldenBallChance > 0 && Math.random() < level.goldenBallChance;
      buildZones(nextP, level, sim.goalSlidePhase);
      resetRoundPositions(level, instantKeepPos);
      syncHud();
    },
    [buildZones, resetRoundPositions, syncHud]
  );

  const startLevel = useCallback(
    (levelId: number, resetScore = false) => {
      sfx.unlock();
      const level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
      const sim = simRef.current;
      sim.level = level;
      if (resetScore) {
        sim.score = 0;
        sim.streak = 0;
        sim.rapidCombo = 0;
      }
      sim.levelGoals = 0;
      sim.roundResetTimer = 0;
      sim.goalSlidePhase = 0;
      sim.player.turboEnergy = 100;
      sim.player.jumpTackleCooldown = 0;
      sim.particles = [];
      sim.popups = [];
      sim.bannerText = `LEVEL ${level.id}: ${level.name.toUpperCase()}`;
      sim.bannerSub = level.subtitle;
      sim.bannerColor = '#38BDF8';
      sim.bannerTimer = 2.0;

      sim.defenders = [];
      if (level.defenders >= 1) {
        sim.defenders.push({
          x: 700,
          y: 245,
          vx: 0,
          vy: 0,
          angle: Math.PI,
          stride: 0,
          radius: 21,
          role: level.id >= 4 ? 'chase' : 'patrol',
          patrolMinY: 130,
          patrolMaxY: 590,
          patrolDir: 1,
          stunTimer: 0,
          jersey: 4,
          skin: '#E0AC69',
          hair: '#1E293B',
        });
      }
      if (level.defenders >= 2) {
        sim.defenders.push({
          x: 850,
          y: 475,
          vx: 0,
          vy: 0,
          angle: Math.PI,
          stride: 0,
          radius: 21,
          role: 'patrol',
          patrolMinY: 140,
          patrolMaxY: 580,
          patrolDir: -1,
          stunTimer: 0,
          jersey: 5,
          skin: '#8D5524',
          hair: '#0F172A',
        });
      }

      sim.boostPads = level.boostPads
        ? [
            { x: 410, y: 185, radius: 24, cooldown: 0 },
            { x: 410, y: 535, radius: 24, cooldown: 0 },
            { x: 660, y: 360, radius: 24, cooldown: 0 },
          ]
        : [];

      setSelectedLevelId(level.id);
      setJustUnlockedSD(false);
      setupNextPrompt(level, false);
      setScreen('PLAYING');
      sfx.whistle();
    },
    [setupNextPrompt]
  );

  const startSuddenDeath = useCallback(() => {
    sfx.unlock();
    const sim = simRef.current;
    const sdLevel: LevelConfig = {
      ...LEVELS[9],
      id: 0,
      name: 'Sudden Death Shootout',
      tables: [7, 8, 9],
      shotClock: 30,
      defenders: 0,
      goalieMode: 'slow',
      shuffleInterval: 0,
      movingGoals: false,
      boostPads: false,
      foggy: false,
      counterAttackPenalty: false,
      goldenBallChance: 1,
      instantRespawn: true,
      wideZones: false,
    };
    sim.level = sdLevel;
    sim.defenders = [];
    sim.boostPads = [];
    sim.sdTimeLeft = 30;
    sim.sdGoals = 0;
    sim.sdScore = 0;
    sim.sdCombo = 0;
    sim.isGoldenBall = true;
    sim.particles = [];
    sim.popups = [];

    sim.player.x = 735;
    sim.player.y = PITCH.midY;
    sim.player.angle = 0;
    sim.goalie.x = 984;
    sim.goalie.y = PITCH.midY;

    const p = createPrompt([7, 8, 9], saveRef.current.factStats, sim.requeueQueue, '');
    sim.prompt = p;
    sim.promptElapsed = 0;
    buildZones(p, sdLevel, 0);
    sim.ball.owner = 'player';
    sim.ball.x = sim.player.x + 28;
    sim.ball.y = sim.player.y;
    sim.ball.vx = 0;
    sim.ball.vy = 0;
    sim.ball.trail = [];

    sim.bannerText = 'SUDDEN DEATH: 30s RAPID FIRE!';
    sim.bannerSub = 'Press 1–4 or tap the Answer Buttons to fire Golden Balls!';
    sim.bannerColor = '#FACC15';
    sim.bannerTimer = 2.0;

    setScreen('SUDDEN_DEATH');
    syncHud();
    sfx.whistle();
  }, [buildZones, syncHud]);

  const recordFactAttempt = useCallback((prompt: MathPrompt, isCorrect: boolean) => {
    const sim = simRef.current;
    const prevStats = saveRef.current.factStats[prompt.key] || {
      consecutiveCorrect: 0,
      correct: 0,
      misses: 0,
    };

    const nextFact: FactStats = isCorrect
      ? {
          consecutiveCorrect: prevStats.consecutiveCorrect + 1,
          correct: prevStats.correct + 1,
          misses: prevStats.misses,
        }
      : {
          consecutiveCorrect: 0,
          correct: prevStats.correct,
          misses: prevStats.misses + 1,
        };

    if (!isCorrect) {
      const alreadyQueued = sim.requeueQueue.some(
        (q) => q.a === prompt.a && q.b === prompt.b
      );
      if (!alreadyQueued) {
        sim.requeueQueue.push({
          a: prompt.a,
          b: prompt.b,
          dueIn: 2 + Math.floor(Math.random() * 2),
        });
      }
    }

    setSaveData((prev) => ({
      ...prev,
      factStats: {
        ...prev.factStats,
        [prompt.key]: nextFact,
      },
    }));
  }, []);

  // Trigger Jump Tackle move!
  const triggerJumpTackle = useCallback(() => {
    const sim = simRef.current;
    if (screenRef.current !== 'PLAYING' && screenRef.current !== 'SUDDEN_DEATH') return;
    if (sim.player.jumpTackleCooldown > 0 || sim.player.jumpTackleTimer > 0) return;

    sfx.unlock();
    sim.player.jumpTackleTimer = sim.player.jumpTackleDuration;
    sim.player.jumpTackleCooldown = sim.player.jumpTackleMaxCd;

    // Lunge forward in facing direction
    const lungeSpd = 690;
    sim.player.vx = Math.cos(sim.player.angle) * lungeSpd;
    sim.player.vy = Math.sin(sim.player.angle) * lungeSpd;

    sfx.jumpTackle();
    addPopup(sim.player.x, sim.player.y - 34, 'JUMP TACKLE!', '#38BDF8', undefined, 0.95);
    spawnParticles(
      sim.player.x,
      sim.player.y + 10,
      14,
      ['#E2E8F0', '#38BDF8', '#4ADE80'],
      [60, 190],
      'circle'
    );
    syncHud();
  }, [addPopup, spawnParticles, syncHud]);

  // Shoot ball toward a target zone (rapid-fire ready!)
  const shootBall = useCallback(
    (targetZoneIdx?: number, forceRapid = false) => {
      const sim = simRef.current;
      if (sim.roundResetTimer > 0) return;
      if (screenRef.current !== 'PLAYING' && screenRef.current !== 'SUDDEN_DEATH') return;

      const distToBall = Math.hypot(sim.player.x - sim.ball.x, sim.player.y - sim.ball.y);
      const canKick =
        sim.ball.owner === 'player' ||
        forceRapid ||
        screenRef.current === 'SUDDEN_DEATH' ||
        distToBall < 54;

      if (!canKick) {
        // Without the ball on Spacebar: automatically trigger Jump Tackle to go win it!
        triggerJumpTackle();
        return;
      }

      // Snap ball to striker foot if rapid-firing from quick answer button
      if (sim.ball.owner !== 'player' && forceRapid) {
        sim.ball.x = sim.player.x + Math.cos(sim.player.angle) * 28;
        sim.ball.y = sim.player.y + Math.sin(sim.player.angle) * 28;
      }

      sim.ball.owner = 'none';
      sim.player.kickTimer = 0.22;
      const isRapidAnswer = sim.promptElapsed <= 3.6;
      sim.ball.isRapidShot = isRapidAnswer;
      const shotSpeed =
        screenRef.current === 'SUDDEN_DEATH'
          ? 1350
          : isRapidAnswer
          ? 1220
          : 980;

      if (typeof targetZoneIdx === 'number' && sim.zones[targetZoneIdx]) {
        const z = sim.zones[targetZoneIdx];
        const tx = z.x + z.w * 0.45;
        const ty = z.y + z.h * 0.5;
        const angle = Math.atan2(ty - sim.ball.y, tx - sim.ball.x);
        sim.player.angle = angle;
        sim.ball.vx = Math.cos(angle) * shotSpeed;
        sim.ball.vy = Math.sin(angle) * shotSpeed;
        sim.ball.targetZoneHint = targetZoneIdx;
      } else {
        let aimAngle = sim.player.angle;
        const facingGoal = Math.cos(aimAngle) > -0.25;
        if (facingGoal && sim.zones.length === 4) {
          let bestIdx = 0;
          let bestDist = Infinity;
          const projY =
            sim.ball.y +
            Math.tan(Math.max(-0.85, Math.min(0.85, aimAngle))) *
              Math.max(40, PITCH.goalX - sim.ball.x);
          sim.zones.forEach((z, idx) => {
            const cy = z.y + z.h * 0.5;
            const d = Math.abs(cy - projY);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = idx;
            }
          });
          const z = sim.zones[bestIdx];
          aimAngle = Math.atan2(z.y + z.h * 0.5 - sim.ball.y, z.x + 28 - sim.ball.x);
          sim.ball.targetZoneHint = bestIdx;
        }
        sim.ball.vx = Math.cos(aimAngle) * shotSpeed;
        sim.ball.vy = Math.sin(aimAngle) * shotSpeed;
      }

      sim.shakeTime = 0.09;
      sim.shakeMag = isRapidAnswer ? 5.5 : 4;
      sfx.kick();
      spawnParticles(
        sim.ball.x,
        sim.ball.y,
        10,
        isRapidAnswer || sim.streak >= 3 || sim.isGoldenBall
          ? ['#FACC15', '#FB923C', '#38BDF8']
          : ['#FFFFFF', '#E2E8F0'],
        [80, 210],
        'circle'
      );
      syncHud();
    },
    [spawnParticles, syncHud, triggerJumpTackle]
  );

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current[code] = true;

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) &&
        (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH')
      ) {
        e.preventDefault();
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (screenRef.current === 'PLAYING') setScreen('PAUSED');
        else if (screenRef.current === 'PAUSED') setScreen('PLAYING');
        return;
      }

      if (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH') {
        if (code === 'Space' && !e.repeat) {
          sfx.unlock();
          shootBall();
        }
        if (
          !e.repeat &&
          (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyJ')
        ) {
          triggerJumpTackle();
        }
        if (!e.repeat && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
          sfx.unlock();
          const idx = Number(code.replace('Digit', '')) - 1;
          shootBall(idx, true);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [shootBall, triggerJumpTackle]);

  // Canvas pointer click/tap handler
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (screenRef.current !== 'PLAYING' && screenRef.current !== 'SUDDEN_DEATH') return;
      sfx.unlock();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

      const sim = simRef.current;
      let hitZone = -1;
      for (const z of sim.zones) {
        if (cx >= z.x - 50 && cx <= z.x + z.w + 45 && cy >= z.y - 8 && cy <= z.y + z.h + 8) {
          hitZone = z.index;
          break;
        }
      }

      if (hitZone !== -1) {
        shootBall(hitZone, true);
      } else {
        if (cx > PITCH.midX + 90) {
          let nearest = 0;
          let minD = Infinity;
          sim.zones.forEach((z, idx) => {
            const d = Math.abs(cy - (z.y + z.h * 0.5));
            if (d < minD) {
              minD = d;
              nearest = idx;
            }
          });
          shootBall(nearest, true);
        } else if (sim.ball.owner === 'player') {
          sim.player.angle = Math.atan2(cy - sim.player.y, cx - sim.player.x);
          shootBall();
        }
      }
    },
    [shootBall]
  );

  // ============================================================================
  // MAIN 60FPS GAME LOOP & CANVAS RENDERER
  // ============================================================================

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;

    const handleGoalScored = (zoneIdx: number) => {
      const sim = simRef.current;
      const zone = sim.zones[zoneIdx];
      if (!zone) return;
      const isCorrect = zone.index === sim.prompt.correctIndex;

      if (screenRef.current === 'SUDDEN_DEATH') {
        if (isCorrect) {
          recordFactAttempt(sim.prompt, true);
          sim.sdGoals += 1;
          sim.sdCombo += 1;
          const pts = 150 * Math.min(5, sim.sdCombo);
          sim.sdScore += pts;
          sim.score += pts;
          zone.flash = 0.4;
          zone.flashColor = '#22C55E';
          deformNet(zone.x + 25, zone.y + zone.h / 2, 360);
          spawnParticles(
            zone.x,
            zone.y + zone.h / 2,
            26,
            ['#FACC15', '#22C55E', '#FFFFFF', '#FB923C'],
            [110, 340],
            'rect'
          );
          addPopup(
            zone.x - 100,
            zone.y + zone.h / 2,
            `+${pts}`,
            '#FACC15',
            sim.sdCombo > 1 ? `RAPID ${sim.sdCombo}×!` : 'GOLDEN GOAL!',
            1.25
          );
          sim.shakeTime = 0.14;
          sim.shakeMag = 7;
          sfx.cheer(sim.sdCombo >= 3);

          if (sim.score > saveRef.current.highScore) {
            setSaveData((prev) => ({ ...prev, highScore: sim.score }));
          }

          const nextP = createPrompt(
            [7, 8, 9],
            saveRef.current.factStats,
            sim.requeueQueue,
            sim.prompt.key
          );
          sim.prompt = nextP;
          sim.promptElapsed = 0;
          buildZones(nextP, sim.level, 0);
          sim.ball.owner = 'player';
          sim.ball.x = sim.player.x + 28;
          sim.ball.y = sim.player.y;
          sim.ball.vx = 0;
          sim.ball.vy = 0;
          sim.ball.trail = [];
        } else {
          recordFactAttempt(sim.prompt, false);
          sim.sdCombo = 0;
          zone.flash = 0.45;
          zone.flashColor = '#EF4444';
          addPopup(
            zone.x - 110,
            zone.y + zone.h / 2,
            `${sim.prompt.a}×${sim.prompt.b}=${sim.prompt.answer}`,
            '#F87171',
            'MISS!'
          );
          sim.shakeTime = 0.16;
          sim.shakeMag = 8;
          sfx.buzzer();
          sim.ball.owner = 'player';
          sim.ball.x = sim.player.x + 28;
          sim.ball.y = sim.player.y;
          sim.ball.vx = 0;
          sim.ball.vy = 0;
        }
        syncHud();
        return;
      }

      // Standard Campaign Mode
      if (isCorrect) {
        recordFactAttempt(sim.prompt, true);
        sim.streak += 1;
        sim.levelGoals += 1;
        const isRapid = sim.promptElapsed <= 3.6;
        if (isRapid) sim.rapidCombo += 1;
        else sim.rapidCombo = 0;

        const wasFire = sim.streak - 1 >= 3;
        const nowFire = sim.streak >= 3;
        const fireMult = nowFire ? 2 : 1;
        const goldMult = sim.isGoldenBall ? 3 : 1;
        const rapidBonus = isRapid ? 50 * Math.min(4, sim.rapidCombo) : 0;
        const pts = 100 * fireMult * goldMult + rapidBonus;
        sim.score += pts;

        zone.flash = 0.55;
        zone.flashColor = '#22C55E';
        deformNet(zone.x + 35, zone.y + zone.h / 2, 440);
        spawnParticles(
          zone.x + 12,
          zone.y + zone.h / 2,
          nowFire ? 42 : 28,
          nowFire
            ? ['#FB923C', '#FACC15', '#EF4444', '#FFFFFF']
            : ['#22C55E', '#FACC15', '#38BDF8', '#FFFFFF'],
          [120, 390],
          'rect'
        );

        let sub = 'GOAL!';
        if (sim.isGoldenBall && nowFire) sub = 'GOLDEN FIRE 6×!';
        else if (sim.isGoldenBall) sub = 'GOLDEN BALL 3×!';
        else if (nowFire && isRapid) sub = `FIRE + RAPID ×${sim.rapidCombo}!`;
        else if (nowFire) sub = 'FIRE MODE 2×!';
        else if (isRapid) sub = `RAPID FIRE ×${sim.rapidCombo}!`;

        addPopup(
          zone.x - 115,
          zone.y + zone.h / 2,
          `+${pts}`,
          nowFire ? '#FB923C' : isRapid ? '#38BDF8' : '#4ADE80',
          sub,
          1.3
        );

        if (!wasFire && nowFire) {
          sfx.fireMode();
          sim.bannerText = 'FIRE MODE ACTIVATED!';
          sim.bannerSub = '2× Speed Boost & 2× Goal Points!';
          sim.bannerColor = '#FB923C';
          sim.bannerTimer = 1.7;
        } else {
          sfx.cheer(nowFire || sim.isGoldenBall || sim.rapidCombo >= 3);
        }

        sim.shakeTime = 0.16;
        sim.shakeMag = nowFire ? 9 : 6;

        if (sim.score > saveRef.current.highScore) {
          setSaveData((prev) => ({ ...prev, highScore: sim.score }));
        }

        if (sim.levelGoals >= sim.level.goalsNeeded) {
          const completed = sim.level;
          setLastCompletedLevel(completed);
          sfx.levelUp();
          const nextUnlocked = Math.min(
            10,
            Math.max(saveRef.current.unlockedLevel, completed.id + 1)
          );
          const unlocksSDNow = completed.id % 2 === 0;
          if (unlocksSDNow) setJustUnlockedSD(true);
          setSaveData((prev) => ({
            ...prev,
            highScore: Math.max(prev.highScore, sim.score),
            unlockedLevel: nextUnlocked,
            suddenDeathUnlocked: prev.suddenDeathUnlocked || unlocksSDNow,
          }));
          if (completed.id === 10) setScreen('CHAMPION');
          else setScreen('LEVEL_COMPLETE');
          syncHud();
          return;
        }

        if (sim.level.instantRespawn || isRapid) {
          // Rapid-fire instant reload keeps player position and flow unbroken!
          setupNextPrompt(sim.level, isRapid);
        } else {
          sim.roundResetTimer = 0.35;
        }
      } else {
        // Wrong answer shot
        recordFactAttempt(sim.prompt, false);
        sim.streak = 0;
        sim.rapidCombo = 0;
        zone.flash = 0.6;
        zone.flashColor = '#EF4444';
        sim.shakeTime = 0.22;
        sim.shakeMag = 9;
        sfx.buzzer();

        addPopup(
          zone.x - 130,
          zone.y + zone.h / 2,
          `WRONG! (${sim.prompt.a}×${sim.prompt.b}=${sim.prompt.answer})`,
          '#F87171',
          sim.level.counterAttackPenalty ? 'COUNTER-ATTACK -3s!' : 'STREAK LOST',
          1.05
        );

        if (sim.level.counterAttackPenalty) {
          sim.ball.owner = 'counter';
          sim.ball.x = PITCH.goalX - 50;
          sim.ball.y = zone.y + zone.h / 2;
          sim.ball.vx = -760;
          sim.ball.vy = (PITCH.midY - sim.ball.y) * 1.1;
          sim.bannerText = 'COUNTER-ATTACK PENALTY!';
          sim.bannerSub = 'Pro Keeper blasts it back · -3s on next clock!';
          sim.bannerColor = '#EF4444';
          sim.bannerTimer = 1.5;
          sim.roundResetTimer = 0.75;
        } else {
          sim.roundResetTimer = 0.5;
        }
      }
      syncHud();
    };

    const handleShotClockExpired = () => {
      const sim = simRef.current;
      recordFactAttempt(sim.prompt, false);
      sim.streak = 0;
      sim.rapidCombo = 0;
      sim.shakeTime = 0.2;
      sim.shakeMag = 7;
      sfx.buzzer();
      addPopup(
        sim.player.x,
        sim.player.y - 38,
        `TIME UP! ${sim.prompt.a}×${sim.prompt.b}=${sim.prompt.answer}`,
        '#F87171',
        'TRY AGAIN'
      );
      sim.roundResetTimer = 0.55;
      syncHud();
    };

    const update = (dt: number) => {
      const sim = simRef.current;
      const activeScreen = screenRef.current;

      const crowdExcitement =
        sim.streak >= 3 ||
        sim.rapidCombo >= 2 ||
        sim.bannerTimer > 0 ||
        activeScreen === 'SUDDEN_DEATH'
          ? 2.2
          : 1;
      for (const c of sim.crowd) {
        c.phase += dt * c.speed * crowdExcitement;
      }

      for (const node of sim.netNodes) {
        const kx = (node.rx - node.x) * 48;
        const ky = (node.ry - node.y) * 48;
        node.vx = (node.vx + kx * dt) * Math.pow(0.06, dt);
        node.vy = (node.vy + ky * dt) * Math.pow(0.06, dt);
        node.x += node.vx * dt;
        node.y += node.vy * dt;
      }

      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.25, dt);
        p.vy *= Math.pow(0.25, dt);
        p.rot += p.vRot * dt;
        p.life -= dt;
        if (p.life <= 0) sim.particles.splice(i, 1);
      }

      for (let i = sim.popups.length - 1; i >= 0; i--) {
        const pop = sim.popups[i];
        pop.y += pop.vy * dt;
        pop.life -= dt;
        if (pop.life <= 0) sim.popups.splice(i, 1);
      }

      if (sim.shakeTime > 0) sim.shakeTime = Math.max(0, sim.shakeTime - dt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
      if (sim.player.kickTimer > 0) sim.player.kickTimer = Math.max(0, sim.player.kickTimer - dt);
      if (sim.goalie.diveTimer > 0) sim.goalie.diveTimer = Math.max(0, sim.goalie.diveTimer - dt);

      for (const z of sim.zones) {
        if (z.flash > 0) z.flash = Math.max(0, z.flash - dt);
      }

      if (activeScreen !== 'PLAYING' && activeScreen !== 'SUDDEN_DEATH') {
        return;
      }

      sim.promptElapsed += dt;

      if (activeScreen === 'SUDDEN_DEATH') {
        sim.sdTimeLeft -= dt;
        if (sim.sdTimeLeft <= 0) {
          sim.sdTimeLeft = 0;
          sfx.whistle();
          setSaveData((prev) => ({
            ...prev,
            highScore: Math.max(prev.highScore, sim.score),
            suddenDeathBest: Math.max(prev.suddenDeathBest, sim.sdScore),
          }));
          setScreen('SUDDEN_DEATH_DONE');
          syncHud();
          return;
        }
      }

      if (sim.roundResetTimer > 0) {
        sim.roundResetTimer -= dt;
        if (sim.ball.owner !== 'player') {
          sim.ball.x += sim.ball.vx * dt;
          sim.ball.y += sim.ball.vy * dt;
          sim.ball.vx *= Math.pow(0.18, dt);
          sim.ball.vy *= Math.pow(0.18, dt);
        }
        if (sim.roundResetTimer <= 0) {
          const hadCounterPenalty = sim.ball.owner === 'counter';
          setupNextPrompt(sim.level, false);
          if (hadCounterPenalty) {
            sim.shotClock = Math.max(4.5, sim.level.shotClock - 3);
          }
        }
        return;
      }

      if (activeScreen === 'PLAYING') {
        sim.shotClock -= dt;
        const secCeil = Math.ceil(sim.shotClock);
        if (sim.shotClock > 0 && sim.shotClock <= 3.2 && secCeil < sim.lastTickSecond) {
          sim.lastTickSecond = secCeil;
          sfx.tick();
        }
        if (sim.shotClock <= 0) {
          handleShotClockExpired();
          return;
        }

        if (sim.level.shuffleInterval > 0) {
          sim.shuffleTimer -= dt;
          if (sim.shuffleTimer <= 0) {
            sim.shuffleTimer = sim.level.shuffleInterval;
            const paired = sim.zones.map((z, i) => ({
              val: z.value,
              isCorrect: i === sim.prompt.correctIndex,
            }));
            for (let i = paired.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [paired[i], paired[j]] = [paired[j], paired[i]];
            }
            sim.prompt.options = paired.map((p) => p.val);
            sim.prompt.correctIndex = paired.findIndex((p) => p.isCorrect);
            sim.zones.forEach((z, idx) => {
              z.value = paired[idx].val;
              z.flash = 0.25;
              z.flashColor = '#38BDF8';
            });
            syncHud();
          }
        }

        if (sim.level.movingGoals) {
          sim.goalSlidePhase += dt;
          const totalSpan = 504;
          const gap = 12;
          const zoneH = (totalSpan - gap * 3) / 4;
          const baseTop = PITCH.midY - totalSpan / 2;
          const slideOffset = Math.sin(sim.goalSlidePhase * 1.45) * 38;
          sim.zones.forEach((z, idx) => {
            z.y = baseTop + idx * (zoneH + gap) + slideOffset;
          });
        }
      }

      // Player Movement (Keyboard + Virtual Arcade Controller)
      const keys = keysRef.current;
      const virt = virtualInputRef.current;
      let ix = 0;
      let iy = 0;
      if (keys['ArrowLeft'] || keys['KeyA'] || virt.left) ix -= 1;
      if (keys['ArrowRight'] || keys['KeyD'] || virt.right) ix += 1;
      if (keys['ArrowUp'] || keys['KeyW'] || virt.up) iy -= 1;
      if (keys['ArrowDown'] || keys['KeyS'] || virt.down) iy += 1;

      if (ix !== 0 && iy !== 0) {
        const inv = 1 / Math.SQRT2;
        ix *= inv;
        iy *= inv;
      }

      if (sim.player.jumpTackleCooldown > 0) {
        sim.player.jumpTackleCooldown = Math.max(0, sim.player.jumpTackleCooldown - dt);
      }
      if (sim.player.jumpTackleTimer > 0) {
        sim.player.jumpTackleTimer = Math.max(0, sim.player.jumpTackleTimer - dt);
      }
      if (sim.player.boostTimer > 0) {
        sim.player.boostTimer = Math.max(0, sim.player.boostTimer - dt);
      }

      const turboHeld =
        (keys['KeyQ'] || keys['KeyK'] || virt.turbo) &&
        (ix !== 0 || iy !== 0) &&
        sim.player.turboEnergy > 4;

      if (turboHeld) {
        sim.player.turboEnergy = Math.max(0, sim.player.turboEnergy - 42 * dt);
      } else {
        sim.player.turboEnergy = Math.min(100, sim.player.turboEnergy + 24 * dt);
      }

      const isFire = sim.streak >= 3;
      const baseSpeed = 315;
      const speedMult =
        (isFire ? 2.0 : 1.0) *
        (sim.player.jumpTackleTimer > 0 ? 1.95 : 1.0) *
        (turboHeld ? 1.45 : 1.0) *
        (sim.player.boostTimer > 0 ? 1.5 : 1.0);
      const maxSpeed = baseSpeed * speedMult;

      if (activeScreen === 'SUDDEN_DEATH') {
        sim.player.vy = iy * 390;
        sim.player.y = Math.max(120, Math.min(600, sim.player.y + sim.player.vy * dt));
        sim.player.x = 735;
        sim.player.angle = 0;
        if (Math.abs(sim.player.vy) > 10) sim.player.stride += dt * 10;
      } else {
        if (sim.player.jumpTackleTimer <= 0) {
          const targetVx = ix * maxSpeed;
          const targetVy = iy * maxSpeed;
          const accel = ix !== 0 || iy !== 0 ? 15 : 11;
          sim.player.vx += (targetVx - sim.player.vx) * Math.min(1, accel * dt);
          sim.player.vy += (targetVy - sim.player.vy) * Math.min(1, accel * dt);
        }

        sim.player.x += sim.player.vx * dt;
        sim.player.y += sim.player.vy * dt;

        sim.player.x = Math.max(
          PITCH.left + sim.player.radius,
          Math.min(PITCH.goalX - 6, sim.player.x)
        );
        sim.player.y = Math.max(
          PITCH.top + sim.player.radius,
          Math.min(PITCH.bottom - sim.player.radius, sim.player.y)
        );

        const spd = Math.hypot(sim.player.vx, sim.player.vy);
        if (spd > 20 && sim.player.jumpTackleTimer <= 0) {
          sim.player.angle = Math.atan2(sim.player.vy, sim.player.vx);
          sim.player.stride += (spd / 150) * dt * 8;
        }

        if (
          (isFire || turboHeld || sim.player.boostTimer > 0 || sim.player.jumpTackleTimer > 0) &&
          spd > 90 &&
          Math.random() < 0.65
        ) {
          spawnParticles(
            sim.player.x - Math.cos(sim.player.angle) * 16,
            sim.player.y - Math.sin(sim.player.angle) * 16,
            1,
            isFire ? ['#FB923C', '#FACC15'] : ['#38BDF8', '#FFFFFF'],
            [15, 55],
            'circle'
          );
        }
      }

      // Boost pads
      for (const pad of sim.boostPads) {
        if (pad.cooldown > 0) {
          pad.cooldown -= dt;
        } else if (Math.hypot(sim.player.x - pad.x, sim.player.y - pad.y) < pad.radius + 18) {
          pad.cooldown = 5.0;
          sim.player.boostTimer = 2.6;
          sim.player.turboEnergy = 100;
          sfx.dash();
          addPopup(pad.x, pad.y - 20, 'TURBO PAD!', '#38BDF8');
          spawnParticles(pad.x, pad.y, 16, ['#38BDF8', '#FACC15', '#FFFFFF'], [80, 220], 'star');
        }
      }

      // Goalie AI
      const g = sim.goalie;
      if (sim.level.goalieMode === 'static') {
        g.y += (PITCH.midY - g.y) * Math.min(1, 3 * dt);
      } else {
        const gSpeed =
          sim.level.goalieMode === 'slow'
            ? 120
            : sim.level.goalieMode === 'active'
            ? 195
            : 275;
        const targetY =
          sim.ball.owner === 'none' && sim.ball.vx > 180
            ? Math.max(135, Math.min(585, sim.ball.y + sim.ball.vy * 0.12))
            : Math.max(150, Math.min(570, sim.player.y * 0.65 + PITCH.midY * 0.35));
        const diff = targetY - g.y;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), gSpeed * dt);
        g.y += step;
        g.stride += Math.abs(step) * 0.12;
      }

      // Defenders AI
      for (const d of sim.defenders) {
        if (d.stunTimer > 0) {
          d.stunTimer -= dt;
          continue;
        }
        if (d.role === 'patrol') {
          d.y += d.patrolDir * sim.level.defenderSpeed * dt;
          if (d.y > d.patrolMaxY) {
            d.y = d.patrolMaxY;
            d.patrolDir = -1;
          } else if (d.y < d.patrolMinY) {
            d.y = d.patrolMinY;
            d.patrolDir = 1;
          }
          const targetX = sim.player.x > 620 ? 750 : 815;
          const dx = (targetX - d.x) * Math.min(1, 1.5 * dt);
          d.x += dx;
          d.angle = Math.atan2(d.patrolDir * sim.level.defenderSpeed, dx * 10 - 40);
          d.stride += sim.level.defenderSpeed * dt * 0.055;
        } else {
          const tx = sim.ball.owner === 'player' ? sim.player.x + 14 : sim.ball.x;
          const ty = sim.ball.owner === 'player' ? sim.player.y : sim.ball.y;
          const dist = Math.hypot(tx - d.x, ty - d.y);
          if (dist > 4) {
            const spd = sim.level.defenderSpeed;
            d.vx = ((tx - d.x) / dist) * spd;
            d.vy = ((ty - d.y) / dist) * spd;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.angle = Math.atan2(d.vy, d.vx);
            d.stride += spd * dt * 0.055;
          }
          d.x = Math.max(360, Math.min(920, d.x));
          d.y = Math.max(PITCH.top + 25, Math.min(PITCH.bottom - 25, d.y));
        }

        // Jump Tackle & Body Check collision
        if (activeScreen === 'PLAYING') {
          const distP = Math.hypot(sim.player.x - d.x, sim.player.y - d.y);
          const reach = sim.player.jumpTackleTimer > 0 ? 58 : sim.player.radius + d.radius;
          if (distP < reach) {
            if (sim.player.jumpTackleTimer > 0 || isFire) {
              d.stunTimer = 1.65;
              d.x = Math.min(920, d.x + 36);
              sim.score += 25;
              sfx.block();
              addPopup(d.x, d.y - 28, 'JUMP TACKLED! +25', '#FACC15');
              spawnParticles(d.x, d.y, 16, ['#FACC15', '#38BDF8', '#FFFFFF'], [80, 210], 'star');
            } else if (sim.ball.owner === 'player') {
              sim.ball.owner = 'none';
              sim.ball.vx = -320;
              sim.ball.vy = (Math.random() - 0.5) * 260;
              d.stunTimer = 0.85;
              sim.shakeTime = 0.12;
              sim.shakeMag = 5;
              sfx.block();
              addPopup(d.x, d.y - 24, 'TACKLED!', '#F87171');
            }
          }
        }
      }

      // Ball physics
      const ball = sim.ball;
      if (ball.owner === 'player') {
        ball.x = sim.player.x + Math.cos(sim.player.angle) * 28;
        ball.y = sim.player.y + Math.sin(sim.player.angle) * 28;
        ball.rotation += Math.hypot(sim.player.vx, sim.player.vy) * dt * 0.04;

        if (ball.x >= PITCH.goalX - 2) {
          const hitZone = sim.zones.find(
            (z) => ball.y >= z.y - 6 && ball.y <= z.y + z.h + 6
          );
          if (hitZone) {
            handleGoalScored(hitZone.index);
            return;
          }
        }
      } else {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.vx *= Math.pow(0.65, dt);
        ball.vy *= Math.pow(0.65, dt);
        ball.rotation += Math.hypot(ball.vx, ball.vy) * dt * 0.05;

        const distPlayer = Math.hypot(ball.x - sim.player.x, ball.y - sim.player.y);
        const stealReach =
          sim.player.jumpTackleTimer > 0
            ? 56
            : sim.player.radius + ball.radius + 8;
        if (
          activeScreen === 'PLAYING' &&
          distPlayer < stealReach &&
          (sim.player.jumpTackleTimer > 0 || Math.hypot(ball.vx, ball.vy) < 460)
        ) {
          ball.owner = 'player';
        }

        if (ball.y < PITCH.top + ball.radius) {
          ball.y = PITCH.top + ball.radius;
          ball.vy = Math.abs(ball.vy) * 0.75;
        } else if (ball.y > PITCH.bottom - ball.radius) {
          ball.y = PITCH.bottom - ball.radius;
          ball.vy = -Math.abs(ball.vy) * 0.75;
        }
        if (ball.x < PITCH.left + ball.radius) {
          ball.x = PITCH.left + ball.radius;
          ball.vx = Math.abs(ball.vx) * 0.75;
        }

        // Rapid shots slice right past stunned defenders; active defenders can block normal shots
        if (activeScreen === 'PLAYING' && ball.vx > 0 && !ball.isRapidShot) {
          for (const d of sim.defenders) {
            if (
              d.stunTimer <= 0 &&
              Math.hypot(ball.x - d.x, ball.y - d.y) < d.radius + ball.radius
            ) {
              ball.vx = -Math.abs(ball.vx) * 0.45 - 120;
              ball.vy += (ball.y - d.y) * 5;
              d.stunTimer = 0.65;
              sfx.block();
              addPopup(d.x, d.y - 25, 'BLOCKED!', '#FBBF24');
              spawnParticles(ball.x, ball.y, 10, ['#FBBF24', '#FFFFFF'], [60, 160], 'circle');
              break;
            }
          }
        }

        // Goalie save check
        if (
          ball.vx > 80 &&
          !ball.isRapidShot &&
          Math.hypot(ball.x - g.x, ball.y - g.y) < g.radius + ball.radius
        ) {
          ball.vx = -Math.abs(ball.vx) * 0.48 - 140;
          ball.vy = (ball.y - g.y) * 8 + (Math.random() - 0.5) * 140;
          g.diveTimer = 0.35;
          sim.shakeTime = 0.1;
          sim.shakeMag = 5;
          sfx.block();
          addPopup(g.x - 30, g.y - 30, 'SAVED!', '#38BDF8');
          spawnParticles(ball.x, ball.y, 12, ['#38BDF8', '#FFFFFF'], [80, 190], 'circle');
          if (activeScreen === 'SUDDEN_DEATH') {
            ball.owner = 'player';
            ball.x = sim.player.x + 28;
            ball.y = sim.player.y;
            ball.vx = 0;
            ball.vy = 0;
          }
        }

        // Goal line crossing
        if (ball.x >= PITCH.goalX) {
          const hitZone = sim.zones.find(
            (z) => ball.y >= z.y - 6 && ball.y <= z.y + z.h + 6
          );
          if (hitZone) {
            handleGoalScored(hitZone.index);
            return;
          } else {
            ball.x = PITCH.goalX - ball.radius - 2;
            ball.vx = -Math.abs(ball.vx) * 0.6 - 100;
            sfx.block();
            addPopup(PITCH.goalX - 50, ball.y, 'POST!', '#CBD5E1');
            if (activeScreen === 'SUDDEN_DEATH') {
              ball.owner = 'player';
              ball.x = sim.player.x + 28;
              ball.y = sim.player.y;
              ball.vx = 0;
              ball.vy = 0;
            }
          }
        }
      }

      const ballSpd = Math.hypot(ball.vx, ball.vy);
      if (ballSpd > 180 || isFire || sim.isGoldenBall || ball.isRapidShot) {
        ball.trail.push({
          x: ball.x,
          y: ball.y,
          fire: isFire,
          gold: sim.isGoldenBall,
          rapid: ball.isRapidShot,
        });
        if (ball.trail.length > 15) ball.trail.shift();
        if (isFire && Math.random() < 0.7) {
          spawnParticles(ball.x, ball.y, 1, ['#FB923C', '#FACC15', '#EF4444'], [20, 75], 'circle');
        }
      } else if (ball.trail.length > 0) {
        ball.trail.shift();
      }
    };

    const draw = (nowMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sim = simRef.current;
      const isFire = sim.streak >= 3;
      const t = nowMs * 0.001;

      ctx.save();

      if (sim.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * sim.shakeMag * 2;
        const sy = (Math.random() - 0.5) * sim.shakeMag * 2;
        ctx.translate(sx, sy);
      }

      // 1. Stadium Background & Stands
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.fillStyle = '#141E33';
      ctx.fillRect(34, 8, CANVAS_W - 68, 52);
      ctx.fillRect(34, CANVAS_H - 60, CANVAS_W - 68, 52);

      for (const c of sim.crowd) {
        const bounce = Math.sin(c.phase) * (isFire ? 4.5 : 2.2);
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y + bounce, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(c.x - 4, c.y + bounce + 5, 8, 5);
      }

      // 2. Vibrant Mowed Turf Stripes
      const pitchW = PITCH.right - PITCH.left;
      const pitchH = PITCH.bottom - PITCH.top;
      const stripeCount = 12;
      const stripeW = pitchW / stripeCount;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(PITCH.left - 8, PITCH.top - 8, pitchW + 16, pitchH + 16, 10);
      ctx.clip();

      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#166534';
        ctx.fillRect(PITCH.left - 8 + i * stripeW, PITCH.top - 8, stripeW + 2, pitchH + 16);
      }

      const sheen = ctx.createRadialGradient(PITCH.midX, PITCH.midY, 60, PITCH.midX, PITCH.midY, 620);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
      ctx.fillStyle = sheen;
      ctx.fillRect(PITCH.left - 8, PITCH.top - 8, pitchW + 16, pitchH + 16);
      ctx.restore();

      // 3. Crisp Turf Lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(PITCH.left, PITCH.top, pitchW, pitchH);

      ctx.beginPath();
      ctx.moveTo(PITCH.midX, PITCH.top);
      ctx.lineTo(PITCH.midX, PITCH.bottom);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(PITCH.midX, PITCH.midY, 76, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(PITCH.midX, PITCH.midY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeRect(PITCH.right - 220, PITCH.midY - 190, 220, 380);
      ctx.strokeRect(PITCH.right - 85, PITCH.midY - 105, 85, 210);
      ctx.beginPath();
      ctx.arc(PITCH.right - 155, PITCH.midY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(PITCH.right - 155, PITCH.midY, 72, Math.PI * 0.67, Math.PI * 1.33);
      ctx.stroke();

      const corners = [
        [PITCH.left, PITCH.top, 0, Math.PI / 2],
        [PITCH.right, PITCH.top, Math.PI / 2, Math.PI],
        [PITCH.right, PITCH.bottom, Math.PI, Math.PI * 1.5],
        [PITCH.left, PITCH.bottom, Math.PI * 1.5, Math.PI * 2],
      ];
      corners.forEach(([cx, cy, s, e]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 18, s, e);
        ctx.stroke();
      });

      // On-Pitch Prompt Sightline Pill (keeps question right in player's peripheral vision!)
      if (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH') {
        ctx.save();
        ctx.fillStyle = 'rgba(11, 18, 32, 0.86)';
        ctx.strokeStyle = isFire ? '#FB923C' : '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(PITCH.midX - 96, PITCH.top + 12, 192, 46, 10);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 30px "Barlow Condensed", sans-serif';
        ctx.fillText(`${sim.prompt.a} × ${sim.prompt.b} = ?`, PITCH.midX, PITCH.top + 36);
        ctx.restore();
      }

      // Level 8 Midfield Reveal Line Cue
      if (sim.level.foggy && sim.player.x < PITCH.midX && screenRef.current === 'PLAYING') {
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(PITCH.midX, PITCH.top);
        ctx.lineTo(PITCH.midX, PITCH.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.beginPath();
        ctx.roundRect(PITCH.midX - 115, PITCH.bottom - 44, 230, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 12px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CROSS MIDFIELD TO REVEAL', PITCH.midX, PITCH.bottom - 30);
        ctx.restore();
      }

      // 4. Boost Pads
      for (const pad of sim.boostPads) {
        const active = pad.cooldown <= 0;
        ctx.save();
        ctx.translate(pad.x, pad.y);
        ctx.fillStyle = active ? 'rgba(14, 165, 233, 0.25)' : 'rgba(15, 23, 42, 0.35)';
        ctx.strokeStyle = active ? '#38BDF8' : 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = active ? '#FACC15' : '#64748B';
        ctx.lineWidth = 3;
        const pulse = active ? Math.sin(t * 7) * 3 : 0;
        [-6, 4].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(ox - 5 + pulse, -9);
          ctx.lineTo(ox + 4 + pulse, 0);
          ctx.lineTo(ox - 5 + pulse, 9);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 5. Right Goal Structure & Springy Net Mesh
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.fillRect(PITCH.goalX, 84, PITCH.goalDepth, CANVAS_H - 168);

      const cols = 4;
      const rows = 14;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.lineWidth = 1.5;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const n = sim.netNodes[c * (rows + 1) + r];
          if (n) {
            if (r === 0) ctx.moveTo(n.x, n.y);
            else ctx.lineTo(n.x, n.y);
          }
        }
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const n = sim.netNodes[c * (rows + 1) + r];
          if (n) {
            if (c === 0) ctx.moveTo(n.x, n.y);
            else ctx.lineTo(n.x, n.y);
          }
        }
        ctx.stroke();
      }

      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 6;
      ctx.strokeRect(PITCH.goalX, 82, PITCH.goalDepth, CANVAS_H - 164);
      ctx.restore();

      // 6. Four Large High-Contrast Answer Target Zones
      const fogHidden =
        sim.level.foggy && sim.player.x < PITCH.midX && screenRef.current === 'PLAYING';

      sim.zones.forEach((z, idx) => {
        ctx.save();
        const isFlashing = z.flash > 0;
        const glowAlpha = 0.86 + Math.sin(t * 4 + idx) * 0.08;

        ctx.fillStyle = isFlashing
          ? z.flashColor
          : fogHidden
          ? 'rgba(30, 41, 59, 0.94)'
          : `rgba(15, 23, 42, ${glowAlpha})`;
        ctx.strokeStyle = isFlashing
          ? '#FFFFFF'
          : fogHidden
          ? '#475569'
          : '#38BDF8';
        ctx.lineWidth = isFlashing ? 4.5 : 3.5;

        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.w, z.h, 12);
        ctx.fill();
        ctx.stroke();

        if (!fogHidden && !isFlashing) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(z.x + 5, z.y + 5, z.w - 10, z.h - 10, 8);
          ctx.stroke();
        }

        // Big legible answer number
        ctx.fillStyle = isFlashing ? '#0F172A' : fogHidden ? '#94A3B8' : '#FFFFFF';
        ctx.font = '800 42px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fogHidden ? '?' : String(z.value), z.x + z.w / 2, z.y + z.h / 2 + 2);

        // Hotkey pill inside corner of zone
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.beginPath();
        ctx.roundRect(z.x + z.w - 22, z.y + 6, 16, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.fillText(`${idx + 1}`, z.x + z.w - 14, z.y + 14);

        ctx.restore();
      });

      // 7. Aim Line when player owns ball
      if (
        sim.ball.owner === 'player' &&
        (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH')
      ) {
        ctx.save();
        ctx.strokeStyle = isFire
          ? 'rgba(251, 146, 60, 0.5)'
          : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(sim.ball.x, sim.ball.y);
        ctx.lineTo(
          sim.ball.x + Math.cos(sim.player.angle) * 150,
          sim.ball.y + Math.sin(sim.player.angle) * 150
        );
        ctx.stroke();
        ctx.restore();
      }

      // 8. Articulated 2D Defenders
      for (const d of sim.defenders) {
        drawArticulatedPlayer(ctx, {
          x: d.x,
          y: d.y,
          angle: d.angle,
          stride: d.stride,
          jerseyPrimary: '#E11D48',
          jerseyStripe: '#1E293B',
          shortsColor: '#0F172A',
          skinColor: d.skin,
          hairColor: d.hair,
          numberLabel: String(d.jersey),
          jumpHeight: 0,
          isTackling: false,
          kickProgress: 0,
          stunTime: d.stunTimer,
          timeSec: t,
        });
      }

      // 9. Articulated 2D Goalie
      {
        const g = sim.goalie;
        const isBoss = sim.level.goalieMode === 'boss';
        drawArticulatedPlayer(ctx, {
          x: g.x,
          y: g.y,
          angle: Math.PI, // Faces left toward incoming shooter
          stride: g.stride,
          jerseyPrimary: isBoss ? '#9333EA' : '#F59E0B',
          jerseyStripe: isBoss ? '#F43F5E' : '#0F172A',
          shortsColor: '#0F172A',
          skinColor: '#F1C27D',
          hairColor: '#334155',
          numberLabel: isBoss ? 'BOSS' : 'GK',
          jumpHeight: g.diveTimer > 0 ? Math.sin((g.diveTimer / 0.35) * Math.PI) * 14 : 0,
          isTackling: g.diveTimer > 0,
          kickProgress: 0,
          isGoalie: true,
          isBoss,
          timeSec: t,
        });
      }

      // 10. Articulated 2D Striker (with Jump Tackle leap & Kick follow-through!)
      {
        const p = sim.player;
        const jumpFrac =
          p.jumpTackleTimer > 0 ? 1 - p.jumpTackleTimer / p.jumpTackleDuration : 0;
        const jumpHeight = p.jumpTackleTimer > 0 ? Math.sin(jumpFrac * Math.PI) * 26 : 0;
        const kickProgress = p.kickTimer > 0 ? 1 - p.kickTimer / 0.22 : 0;

        drawArticulatedPlayer(ctx, {
          x: p.x,
          y: p.y,
          angle: p.angle,
          stride: p.stride,
          jerseyPrimary: isFire ? '#EA580C' : '#0284C7',
          jerseyStripe: isFire ? '#FACC15' : '#38BDF8',
          shortsColor: '#0F172A',
          skinColor: '#FDBA74',
          hairColor: '#0F172A',
          numberLabel: '9',
          jumpHeight,
          isTackling: p.jumpTackleTimer > 0,
          kickProgress,
          auraColor: isFire
            ? 'rgba(251, 146, 60, 0.35)'
            : p.jumpTackleTimer > 0
            ? 'rgba(56, 189, 248, 0.42)'
            : p.boostTimer > 0
            ? 'rgba(56, 189, 248, 0.3)'
            : undefined,
          timeSec: t,
        });
      }

      // 11. Soccer Ball & Fire/Rapid/Gold Trails
      {
        const ball = sim.ball;
        for (let i = 0; i < ball.trail.length; i++) {
          const tr = ball.trail[i];
          const ratio = (i + 1) / ball.trail.length;
          ctx.fillStyle = tr.fire
            ? `rgba(251, 146, 60, ${ratio * 0.58})`
            : tr.gold
            ? `rgba(250, 204, 21, ${ratio * 0.58})`
            : tr.rapid
            ? `rgba(56, 189, 248, ${ratio * 0.55})`
            : `rgba(255, 255, 255, ${ratio * 0.3})`;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, ball.radius * ratio * 0.95, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(ball.x, ball.y);

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(2, 9, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isFire || sim.isGoldenBall || ball.isRapidShot) {
          ctx.fillStyle = isFire
            ? 'rgba(251, 146, 60, 0.45)'
            : sim.isGoldenBall
            ? 'rgba(250, 204, 21, 0.45)'
            : 'rgba(56, 189, 248, 0.45)';
          ctx.beginPath();
          ctx.arc(0, 0, ball.radius + 6, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.rotate(ball.rotation);
        ctx.fillStyle = sim.isGoldenBall
          ? '#FACC15'
          : isFire
          ? '#FDBA74'
          : '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = sim.isGoldenBall ? '#92400E' : '#0F172A';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          const px = Math.cos(a) * 5;
          const py = Math.sin(a) * 5;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 12. Particles
      for (const p of sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 13. Floating Score Popups
      for (const pop of sim.popups) {
        const alpha = Math.min(1, pop.life * 2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(28 * pop.scale)}px "Barlow Condensed", sans-serif`;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 5;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);

        if (pop.subtext) {
          ctx.font = '800 14px "Outfit", sans-serif';
          ctx.lineWidth = 3;
          ctx.strokeText(pop.subtext, pop.x, pop.y - 24);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(pop.subtext, pop.x, pop.y - 24);
        }
        ctx.restore();
      }

      // 14. Level / Fire Banner
      if (sim.bannerTimer > 0) {
        const alpha = Math.min(1, sim.bannerTimer * 2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(11, 18, 32, 0.88)';
        ctx.strokeStyle = sim.bannerColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(CANVAS_W / 2 - 260, CANVAS_H - 135, 520, 68, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = sim.bannerColor;
        ctx.font = '800 26px "Barlow Condensed", sans-serif';
        ctx.fillText(sim.bannerText, CANVAS_W / 2, CANVAS_H - 109);

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '600 14px "Outfit", sans-serif';
        ctx.fillText(sim.bannerSub, CANVAS_W / 2, CANVAS_H - 84);
        ctx.restore();
      }

      if (isFire && (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH')) {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + Math.sin(t * 10) * 0.2})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, CANVAS_W - 8, CANVAS_H - 8);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      update(dt);
      draw(now);

      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.06) {
        hudSyncAcc = 0;
        if (screenRef.current === 'PLAYING' || screenRef.current === 'SUDDEN_DEATH') {
          syncHud();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [addPopup, buildZones, deformNet, recordFactAttempt, setupNextPrompt, spawnParticles, syncHud]);

  const toggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const masteredCount = [7, 8, 9].reduce((acc, a) => {
    for (let b = 1; b <= 10; b++) {
      if ((saveData.factStats[`${a}x${b}`]?.consecutiveCorrect || 0) >= 3) acc += 1;
    }
    return acc;
  }, 0);

  const levelGoalPct = Math.min(100, (hud.levelGoals / Math.max(1, hud.goalsNeeded)) * 100);
  const clockPct =
    screen === 'SUDDEN_DEATH'
      ? Math.min(100, (hud.sdTimeLeft / 30) * 100)
      : Math.min(100, (hud.shotClock / Math.max(1, hud.maxShotClock)) * 100);

  const isPlayActive = screen === 'PLAYING' || screen === 'SUDDEN_DEATH';

  const setVirtualDir = (dir: 'up' | 'down' | 'left' | 'right' | 'turbo', active: boolean) => {
    virtualInputRef.current[dir] = active;
  };

  return (
    <div className="w-screen h-screen bg-[#0B1220] text-slate-100 flex flex-col overflow-hidden">
      {/* TOP BROADCAST HUD BAR */}
      <header className="h-[64px] shrink-0 bg-[#0F172A] border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 min-w-0">
          <button
            onClick={() => setScreen('TITLE')}
            className="text-left group focus:outline-none whitespace-nowrap shrink-0"
          >
            <div className="font-display text-xl lg:text-2xl font-extrabold tracking-wide text-white group-hover:text-sky-400 transition-colors">
              TURBO TABLES
            </div>
          </button>

          {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'SUDDEN_DEATH') && (
            <div className="hidden md:flex flex-col gap-1 min-w-[180px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-200 truncate max-w-[130px]">
                  {screen === 'SUDDEN_DEATH'
                    ? 'Sudden Death'
                    : `Lv ${simRef.current.level.id} · ${simRef.current.level.name}`}
                </span>
                <span className="font-mono-num text-slate-300">
                  {screen === 'SUDDEN_DEATH'
                    ? `${hud.sdGoals} Goals`
                    : `${hud.levelGoals}/${hud.goalsNeeded}`}
                </span>
              </div>
              {screen !== 'SUDDEN_DEATH' && (
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{ width: `${levelGoalPct}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Prompt & Shot Clock */}
        {screen === 'PLAYING' || screen === 'PAUSED' || screen === 'SUDDEN_DEATH' ? (
          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="flex items-center gap-3">
              {hud.isGoldenBall && (
                <span className="font-display text-sm font-extrabold text-amber-400 tracking-wide">
                  3× GOLDEN
                </span>
              )}
              <div
                className={`font-display text-3xl sm:text-4xl font-extrabold tracking-wide px-5 py-0.5 rounded-lg border ${
                  hud.fireMode
                    ? 'bg-orange-950/80 border-orange-500 text-orange-200'
                    : 'bg-slate-900 border-slate-700 text-white'
                }`}
              >
                {hud.promptText}
              </div>
              <span
                className={`font-mono-num text-lg font-bold w-14 text-right ${
                  (screen === 'SUDDEN_DEATH' ? hud.sdTimeLeft : hud.shotClock) <= 3
                    ? 'text-rose-400'
                    : 'text-sky-400'
                }`}
              >
                {(screen === 'SUDDEN_DEATH' ? hud.sdTimeLeft : hud.shotClock).toFixed(1)}s
              </span>
            </div>
            <div className="w-56 sm:w-72 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-75 ${
                  clockPct < 30
                    ? 'bg-rose-500'
                    : hud.fireMode
                    ? 'bg-orange-400'
                    : 'bg-sky-400'
                }`}
                style={{ width: `${clockPct}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-3 text-sm text-slate-400">
            <span>7, 8 & 9 Times Tables</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-slate-200">High Score {saveData.highScore}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-emerald-400">{masteredCount}/30 Mastered</span>
          </div>
        )}

        {/* Right Metrics & Utility Controls */}
        <div className="flex items-center gap-4 shrink-0">
          {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'SUDDEN_DEATH') && (
            <div className="flex items-center gap-4 text-sm">
              {hud.rapidCombo >= 2 && (
                <div className="hidden sm:flex flex-col items-end leading-tight">
                  <span className="text-[11px] text-sky-400">Rapid</span>
                  <span className="font-mono-num font-bold text-sky-300 text-base">
                    {hud.rapidCombo}×
                  </span>
                </div>
              )}
              <div className="flex flex-col items-end leading-tight">
                <span className="text-[11px] text-slate-400">Score</span>
                <span className="font-mono-num font-bold text-white text-base">
                  {hud.score}
                </span>
              </div>
              <div className="flex flex-col items-end leading-tight">
                <span className="text-[11px] text-slate-400">Streak</span>
                <span
                  className={`font-mono-num font-bold text-base flex items-center gap-1 ${
                    hud.fireMode ? 'text-orange-400' : 'text-amber-300'
                  }`}
                >
                  {hud.fireMode && <Flame className="w-4 h-4" />}
                  {screen === 'SUDDEN_DEATH' ? hud.sdCombo : hud.streak}
                </span>
              </div>
              <div className="hidden lg:flex flex-col items-end leading-tight">
                <span className="text-[11px] text-slate-400">Session</span>
                <span className="font-mono-num font-semibold text-slate-300 text-sm">
                  {formatTime(sessionSeconds)}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            {(screen === 'PLAYING' || screen === 'PAUSED') && (
              <button
                onClick={() => setScreen(screen === 'PLAYING' ? 'PAUSED' : 'PLAYING')}
                aria-label={screen === 'PLAYING' ? 'Pause Game' : 'Resume Game'}
                className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
              >
                {screen === 'PLAYING' ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              onClick={toggleMute}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN STADIUM VIEWPORT */}
      <main className="relative flex-1 flex items-center justify-center p-2 overflow-hidden min-h-0">
        <div className="relative w-full h-full max-w-[1380px] flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handleCanvasPointerDown}
            className="max-w-full max-h-full aspect-[5/3] rounded-xl shadow-2xl border border-slate-800 cursor-crosshair touch-none"
          />

          {/* TITLE & CAMPAIGN SELECT OVERLAY */}
          {screen === 'TITLE' && (
            <div className="absolute inset-0 bg-[#0B1220]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full max-w-5xl bg-[#0F172A] border border-slate-800 rounded-2xl p-6 lg:p-8 shadow-2xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-sky-400 mb-1">
                      Arcade Multiplication Soccer · 7, 8 & 9 Times Tables
                    </div>
                    <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                      TURBO TABLES: STRIKER 7-8-9
                    </h1>
                    <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-2xl">
                      Sprint with <span className="text-white font-semibold">WASD / Arrows</span>, vault defenders with <span className="text-white font-semibold">Jump Tackle (Shift / E)</span>, and rapid-fire answers using <span className="text-white font-semibold">1–4</span>, <span className="text-white font-semibold">Spacebar</span>, or the <span className="text-white font-semibold">Controller Pad</span> below.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      onClick={() => startLevel(selectedLevelId, true)}
                      className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-base transition-colors flex items-center gap-2 whitespace-nowrap"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      Play Level {selectedLevelId}
                    </button>

                    <button
                      onClick={startSuddenDeath}
                      disabled={!saveData.suddenDeathUnlocked}
                      className={`px-5 py-3 rounded-xl font-bold text-base transition-colors flex items-center gap-2 whitespace-nowrap ${
                        saveData.suddenDeathUnlocked
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-5 h-5" />
                      Sudden Death
                    </button>

                    <button
                      onClick={() => setShowMasteryModal(true)}
                      className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4" />
                      Fact Mastery ({masteredCount}/30)
                    </button>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-slate-200">
                      60-Minute Campaign (10 Progressive Levels)
                    </h2>
                    <span className="text-xs text-slate-400">
                      Rapid answers (&lt;3.6s) fire sonic shots &amp; build combo bonuses
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {LEVELS.map((lvl) => {
                      const unlocked = lvl.id <= saveData.unlockedLevel;
                      const selected = lvl.id === selectedLevelId;
                      const completed = lvl.id < saveData.unlockedLevel;
                      return (
                        <button
                          key={lvl.id}
                          disabled={!unlocked}
                          onClick={() => setSelectedLevelId(lvl.id)}
                          onDoubleClick={() => unlocked && startLevel(lvl.id, true)}
                          className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between min-h-[100px] ${
                            !unlocked
                              ? 'bg-slate-900/50 border-slate-800/70 text-slate-600 cursor-not-allowed'
                              : selected
                              ? 'bg-sky-950/60 border-sky-400 text-white shadow-md'
                              : 'bg-slate-900 border-slate-800 hover:border-slate-600 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span className="font-mono-num text-xs font-bold text-sky-400">
                              Level {lvl.id}
                            </span>
                            {!unlocked ? (
                              <Lock className="w-3.5 h-3.5 text-slate-600" />
                            ) : completed ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : null}
                          </div>
                          <div className="font-bold text-sm mt-1 truncate w-full">
                            {lvl.name}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-snug">
                            {lvl.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE OVERLAY */}
          {screen === 'PAUSED' && (
            <div className="absolute inset-0 bg-[#0B1220]/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0F172A] border border-slate-700 rounded-2xl p-7 w-full max-w-md text-center shadow-2xl">
                <h2 className="font-display text-3xl font-extrabold text-white">Match Paused</h2>
                <p className="text-slate-400 text-sm mt-1">
                  Level {simRef.current.level.id} · {simRef.current.level.name}
                </p>
                <div className="mt-6 flex flex-col gap-3">
                  <button
                    onClick={() => setScreen('PLAYING')}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
                  >
                    Resume Match
                  </button>
                  <button
                    onClick={() => startLevel(simRef.current.level.id, false)}
                    className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Restart Level
                  </button>
                  <button
                    onClick={() => setScreen('TITLE')}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold transition-colors"
                  >
                    Level Select
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL COMPLETE OVERLAY */}
          {screen === 'LEVEL_COMPLETE' && (
            <div className="absolute inset-0 bg-[#0B1220]/85 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0F172A] border border-emerald-500/50 rounded-2xl p-7 w-full max-w-lg text-center shadow-2xl">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 mb-3">
                  <Award className="w-8 h-8" />
                </div>
                <h2 className="font-display text-4xl font-extrabold text-white">
                  Level {lastCompletedLevel.id} Complete
                </h2>
                <p className="text-slate-300 text-sm mt-1">
                  {lastCompletedLevel.name} cleared · Score {hud.score} · Session {formatTime(sessionSeconds)}
                </p>

                {justUnlockedSD && (
                  <div className="mt-5 p-4 rounded-xl bg-amber-500/10 border border-amber-400/40">
                    <div className="font-bold text-amber-300 text-sm">
                      Bonus Mini-Game Unlocked
                    </div>
                    <p className="text-xs text-slate-300 mt-1 mb-3">
                      Reset your focus with a 30-second Golden Ball Sudden Death penalty frenzy!
                    </p>
                    <button
                      onClick={startSuddenDeath}
                      className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors flex items-center justify-center gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      Play Sudden Death (30s)
                    </button>
                  </div>
                )}

                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => setScreen('TITLE')}
                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
                  >
                    Level Select
                  </button>
                  <button
                    onClick={() => startLevel(Math.min(10, lastCompletedLevel.id + 1), false)}
                    className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    Next Level ({Math.min(10, lastCompletedLevel.id + 1)})
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SUDDEN DEATH COMPLETE OVERLAY */}
          {screen === 'SUDDEN_DEATH_DONE' && (
            <div className="absolute inset-0 bg-[#0B1220]/85 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0F172A] border border-amber-400/50 rounded-2xl p-7 w-full max-w-md text-center shadow-2xl">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/15 text-amber-400 mb-3">
                  <Zap className="w-8 h-8" />
                </div>
                <h2 className="font-display text-4xl font-extrabold text-white">
                  Sudden Death Complete
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-left">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Golden Goals</div>
                    <div className="font-mono-num text-2xl font-bold text-amber-400">
                      {hud.sdGoals}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Bonus Points</div>
                    <div className="font-mono-num text-2xl font-bold text-emerald-400">
                      +{hud.sdScore}
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={startSuddenDeath}
                    className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-colors"
                  >
                    Play Again
                  </button>
                  <button
                    onClick={() =>
                      startLevel(Math.min(10, saveData.unlockedLevel), false)
                    }
                    className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
                  >
                    Continue Campaign
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WORLD CUP TROPHY CEREMONY */}
          {screen === 'CHAMPION' && (
            <div className="absolute inset-0 bg-[#0B1220]/90 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0F172A] border border-amber-400 rounded-2xl p-8 w-full max-w-lg text-center shadow-2xl">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-400/20 text-amber-400 mb-4">
                  <Trophy className="w-11 h-11" />
                </div>
                <h2 className="font-display text-5xl font-extrabold text-amber-300">
                  WORLD CUP CHAMPION
                </h2>
                <p className="text-slate-200 mt-2 text-base">
                  You conquered all 10 stadium levels of the 7, 8, and 9 times tables!
                </p>
                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Final Score</div>
                    <div className="font-mono-num text-xl font-bold text-white">
                      {hud.score}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Mastered</div>
                    <div className="font-mono-num text-xl font-bold text-emerald-400">
                      {masteredCount}/30
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Session</div>
                    <div className="font-mono-num text-xl font-bold text-sky-400">
                      {formatTime(sessionSeconds)}
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={startSuddenDeath}
                    className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-colors"
                  >
                    Endless Sudden Death
                  </button>
                  <button
                    onClick={() => setScreen('TITLE')}
                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors"
                  >
                    Back to Stadium
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FACT MASTERY MODAL */}
          {showMasteryModal && (
            <div className="absolute inset-0 bg-[#0B1220]/85 backdrop-blur-sm flex items-center justify-center p-4 z-20">
              <div className="bg-[#0F172A] border border-slate-700 rounded-2xl p-6 w-full max-w-3xl max-h-[90%] overflow-y-auto shadow-2xl">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-white">
                      Adaptive Fact Mastery (7, 8 & 9 Tables)
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Facts turn green after 3 correct goals in a row · Missed facts automatically return sooner
                    </p>
                  </div>
                  <button
                    onClick={() => setShowMasteryModal(false)}
                    aria-label="Close Fact Mastery"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[7, 8, 9].map((table) => (
                    <div key={table} className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                      <div className="font-display text-lg font-bold text-sky-400 mb-2">
                        {table} Times Table
                      </div>
                      <div className="space-y-1.5">
                        {Array.from({ length: 10 }, (_, i) => i + 1).map((b) => {
                          const key = `${table}x${b}`;
                          const st = saveData.factStats[key];
                          const streak = st?.consecutiveCorrect || 0;
                          const mastered = streak >= 3;
                          return (
                            <div
                              key={key}
                              className="flex items-center justify-between text-xs py-1 px-2 rounded bg-slate-950/60"
                            >
                              <span className="font-mono-num font-semibold text-slate-200">
                                {table} × {b} = {table * b}
                              </span>
                              <span
                                className={`font-mono-num font-bold ${
                                  mastered
                                    ? 'text-emerald-400'
                                    : st && st.misses > 0
                                    ? 'text-amber-400'
                                    : 'text-slate-500'
                                }`}
                              >
                                {mastered ? 'Mastered' : `${streak}/3`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ARCADE CONTROLLER & RAPID-FIRE ANSWER DOCK */}
      {isPlayActive && (
        <footer className="shrink-0 bg-[#0F172A] border-t border-slate-800 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Left: D-Pad / Movement Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
              <button
                onPointerDown={() => setVirtualDir('left', true)}
                onPointerUp={() => setVirtualDir('left', false)}
                onPointerLeave={() => setVirtualDir('left', false)}
                aria-label="Move Left"
                className="w-9 h-9 rounded-lg bg-slate-800 active:bg-sky-500 active:text-slate-950 flex items-center justify-center text-slate-200 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex flex-col gap-1">
                <button
                  onPointerDown={() => setVirtualDir('up', true)}
                  onPointerUp={() => setVirtualDir('up', false)}
                  onPointerLeave={() => setVirtualDir('up', false)}
                  aria-label="Move Up"
                  className="w-9 h-7 rounded-md bg-slate-800 active:bg-sky-500 active:text-slate-950 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onPointerDown={() => setVirtualDir('down', true)}
                  onPointerUp={() => setVirtualDir('down', false)}
                  onPointerLeave={() => setVirtualDir('down', false)}
                  aria-label="Move Down"
                  className="w-9 h-7 rounded-md bg-slate-800 active:bg-sky-500 active:text-slate-950 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                onPointerDown={() => setVirtualDir('right', true)}
                onPointerUp={() => setVirtualDir('right', false)}
                onPointerLeave={() => setVirtualDir('right', false)}
                aria-label="Move Right"
                className="w-9 h-9 rounded-lg bg-slate-800 active:bg-sky-500 active:text-slate-950 flex items-center justify-center text-slate-200 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <span className="hidden xl:inline text-xs text-slate-400">
              WASD / Arrows
            </span>
          </div>

          {/* Center: Rapid-Fire Answer Buttons (1-4) */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-center min-w-[260px]">
            <span className="hidden md:inline text-xs font-semibold text-sky-400 whitespace-nowrap">
              Rapid Fire:
            </span>
            {hud.options.map((val, idx) => (
              <button
                key={idx}
                onClick={() => {
                  sfx.unlock();
                  shootBall(idx, true);
                }}
                className="relative min-w-[64px] sm:min-w-[84px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-sky-950 active:scale-95 border-2 border-sky-500/70 hover:border-sky-400 text-white transition-all flex items-center justify-center gap-2"
              >
                <span className="font-mono-num text-[11px] font-bold text-sky-400">
                  {idx + 1}
                </span>
                <span className="font-display text-2xl sm:text-3xl font-extrabold leading-none">
                  {hud.fogRevealed ? val : '?'}
                </span>
              </button>
            ))}
          </div>

          {/* Right: Action Controller (Jump Tackle, Turbo, Shoot) */}
          <div className="flex items-center gap-2">
            <button
              onClick={triggerJumpTackle}
              disabled={!hud.jumpReady}
              className={`relative overflow-hidden px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 whitespace-nowrap ${
                hud.jumpReady
                  ? 'bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>Jump Tackle</span>
              <span className="font-mono-num text-[10px] opacity-75">[Shift]</span>
            </button>

            <button
              onPointerDown={() => setVirtualDir('turbo', true)}
              onPointerUp={() => setVirtualDir('turbo', false)}
              onPointerLeave={() => setVirtualDir('turbo', false)}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 text-slate-200 font-bold text-xs sm:text-sm transition-colors flex flex-col items-center min-w-[78px] whitespace-nowrap"
            >
              <div className="flex items-center gap-1">
                <span>Turbo</span>
                <span className="font-mono-num text-[10px] text-slate-400">[Q]</span>
              </div>
              <div className="w-full h-1 bg-slate-950 rounded-full mt-1 overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${hud.turboEnergy}%` }}
                />
              </div>
            </button>

            <button
              onClick={() => {
                sfx.unlock();
                shootBall();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-xs sm:text-sm transition-all whitespace-nowrap"
            >
              {hud.hasBall ? 'Shoot [Space]' : 'Tackle [Space]'}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
