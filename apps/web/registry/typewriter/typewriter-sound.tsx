"use client";

import { createContext, use, useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { useTypewriterEvents } from "./typewriter";
import type { TypewriterEvent } from "./typewriter-rig";
import type {
  TypewriterGraph,
  TypewriterSamples,
} from "./typewriter-sound-engine";

const LEAD = 0.005;
const LATE_MS = 400;
const WAKE_EVENTS = [
  "pointerdown",
  "pointerup",
  "keydown",
  "touchend",
] as const;

type Subscribe = ReturnType<typeof useTypewriterEvents>["subscribe"];

interface Player {
  graph: TypewriterGraph | null;
  loading: boolean;
  missed: { at: number; event: TypewriterEvent }[];
  muted: boolean;
  unsubscribe: () => void;
}

const page = {
  abort: new AbortController(),
  context: null as AudioContext | null,
  players: new Set<Player>(),
  samples: null as Promise<TypewriterSamples> | null,
};

const isOn = (player: Player) => !player.muted && !document.hidden;

const anyOn = () => [...page.players].some(isOn);

const suspend = () => {
  if (page.context?.state === "running") {
    void page.context.suspend();
  }
};

const prepare = async (player: Player, context: AudioContext) => {
  player.loading = true;
  try {
    const { createTypewriterGraph, loadTypewriterSamples } =
      await import("./typewriter-sound-engine");
    page.samples ??= loadTypewriterSamples(context, page.abort.signal);
    const samples = await page.samples;
    if (!page.players.has(player) || page.context !== context) {
      return;
    }
    const graph = createTypewriterGraph(context, samples);
    player.graph = graph;
    const now = performance.now();
    for (const { at, event } of player.missed) {
      if (isOn(player) && now - at < LATE_MS) {
        graph.hear(event, context.currentTime + LEAD);
      }
    }
  } catch (error) {
    page.samples = null;
    if (!page.abort.signal.aborted) {
      reportError(error);
    }
  } finally {
    player.loading = false;
    player.missed = [];
  }
};

const wake = () => {
  if (!anyOn()) {
    return;
  }
  if (page.context === null && typeof AudioContext !== "undefined") {
    page.context = new AudioContext({ latencyHint: "interactive" });
  }
  const { context } = page;
  if (context === null) {
    return;
  }
  if (context.state !== "running") {
    void context.resume();
  }
  for (const player of page.players) {
    if (isOn(player) && player.graph === null && !player.loading) {
      void prepare(player, context);
    }
  }
};

const onVisibility = () => {
  if (document.hidden || !anyOn()) {
    suspend();
  } else if (page.context !== null) {
    wake();
  }
};

const hear = (player: Player, event: TypewriterEvent) => {
  const { context } = page;
  if (context === null || !isOn(player)) {
    return;
  }
  const { graph } = player;
  if (graph === null) {
    if (player.loading && event.type !== "carriage-move") {
      player.missed.push({ at: performance.now(), event });
    }
    return;
  }
  if (context.state !== "running") {
    void context.resume();
  }
  graph.hear(event, context.currentTime + LEAD);
};

const attach = () => {
  for (const type of WAKE_EVENTS) {
    document.addEventListener(type, wake, true);
  }
  document.addEventListener("visibilitychange", onVisibility);
};

const detach = () => {
  for (const type of WAKE_EVENTS) {
    document.removeEventListener(type, wake, true);
  }
  document.removeEventListener("visibilitychange", onVisibility);
  page.abort.abort();
  page.abort = new AbortController();
  page.samples = null;
  if (page.context !== null && page.context.state !== "closed") {
    void page.context.close();
  }
  page.context = null;
};

function createPlayer(subscribe: Subscribe, muted: boolean): Player {
  const player: Player = {
    graph: null,
    loading: false,
    missed: [],
    muted,
    unsubscribe: () => undefined,
  };
  if (page.players.size === 0) {
    attach();
  }
  page.players.add(player);
  player.unsubscribe = subscribe((event) => hear(player, event));
  return player;
}

function disposePlayer(player: Player) {
  player.unsubscribe();
  player.graph?.dispose();
  player.graph = null;
  page.players.delete(player);
  if (page.players.size === 0) {
    detach();
  }
}

const TypewriterAudioContext = createContext(false);

function TypewriterAudioProvider({
  children,
  muted,
}: {
  children: ReactNode;
  muted: boolean;
}) {
  return (
    <TypewriterAudioContext value={muted}>{children}</TypewriterAudioContext>
  );
}

function TypewriterAudio({ muted = false }: { muted?: boolean }) {
  const { subscribe } = useTypewriterEvents();
  const silenced = muted || use(TypewriterAudioContext);
  const player = useRef<Player | null>(null);

  useEffect(() => {
    const made = createPlayer(subscribe, silenced);
    player.current = made;
    return () => {
      disposePlayer(made);
      player.current = null;
    };
  }, [subscribe]);

  useEffect(() => {
    if (!player.current) {
      return;
    }
    player.current.muted = silenced;
    if (!anyOn()) {
      suspend();
    } else if (navigator.userActivation?.isActive) {
      wake();
    }
  }, [silenced]);

  return null;
}

export { TypewriterAudio, TypewriterAudioProvider };
