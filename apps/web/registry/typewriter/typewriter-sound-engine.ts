import type { TypewriterEvent } from "./typewriter-rig";
import { typewriterSoundSamples } from "./typewriter-sound-samples";

const MARKER_SEARCH = 0.2;

const TAKES = {
  backspace: [
    [4.259_73, 0.230_67],
    [4.570_4, 0.239_58],
    [4.889_98, 0.247_06],
  ],
  bell: [
    [6.692_13, 1.085_54],
    [7.857_67, 0.434_35],
    [8.372_02, 0.410_48],
    [8.862_5, 0.970_75],
  ],
  blow: [
    [0.18, 0.220_21],
    [0.480_21, 0.206_4],
    [0.766_6, 0.214_88],
    [1.061_48, 0.215_29],
    [1.356_77, 0.207_67],
    [1.644_44, 0.205],
    [1.929_44, 0.171_5],
    [2.180_94, 0.166_29],
    [2.427_23, 0.188_37],
    [2.695_6, 0.185_4],
  ],
  lever: [
    [11.133_44, 0.139_96],
    [11.353_4, 0.149_04],
    [11.582_44, 0.141_75],
  ],
  paperDrop: [
    [14.474_17, 0.32],
    [14.874_17, 0.32],
    [15.274_17, 0.24],
  ],
  paperOut: [
    [12.974_19, 0.519_98],
    [13.574_17, 0.32],
    [13.974_17, 0.42],
  ],
  paperWind: [
    [15.594_17, 0.63],
    [16.304_17, 0.56],
  ],
  ratchet: [
    [5.763_4, 0.154_81],
    [5.998_21, 0.156_19],
    [6.234_4, 0.144_58],
    [6.458_98, 0.153_15],
  ],
  run: [[11.804_19, 1.09]],
  space: [
    [2.961, 0.219_77],
    [3.260_77, 0.265_04],
    [3.605_81, 0.259_33],
    [3.945_15, 0.234_58],
  ],
  stop: [
    [9.913_25, 0.249_77],
    [10.243_02, 0.247_4],
    [10.570_42, 0.188_87],
    [10.839_29, 0.214_15],
  ],
  tick: [
    [5.217_04, 0.116_04],
    [5.413_08, 0.110_96],
    [5.604_04, 0.079_35],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

type TypewriterSampleKind = keyof typeof TAKES;

type TypewriterSamples = Record<TypewriterSampleKind, readonly AudioBuffer[]>;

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
): TypewriterSamples => {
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
  const samples: Partial<Record<TypewriterSampleKind, AudioBuffer[]>> = {};
  for (const [kind, takes] of Object.entries(TAKES)) {
    samples[kind as TypewriterSampleKind] = takes.map(cut);
  }
  return samples as TypewriterSamples;
};

export const loadTypewriterSamples = async (
  context: BaseAudioContext,
  signal: AbortSignal
): Promise<TypewriterSamples> => {
  const response = await fetch(typewriterSoundSamples, { signal });
  const sprite = await context.decodeAudioData(await response.arrayBuffer());
  return cutSprite(context, sprite);
};

export type { TypewriterSamples };

export interface TypewriterGraph {
  dispose: () => void;
  hear: (event: TypewriterEvent, at: number) => number;
}

const MASTER = 0.8;
const CLIP_KNEE = 0.7;
const CLIP_STEPS = 2048;

const MAX_VOICES = 48;
const PITCH_SPREAD = 0.04;
const LEVEL_SPREAD = 0.15;

const BLOW_LEVEL = 1;
const BLOW_COVERED_LEVEL = 0.55;
const BLOW_COVERED_PITCH = 0.94;
const SPACE_LEVEL = 0.45;
const BACKSPACE_LEVEL = 0.4;
const TICK_LEVEL = 0.16;
const TICK_AFTER_BLOW = 0.03;
const BELL_LEVEL = 0.5;
const RATCHET_LEVEL = 0.4;
const STOP_LEVEL = 0.85;
const STOP_FULL = 0.6;
const STOP_FLOOR = 0.25;
const LEVER_LEVEL = 0.3;

const RUN_LEVEL = 0.025;
const RUN_FULL = 0.6;
const RUN_HOLD = 0.06;
const RUN_SLOW = 0.8;
const RUN_FAST = 1.15;
const RUN_DULL = 900;
const RUN_OPEN = 4000;
const RUN_FLOOR = 120;
const GRAIN = 0.022;
const GRAIN_DETUNE = 0.07;
const GRAIN_JITTER = 0.2;
const GRAIN_SPREAD = 0.35;
const GRAIN_STEPS = 64;
const GRAIN_ATTACK = 0.08;
const GRAINS_SLOW = 20;
const GRAINS_FAST = 60;

const SHIFT_LEVEL = 0.3;
const SHIFT_PITCH = 0.82;
const HAND_KEY_LEVEL = 0.35;
const HAND_KEY_PITCH = 1.12;
const JAM_LEVEL = 0.3;
const JAM_PITCH = 0.75;
const SHEET_LEVEL = 0.2;
const PAPER_OUT_LEVEL = 0.65;
const PAPER_DROP_LEVEL = 0.4;
const PAPER_DROP_AFTER = 0.06;
const PAPER_WIND_LEVEL = 0.5;
const SAME_INSTANT = 0.008;

const SPACE_KEY = "Space";
const BACKSPACE_KEY = "Key_backspace";
const SHIFT_KEYS = new Set([
  "Key_shift_left",
  "Key_shift_lock",
  "Key_shift_right",
]);
const HAND_KEYS = new Set(["Key_margin_release", "Key_tab"]);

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
}

const createPlayer = (
  context: BaseAudioContext,
  samples: TypewriterSamples,
  output: AudioNode
) => {
  const playing = new Set<AudioBufferSourceNode>();
  const last = new Map<TypewriterSampleKind, number>();
  const startedAt = new Map<TypewriterSampleKind, number>();

  const pick = (kind: TypewriterSampleKind): AudioBuffer => {
    const takes = samples[kind];
    let index = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && index === last.get(kind)) {
      index = (index + 1) % takes.length;
    }
    last.set(kind, index);
    return takes[index];
  };

  const play = (kind: TypewriterSampleKind, at: number, shot: Shot = {}) => {
    const since = Math.abs(at - (startedAt.get(kind) ?? -1));
    if (playing.size >= MAX_VOICES || since < SAME_INSTANT) {
      return at;
    }
    startedAt.set(kind, at);
    const buffer = pick(kind);
    const rate = (shot.pitch ?? 1) * vary(PITCH_SPREAD);
    const source = new AudioBufferSourceNode(context, {
      buffer,
      playbackRate: rate,
    });
    const gain = new GainNode(context, {
      gain: (shot.level ?? 1) * vary(LEVEL_SPREAD),
    });
    source.connect(gain).connect(output);
    playing.add(source);
    source.addEventListener("ended", () => {
      source.disconnect();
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

const createRun = (
  context: BaseAudioContext,
  bed: AudioBuffer,
  output: AudioNode
) => {
  const tone = new BiquadFilterNode(context, {
    Q: 0.5,
    frequency: RUN_DULL,
    type: "lowpass",
  });
  const floor = new BiquadFilterNode(context, {
    frequency: RUN_FLOOR,
    type: "highpass",
  });
  const level = new GainNode(context, { gain: 0 });
  level.connect(floor).connect(tone).connect(output);
  const envelope = grainWindow();
  const grains = new Set<AudioBufferSourceNode>();
  let nextGrain = 0;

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
      const pace = clamp(Math.abs(speed) / RUN_FULL, 0, 1);
      if (pace === 0) {
        return at;
      }
      const rate = RUN_SLOW + (RUN_FAST - RUN_SLOW) * pace;
      const density = GRAINS_SLOW + (GRAINS_FAST - GRAINS_SLOW) * pace;
      holdAt(level.gain, at);
      level.gain.setTargetAtTime(RUN_LEVEL * pace ** 0.6, at, 0.012);
      level.gain.setTargetAtTime(0, at + RUN_HOLD, 0.02);
      tone.frequency.setTargetAtTime(
        RUN_DULL + (RUN_OPEN - RUN_DULL) * pace,
        at,
        0.03
      );
      nextGrain = Math.max(nextGrain, at);
      while (nextGrain < at + RUN_HOLD) {
        grain(nextGrain, rate);
        nextGrain += vary(GRAIN_JITTER) / density;
      }
      return nextGrain + GRAIN;
    },
    stop: (at: number) => {
      holdAt(level.gain, at);
      level.gain.setTargetAtTime(0, at, 0.006);
    },
  };
};

export const createTypewriterGraph = (
  context: BaseAudioContext,
  samples: TypewriterSamples,
  destination: AudioNode = context.destination
): TypewriterGraph => {
  const { input, nodes } = buildOutput(context, destination);
  const player = createPlayer(context, samples, input);
  const { play } = player;
  const run = createRun(context, samples.run[0], input);
  let blownAt = Number.NEGATIVE_INFINITY;

  const hear = (event: TypewriterEvent, at: number): number => {
    switch (event.type) {
      case "key": {
        if (event.name === SPACE_KEY) {
          return play("space", at, { level: SPACE_LEVEL });
        }
        if (event.name === BACKSPACE_KEY) {
          return play("backspace", at, { level: BACKSPACE_LEVEL });
        }
        if (SHIFT_KEYS.has(event.name)) {
          return play("space", at, { level: SHIFT_LEVEL, pitch: SHIFT_PITCH });
        }
        if (HAND_KEYS.has(event.name)) {
          return play("backspace", at, {
            level: HAND_KEY_LEVEL,
            pitch: HAND_KEY_PITCH,
          });
        }
        return at;
      }
      case "strike": {
        blownAt = at;
        return event.covered
          ? play("blow", at, {
              level: BLOW_COVERED_LEVEL,
              pitch: BLOW_COVERED_PITCH,
            })
          : play("blow", at, { level: BLOW_LEVEL });
      }
      case "escapement": {
        return play("tick", Math.max(at, blownAt + TICK_AFTER_BLOW), {
          level: TICK_LEVEL,
        });
      }
      case "bell": {
        return play("bell", at, { level: BELL_LEVEL });
      }
      case "catch": {
        return play("ratchet", at, { level: RATCHET_LEVEL });
      }
      case "jam": {
        return play("space", at, { level: JAM_LEVEL, pitch: JAM_PITCH });
      }
      case "sheet-out": {
        return play("paperOut", at, { level: PAPER_OUT_LEVEL });
      }
      case "sheet": {
        return play("paperDrop", at + PAPER_DROP_AFTER, {
          level: PAPER_DROP_LEVEL,
        });
      }
      case "sheet-in": {
        return play("paperWind", at, { level: PAPER_WIND_LEVEL });
      }
      case "wind": {
        return play("ratchet", at, { level: SHEET_LEVEL });
      }
      case "carriage-move": {
        return run.move(event.speed, at);
      }
      case "carriage-stop": {
        run.stop(at);
        const pace = clamp(event.speed / STOP_FULL, STOP_FLOOR, 1);
        return play("stop", at, { level: STOP_LEVEL * pace ** 0.7 });
      }
      case "lever-back": {
        return play("lever", at, { level: LEVER_LEVEL });
      }
      default: {
        return at;
      }
    }
  };

  return {
    dispose: () => {
      run.dispose();
      player.dispose();
      for (const node of nodes) {
        node.disconnect();
      }
    },
    hear,
  };
};
