// The bell of the exercises, struck by Web Audio, and the lock that keeps the screen on. The whole
// session's strikes are planned ahead on the audio clock, because a tab in the background slows its
// timers down.

const TONE = 396; // Hz
/** The bell's voice: how high above the tone, how loud, how long it rings (s). */
const PARTIALS = [
  { ratio: 1, gain: 1, ring: 5.5 },
  { ratio: 2.01, gain: 0.45, ring: 3.6 },
  { ratio: 2.76, gain: 0.28, ring: 2.4 },
  { ratio: 5.4, gain: 0.1, ring: 1.1 },
];

export type Strike = { /** ms from now */ after: number; loud: boolean };

let context: AudioContext | null = null;
let ringing: { stop: () => void }[] = [];
/** Grows with every plan and silence, so that a plan still waiting for the sound to wake is dropped. */
let plan = 0;

/** Call from a click: browsers let a page sound only after one. */
export function wakeSound(): void {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
  } catch {
    context = null; // No sound here; the exercise goes on in silence.
  }
}

function strike(audio: AudioContext, at: number, loud: boolean) {
  const nodes: OscillatorNode[] = [];
  const volume = audio.createGain();
  volume.gain.value = loud ? 0.26 : 0.09;
  volume.connect(audio.destination);
  for (const { ratio, gain, ring } of PARTIALS) {
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    tone.frequency.value = TONE * ratio;
    fade.gain.setValueAtTime(0.0001, at);
    fade.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    fade.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    tone.connect(fade).connect(volume);
    tone.start(at);
    tone.stop(at + ring);
    nodes.push(tone);
  }
  return {
    stop() {
      // A short fade, so a bell cut off does not click.
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.05);
      for (const tone of nodes) tone.stop(audio.currentTime + 0.3);
    },
  };
}

/** Takes back every strike, planned or still ringing. */
export function silence(): void {
  plan++;
  ringing.forEach((bell) => bell.stop());
  ringing = [];
}

/** Replaces the plan. The strikes are asked for once the sound is awake, counted from that moment. */
export function planStrikes(strikes: () => Strike[]): void {
  silence();
  if (!context) return;
  const mine = plan;
  const audio = context;
  audio.resume().then(
    () => {
      if (mine !== plan) return;
      ringing = strikes().map(({ after, loud }) => strike(audio, audio.currentTime + after / 1000, loud));
    },
    () => {},
  );
}

let wanted = false;
let lock: WakeLockSentinel | null = null;

/** Keeps the screen on where the browser can. The browser lets go by itself when the tab is hidden. */
export async function keepScreenOn(): Promise<void> {
  wanted = true;
  if (!("wakeLock" in navigator) || (lock && !lock.released)) return;
  try {
    const got = await navigator.wakeLock.request("screen");
    if (wanted && (!lock || lock.released)) lock = got;
    else void got.release();
  } catch {
    // Refused, for example on a low battery: the exercise goes on.
  }
}

export function letScreenSleep(): void {
  wanted = false;
  void lock?.release().catch(() => {});
  lock = null;
}
