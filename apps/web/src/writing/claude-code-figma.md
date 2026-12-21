I asked Claude Code to draw a screen in Figma with our design system. It invented components that don’t exist.

Now it builds screens with our real components and checks its own work.

## The first screens

At Yoojo, our design system lives in two places: React components in the codebase and a Figma library. I wanted Claude Code to read our design guidelines and draw mockups with that library through Figma’s MCP server.

It drew screens fast, and at a glance they looked fine. Inside, colours were typed by hand instead of using our tokens, components were copied and detached, and some patterns exist nowhere in our product.

I asked where one of its choices came from. It had made it up, and it kept making things up with the same confidence.

<Figure name="claude-code-figma/first-try" caption="Its first try at a screen, the four things it made up circled, then the same screen as it draws it today." />

So I wrote longer guidelines, with more examples and more “always” and “never”. Lines like these:

| Rule | What it says |
| --- | --- |
| Touch targets | At least 44 × 44, both sides, not one. |
| Instances stay linked | Every component on a screen is an attached instance. |
| 4-based rhythm | 4 between a title and its subtitle, 8 between related items… |

It didn’t work. Every rule that only lived in prose got broken at some point. A 44 × 32 button here, a detached card there, a 13 px gap somewhere nobody would look.

## Checks instead of instructions

> How would a designer know their mockup is wrong?
>
> Someone reviews it.

So I wrote a linter for Figma files. It’s a Figma plugin, so designers can run it too. Every rule in our guidelines that could be checked became a check. Is this colour a token? Is this button from the library or a copy? Does this instance override its component? Does every button in the prototype lead somewhere?

It has 42 rules in six families today. A few of them:

| Rule | What it checks |
| --- | --- |
| `TOK-COLOR` | Every colour is bound to a design system variable, no hex typed by hand |
| `CMP-DETACH` | No detached instances |
| `CMP-LOOKALIKE` | No frame rebuilt by hand to look like a library component |
| `GL-TOUCH` | 44 px touch targets |
| `STR-CLIP` | No layer cut by a clipping parent, like a badge sliced off at its frame’s edge |
| `PRO-CTA` | Every call to action in the prototype goes somewhere |

<Figure name="claude-code-figma/panel" caption="The linter in Figma: issues grouped by rule, a score per screen, and a fix on each finding." />

## Testing with a fresh agent

To see if it worked, I opened fresh Claude Code sessions with zero context and gave them one sentence: “rebuild this page from our app in Figma, and see it through on your own.”

Runs took up to 8 rounds of review, and a round took about a quarter of an hour. Before every lint, the agent retyped the entire linter into Figma, 160 to 245 KB of code, token by token. Sending it took 3 to 20 minutes a round, and fourteen times it got cut off halfway.

<Figure name="claude-code-figma/retype" caption="Retyping the linter before every lint, against one line the hook swaps for the file on disk." />

The agent now writes one line naming the linter:

```text
// figma-design:lint-components {"PAGE_ID":"0:1","TARGET_IDS":["12:34"]}
```

<Figure name="claude-code-figma/hook" caption="The agent sends one line; on the way to Figma, the hook swaps it for the linter file in the skill." />

Before the call reaches Figma, a Claude Code hook replaces that line with the linter file from the skill. The agent never sends the linter itself, so a lint can’t get cut off halfway. The hook is one entry in the project’s `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "mcp__figma__use_figma",
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/hooks/inject-figma-design-script.mjs"
          }
        ]
      }
    ]
  }
}
```

The lint step went from minutes to about six seconds, and runs dropped to 2 or 3 rounds. A round still takes a while, but the agent spends it fixing instead of typing.

Next came auto-fixes. One pass lints, fixes and lints again until nothing is left to fix. Designers get the same thing in the plugin: one button applies every fix.

<Figure name="claude-code-figma/lint" caption="Fix (3) applies every auto-fix in one pass." />

## Hitting Figma’s rate limit

Next I tried more agents. Over one day, nineteen agents worked in Figma, in waves of four or five on the same file. One session passed 1,000 Figma calls, another made 1,142.

Late that night, Figma started refusing. One subagent building a fourth screen got four refusals in a row, retried for nine minutes, then reported that we had spent the day’s quota. We hadn’t. It was a throttle.

A lot of the calls were useless. The agents double-checked every edit they had just made, took eight screenshots where two would do, and several of them hit the same file at once.

So Claude got a budget. This is the actual file, almost word for word:

| What | Budget |
| --- | --- |
| Writes | One `use_figma` batching every edit. Its return is the state it changed, so no verify-read follows it. |
| Screenshots | Two at most, one after composition, one after a visual fix. |
| Parallel agents | At most two subagents work in Figma at once. |
| Refusals | A “tool call limit” refusal is a throttle, not a spent daily quota: wait 60–90 s, send one call at a time, and keep going. |

Minutes later, that fourth screen was built in **8 calls**. The same agent had needed 32 for the first three.

## Saying no to new rules

Every time something broke, the agents wanted to add a rule: one for this component, one for that edge case, one about polish. The more rules the instructions had, the worse the agents followed them.

So I cut. “Too specific, remove it.” “If the problem isn’t supposed to happen, we don’t need a fix for it.” Anything the linter already checks came out of the instructions, and so did anything the model already does well.

Some of what came out: a rule for one component’s status prop (“too specific”), a rule about visual polish (the linter and the review already cover it), the Figma file id in the skill’s description, a rule asking for field names in English.

The entry file got the same treatment. At its peak it was 8 KB of rules the agent read on every task. Now it’s a 3.3 KB router that says which file to open for which job, and the detail lives in files the agent only reads when it needs them.

## What the skill looks like now

A Claude Code skill is a folder: one entry file the agent always reads, and files it only opens when it needs them. The hook sits next to it, outside the skill.

```tree
.claude/
├── settings.json  registers the hook on every use_figma call
├── hooks/
│   └── inject-figma-design-script.mjs  swaps in the script
└── skills/figma-design/
    ├── SKILL.md  the router: which file to read for which job
    ├── guideline.md  the design rules (layout, colour, typography)
    ├── app-to-ds.md  “this pattern in our app = this Figma component”
    ├── library.md  laws for editing the component library itself
    ├── review.md  the lint + spec review loop, and when it’s done
    ├── fix.md  how to fix what the linter reports
    ├── mcp-quota.md  the call budget
    ├── traps-*.md  Figma API behaviour that surprised me
    ├── …  annotations, naming, descriptions, state colours, lint
    ├── evals/  the zero-context runs
    └── scripts/  run by name, never retyped
        ├── lint-components.use_figma.js  one linter pack per rule family
        ├── lint-tokens.use_figma.js
        ├── lint-structure.use_figma.js
        ├── lint-contrast.use_figma.js
        ├── lint-fix-*.use_figma.js  the auto-fixes
        └── …  layout, setup, helpers
```

`SKILL.md` also says when the work is _done_. A mockup is done when every block that differs from the code carries its annotation, the layout script has run, and the lint + spec review has reached its end. Without that line, agents stopped whenever they felt like it.

The `traps-*.md` files are the only place I kept long explanations, because no linter can catch them. One example: if you edit the text inside a component’s slot, Figma freezes that text’s colour, and switching the variant later no longer recolours it. An agent can’t guess that. It has to be told once, in the file it reads before touching slots.

## If you’re starting

**Write checks before you rewrite prompts.** Every rule I only wrote down got broken at some point. None of the ones the linter checks did.

**Give your designers the same tool as your agent.** When both get feedback from the same linter, nobody argues about whose mockup is “right”.

**Test with a fresh agent and zero context.** It shows what you forgot to say, and what you said that nobody needed.

**Give your agents a budget.** Left alone, mine verified every edit twice and screenshotted everything. That’s fine at 10 calls and painful at 1,000.

**Say no to most new rules.** Keep the entry file small, turn what you can into checks, and let the agent open the details only when it needs them.

## Where we are now

Claude builds a screen from a one-line request, using only our real components and tokens. It annotates every block that differs from what’s in the code, so a developer knows exactly what to change.

<Figure name="claude-code-figma/build" caption="One request, two screens: each change annotated for the developer, and the prototype linked." />
