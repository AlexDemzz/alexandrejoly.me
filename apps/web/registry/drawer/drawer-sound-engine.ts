import type { DrawerEvent } from "./drawer-rig";
import { drawerSoundSamples } from "./drawer-sound-samples";

const MARKER_SEARCH = 0.2;

const TAKES = {
  bell: [
    [0.15, 1.233_58],
    [1.433_58, 1.286_85],
    [2.770_44, 0.951_5],
  ],
  coins: [
    [9.947_17, 0.311_58],
    [10.308_75, 0.492_33],
    [10.851_08, 0.442_79],
    [11.343_88, 0.217_4],
  ],
  flagDown: [
    [6.205_44, 0.145_92],
    [6.401_35, 0.095_33],
    [6.546_69, 0.150_94],
  ],
  flagUp: [
    [6.747_62, 0.126_79],
    [6.924_42, 0.139_27],
    [7.113_69, 0.167_67],
  ],
  key: [
    [3.771_94, 0.138],
    [3.959_94, 0.220_65],
    [4.230_58, 0.152_44],
    [4.433_02, 0.149_58],
    [4.632_6, 0.166_48],
  ],
  keyUp: [
    [4.849_08, 0.139_12],
    [5.038_21, 0.100_98],
    [5.189_19, 0.139_23],
    [5.378_42, 0.129_94],
  ],
  locked: [
    [5.558_35, 0.176_13],
    [5.784_48, 0.167_02],
    [6.001_5, 0.153_94],
  ],
  release: [
    [7.331_35, 0.258_48],
    [7.639_83, 0.175_25],
    [7.865_08, 0.164_85],
  ],
  roll: [[11.611_27, 1.160_02]],
  shut: [
    [9.040_08, 0.186_1],
    [9.276_19, 0.256_92],
    [9.583_1, 0.314_06],
  ],
  stop: [
    [8.079_94, 0.193_33],
    [8.323_27, 0.241_17],
    [8.614_44, 0.139_02],
    [8.803_46, 0.186_63],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

type DrawerSampleKind = keyof typeof TAKES;

type DrawerSamples = Record<DrawerSampleKind, readonly AudioBuffer[]>;

const findMarker = (samples: Float32Array, rate: number): number => {
  const end = Math.min(samples.length, Math.round(MARKER_SEARCH * rate));
  let loudest = 0;
  let at = 0;
  for (let index = 0; index < end; index += 1) {
    const size = Math.abs(samples[index]);
    if (size > loudest) {
      loudest = size;
      at = index;
    }
  }
  return at;
};

const cutSprite = (
  context: BaseAudioContext,
  sprite: AudioBuffer
): DrawerSamples => {
  const rate = sprite.sampleRate;
  const whole = sprite.getChannelData(0);
  const marker = findMarker(whole, rate);
  const cut = ([start, seconds]: readonly [number, number]): AudioBuffer => {
    const from = marker + Math.round(start * rate);
    const length = Math.round(seconds * rate);
    const buffer = context.createBuffer(1, length, rate);
    buffer.copyToChannel(whole.subarray(from, from + length), 0);
    return buffer;
  };
  const samples: Partial<Record<DrawerSampleKind, AudioBuffer[]>> = {};
  for (const [kind, takes] of Object.entries(TAKES)) {
    samples[kind as DrawerSampleKind] = takes.map(cut);
  }
  return samples as DrawerSamples;
};

export const loadDrawerSamples = async (
  context: BaseAudioContext,
  signal: AbortSignal
): Promise<DrawerSamples> => {
  const response = await fetch(drawerSoundSamples, { signal });
  const sprite = await context.decodeAudioData(await response.arrayBuffer());
  return cutSprite(context, sprite);
};

export type { DrawerSamples };

export interface DrawerGraph {
  dispose: () => void;
  hear: (event: DrawerEvent, at: number) => number;
}

const MASTER = 0.8;
const CLIP_KNEE = 0.7;
const CLIP_STEPS = 2048;

const MAX_VOICES = 48;
const PITCH_SPREAD = 0.04;
const LEVEL_SPREAD = 0.12;
const SAME_INSTANT = 0.008;

const KEY_LEVEL = 0.5;
const KEY_UP_LEVEL = 0.22;
const LOCKED_LEVEL = 0.16;
const LOCKED_TONE = 1400;
const FLAG_DOWN_LEVEL = 0.18;
const FLAG_UP_LEVEL = 0.18;

const BELL_LEVEL = 0.7;
const BELL_PITCH = 1;
const BELL_PITCH_SPREAD = 0.004;
const RELEASE_LEVEL = 0.4;

const STOP_LEVEL = 0.8;
const STOP_FULL = 6;
const STOP_COINS = 0.45;
const SHUT_LEVEL = 1;
const SHUT_FULL = 4;
const SHUT_COINS = 0.22;
const COINS_AFTER = 0.025;
const COINS_CURVE = 1.4;
const HIT_FLOOR = 0.12;
const HIT_CURVE = 0.7;
const HIT_DULL = 1800;
const HIT_OPEN = 18_000;

const ROLL_LEVEL = 0.09;
const ROLL_FULL = 9;
const ROLL_CURVE = 0.6;
const ROLL_HOLD = 0.06;
const ROLL_SLOW = 0.8;
const ROLL_FAST = 1.25;
const ROLL_DULL = 700;
const ROLL_OPEN = 4500;
const ROLL_FLOOR = 110;
const GRAIN = 0.022;
const GRAIN_DETUNE = 0.07;
const GRAIN_JITTER = 0.2;
const GRAIN_SPREAD = 0.35;
const GRAIN_STEPS = 64;
const GRAIN_ATTACK = 0.08;
const GRAINS_SLOW = 24;
const GRAINS_FAST = 80;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

const vary = (amount: number): number => 1 + (Math.random() * 2 - 1) * amount;

const holdAt = (param: AudioParam, at: number): void => {
  if ("cancelAndHoldAtTime" in param) {
    param.cancelAndHoldAtTime(at);
  } else {
    (param as AudioParam).cancelScheduledValues(at);
    (param as AudioParam).setValueAtTime((param as AudioParam).value, at);
  }
};

const softClipCurve = (): Float32Array<ArrayBuffer> => {
  const curve = new Float32Array(CLIP_STEPS);
  for (let index = 0; index < CLIP_STEPS; index += 1) {
    const input = (index / (CLIP_STEPS - 1)) * 2 - 1;
    const size = Math.abs(input);
    const bent =
      size <= CLIP_KNEE
        ? size
        : CLIP_KNEE +
          (1 - CLIP_KNEE) * Math.tanh((size - CLIP_KNEE) / (1 - CLIP_KNEE));
    curve[index] = Math.sign(input) * bent;
  }
  return curve;
};

const buildOutput = (
  context: BaseAudioContext,
  destination: AudioNode
): { input: GainNode; nodes: AudioNode[] } => {
  const input = new GainNode(context);
  const clip = new WaveShaperNode(context, {
    curve: softClipCurve(),
    oversample: "2x",
  });
  const master = new GainNode(context, { gain: MASTER });
  input.connect(clip).connect(master).connect(destination);
  return { input, nodes: [input, clip, master] };
};

interface Shot {
  level?: number;
  pitch?: number;
  spread?: number;
  tone?: number;
}

const createPlayer = (
  context: BaseAudioContext,
  samples: DrawerSamples,
  output: AudioNode
) => {
  const playing = new Set<AudioBufferSourceNode>();
  const last = new Map<DrawerSampleKind, number>();
  const startedAt = new Map<DrawerSampleKind, number>();

  const pick = (kind: DrawerSampleKind): AudioBuffer => {
    const takes = samples[kind];
    let index = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && index === last.get(kind)) {
      index = (index + 1) % takes.length;
    }
    last.set(kind, index);
    return takes[index];
  };

  const play = (kind: DrawerSampleKind, at: number, shot: Shot = {}) => {
    const since = Math.abs(at - (startedAt.get(kind) ?? -1));
    if (playing.size >= MAX_VOICES || since < SAME_INSTANT) {
      return at;
    }
    startedAt.set(kind, at);
    const buffer = pick(kind);
    const rate = (shot.pitch ?? 1) * vary(shot.spread ?? PITCH_SPREAD);
    const source = new AudioBufferSourceNode(context, {
      buffer,
      playbackRate: rate,
    });
    const gain = new GainNode(context, {
      gain: (shot.level ?? 1) * vary(LEVEL_SPREAD),
    });
    const tone =
      shot.tone === undefined
        ? null
        : new BiquadFilterNode(context, {
            Q: 0.5,
            frequency: shot.tone,
            type: "lowpass",
          });
    if (tone) {
      source.connect(tone).connect(gain);
    } else {
      source.connect(gain);
    }
    gain.connect(output);
    playing.add(source);
    source.addEventListener("ended", () => {
      source.disconnect();
      tone?.disconnect();
      gain.disconnect();
      playing.delete(source);
    });
    source.start(at);
    return at + buffer.duration / rate;
  };

  return {
    dispose: () => {
      for (const source of playing) {
        source.stop();
        source.disconnect();
      }
      playing.clear();
    },
    play,
  };
};

const grainWindow = (): Float32Array<ArrayBuffer> => {
  const curve = new Float32Array(GRAIN_STEPS);
  for (let index = 0; index < GRAIN_STEPS; index += 1) {
    const phase = index / (GRAIN_STEPS - 1);
    curve[index] =
      phase < GRAIN_ATTACK
        ? phase / GRAIN_ATTACK
        : (1 - (phase - GRAIN_ATTACK) / (1 - GRAIN_ATTACK)) ** 3;
  }
  return curve;
};

const createRoll = (
  context: BaseAudioContext,
  bed: AudioBuffer,
  output: AudioNode
) => {
  const tone = new BiquadFilterNode(context, {
    Q: 0.5,
    frequency: ROLL_DULL,
    type: "lowpass",
  });
  const floor = new BiquadFilterNode(context, {
    frequency: ROLL_FLOOR,
    type: "highpass",
  });
  const level = new GainNode(context, { gain: 0 });
  level.connect(floor).connect(tone).connect(output);
  const envelope = grainWindow();
  const grains = new Set<AudioBufferSourceNode>();
  let nextGrain = 0;
  let stoppedAt = Number.NEGATIVE_INFINITY;

  const grain = (at: number, rate: number): void => {
    const pitch = rate * vary(GRAIN_DETUNE);
    const read = GRAIN * pitch;
    const source = new AudioBufferSourceNode(context, {
      buffer: bed,
      playbackRate: pitch,
    });
    const shape = new GainNode(context, { gain: 0 });
    const strength = vary(GRAIN_SPREAD);
    shape.gain.setValueCurveAtTime(
      envelope.map((value) => value * strength),
      at,
      GRAIN
    );
    source.connect(shape).connect(level);
    grains.add(source);
    source.addEventListener("ended", () => {
      source.disconnect();
      shape.disconnect();
      grains.delete(source);
    });
    source.start(at, Math.random() * Math.max(0, bed.duration - read), read);
  };

  return {
    dispose: () => {
      for (const source of grains) {
        source.stop();
        source.disconnect();
      }
      grains.clear();
      level.disconnect();
      floor.disconnect();
      tone.disconnect();
    },
    move: (speed: number, at: number): number => {
      const pace = clamp(Math.abs(speed) / ROLL_FULL, 0, 1);
      if (pace === 0 || at - stoppedAt < SAME_INSTANT) {
        return at;
      }
      const rate = ROLL_SLOW + (ROLL_FAST - ROLL_SLOW) * pace;
      const density = GRAINS_SLOW + (GRAINS_FAST - GRAINS_SLOW) * pace;
      holdAt(level.gain, at);
      level.gain.setTargetAtTime(ROLL_LEVEL * pace ** ROLL_CURVE, at, 0.012);
      level.gain.setTargetAtTime(0, at + ROLL_HOLD, 0.02);
      tone.frequency.setTargetAtTime(
        ROLL_DULL + (ROLL_OPEN - ROLL_DULL) * pace,
        at,
        0.03
      );
      nextGrain = Math.max(nextGrain, at);
      while (nextGrain < at + ROLL_HOLD) {
        grain(nextGrain, rate);
        nextGrain += vary(GRAIN_JITTER) / density;
      }
      return nextGrain + GRAIN;
    },
    stop: (at: number) => {
      stoppedAt = at;
      holdAt(level.gain, at);
      level.gain.setTargetAtTime(0, at, 0.006);
    },
  };
};

export const createDrawerGraph = (
  context: BaseAudioContext,
  samples: DrawerSamples,
  destination: AudioNode = context.destination
): DrawerGraph => {
  const { input, nodes } = buildOutput(context, destination);
  const player = createPlayer(context, samples, input);
  const { play } = player;
  const roll = createRoll(context, samples.roll[0], input);

  const land = (
    kind: "shut" | "stop",
    at: number,
    {
      coins,
      full,
      level,
      speed,
    }: Record<"coins" | "full" | "level" | "speed", number>
  ): number => {
    roll.stop(at);
    const pace = clamp(speed / full, HIT_FLOOR, 1);
    const end = play(kind, at, {
      level: level * pace ** HIT_CURVE,
      tone: HIT_DULL * (HIT_OPEN / HIT_DULL) ** pace,
    });
    const settled = play("coins", at + COINS_AFTER, {
      level: coins * pace ** COINS_CURVE,
    });
    return Math.max(end, settled);
  };

  const hear = (event: DrawerEvent, at: number): number => {
    switch (event.type) {
      case "key-down": {
        return play("key", at, { level: KEY_LEVEL });
      }
      case "key-up": {
        return play("keyUp", at, { level: KEY_UP_LEVEL });
      }
      case "key-locked": {
        return play("locked", at, { level: LOCKED_LEVEL, tone: LOCKED_TONE });
      }
      case "flag-down": {
        return play("flagDown", at, { level: FLAG_DOWN_LEVEL });
      }
      case "flag-up": {
        return play("flagUp", at, { level: FLAG_UP_LEVEL });
      }
      case "bell": {
        return play("bell", at, {
          level: BELL_LEVEL,
          pitch: BELL_PITCH,
          spread: BELL_PITCH_SPREAD,
        });
      }
      case "release": {
        return play("release", at, { level: RELEASE_LEVEL });
      }
      case "roll": {
        if (event.speed === 0) {
          roll.stop(at);
          return at;
        }
        return roll.move(event.speed, at);
      }
      case "stop": {
        return land("stop", at, {
          coins: STOP_COINS,
          full: STOP_FULL,
          level: STOP_LEVEL,
          speed: event.speed,
        });
      }
      case "shut": {
        return land("shut", at, {
          coins: SHUT_COINS,
          full: SHUT_FULL,
          level: SHUT_LEVEL,
          speed: event.speed,
        });
      }
      default: {
        return at;
      }
    }
  };

  return {
    dispose: () => {
      roll.dispose();
      player.dispose();
      for (const node of nodes) {
        node.disconnect();
      }
    },
    hear,
  };
};
