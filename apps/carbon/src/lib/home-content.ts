import type { RichText } from "./rich-text.ts";
import { GITHUB_URL, LICENSE_URL, PRIVACY_PATH } from "./site.ts";

// Every claim is backed by Carbon's v1 spec (carbon/.scratch/carbon-v1), its
// README and its Swift sources; never promise more than they do.

/** Follows the product's name, which the page sets as its `h1`. */
export const STATEMENT =
  "is free, open source meeting transcription for Mac: a lightweight, native app that turns every meeting into a Markdown file on your Mac, ready for any AI agent. No sign-in, no bot, no cloud.";

export const DOWNLOAD_LABEL = "Download Carbon for Mac";

interface HomeSection {
  body: RichText;
  id: string;
  title: string;
}

export const STARTS: HomeSection = {
  body: [
    "When Zoom, Google Meet, Teams or any other meeting app starts using your microphone, Carbon starts transcribing. ",
    {
      emphasis:
        "Its menu bar icon becomes three bars that follow your microphone",
    },
    " for as long as it does. Click Stop on its notification and nothing is kept.",
  ],
  id: "starts",
  title: "It starts with your call",
};

export const SPEAKERS: HomeSection = {
  body: [
    "Your voice is labelled Me, the others Speaker A, B and C. Your calendar event names the meeting and its participants, and in a 1:1 the other person’s lines carry their name. ",
    { emphasis: "Name a voice once and Carbon recognizes it" },
    " in your next meetings. When it isn’t sure, it doesn’t guess.",
  ],
  id: "speakers",
  title: "It knows who said what",
};

export const FILES: HomeSection = {
  body: [
    "Each meeting is a plain Markdown file, one line per turn with the speaker and the time, so ",
    { emphasis: "a search hit always says who and when" },
    ". Press ",
    { keys: ["⇧", "⌘", "C"] },
    " on a meeting to copy its path for Claude Code, Codex or any agent.",
  ],
  id: "files",
  title: "It writes a file your agent can read",
};

export const PRIVATE: HomeSection = {
  body: [
    "Carbon transcribes with Apple’s on-device speech recognition and deletes the audio once the transcript is written. ",
    { emphasis: "No account, no analytics, no server." },
    " ",
    { href: PRIVACY_PATH, text: "Read the privacy details" },
    ".",
  ],
  id: "private",
  title: "It never leaves your Mac",
};

export const SAMPLE_FILE_PATH = "~/Carbon/2026/2026-10-27-launch-sync.md";

export const SAMPLE_FILE = `---
provider: Google Meet
date: 2026-10-27T10:00:00-04:00
title: Launch sync
duration: 42:10
participants:
  - Dana Kim <dana@example.com>
  - Marcus Lee <marcus@example.com>
---

## Transcript

**Me** [0:04] Can we lock the launch date today?

**Dana Kim** [0:09] Yes. We moved it to November 12.

**Marcus Lee** [0:15] I'll update the announcement this afternoon.`;

interface FaqItem {
  answer: RichText;
  question: string;
}

export const FAQ: FaqItem[] = [
  {
    answer: [
      "No. Carbon listens on your Mac and never joins the call, so nobody sees a bot. That also means telling the others they’re being recorded is up to you.",
    ],
    question: "Does anyone on the call know Carbon is running?",
  },
  {
    answer: [
      "Zoom, Microsoft Teams and Webex in their apps, Google Meet and other calls in your browser, and FaceTime, including iPhone calls relayed to your Mac. Zoom, Teams and Webex calls start Carbon even when you join muted. If it ever misses a call, choose Start Transcribing in its menu.",
    ],
    question: "Which meeting apps does it work with?",
  },
  {
    answer: [
      "No. Carbon has no account, no analytics and no server. It goes online only to check for updates, to download Apple’s speech recognition for your languages and, if you turn on its webhook, to send each meeting’s details to the URL you set, never the transcript.",
    ],
    question: "Does anything leave my Mac?",
  },
  {
    answer: [
      "Any language Apple’s on-device speech recognition supports. Choose Add Languages… in the Meeting Language menu to pick yours. If a call turns out to be in another one, switch from the notification or the menu bar and Carbon transcribes it again from the start.",
    ],
    question: "Which languages does it transcribe?",
  },
  {
    answer: [
      "Click Stop on the notification and Carbon throws away everything it captured. To skip an app for good, add it to Ignored Apps in Settings, or turn off Transcribe Meetings automatically and choose for each call.",
    ],
    question: "What if I don’t want a call transcribed?",
  },
  {
    answer: [
      "Yes. Open it in Carbon or in any editor. Carbon never overwrites your changes, even when you name a speaker later.",
    ],
    question: "Can I edit a transcript?",
  },
  {
    answer: [
      "Carbon deletes the audio once the transcript is written. Turn on Keep audio after transcribing in Settings to keep each meeting’s recording.",
    ],
    question: "Can I keep the recording?",
  },
  {
    answer: [
      "Carbon transcribes with SpeechTranscriber, the on-device speech recognition Apple built into macOS 26.",
    ],
    question: "Why does Carbon need macOS 26?",
  },
  {
    answer: [
      "Yes. Carbon is ",
      { href: LICENSE_URL, text: "MIT licensed" },
      " and its code is on ",
      { href: GITHUB_URL, text: "GitHub" },
      ".",
    ],
    question: "Is Carbon free?",
  },
];

export const INSTALL_NOTE =
  "Carbon is free. Drag it to Applications and it shows up in your menu bar. It updates itself.";

export const REQUIREMENTS =
  "macOS 26 or later on Apple silicon. Carbon asks for microphone, system audio recording and calendar access, to notice your calls and name them after your events.";
