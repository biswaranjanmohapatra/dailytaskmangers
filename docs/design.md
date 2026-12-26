# Design

## The idea

Preparation is something you build up, so progress is shown as things that stack and stand: a
finished task is a slab on the day's stack, a day is a building in the plan, and a solved problem is
a block in a tower. Around them the app keeps its familiar look: white rounded cards on warm paper,
blue buttons, tinted boxes for figures, Space Grotesk for text and Space Mono for numbers.

- Blue is the action and today, green is done, amber is partly done or attention, red is missed.
  Ochre is LeetCode and blue is Codeforces in the coding statistics.
- Fonts are served by the app itself. All tokens are in `src/styles.css`, including the colours of
  the 3D scenes, in light and dark.
- The small grey text is a little darker than Tailwind's grey, so that it passes WCAG AA.

## The 3D scenes

| Page         | Scene (`src/components/three`)                      | What moves by itself                                        | What moves because of you                                                                                              |
| ------------ | --------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Today        | `TaskStackScene`: one slab for each task of the day | Open tasks float, the stack sways                           | A finished task slides or drops onto the stack and turns green; with the last one the stack turns once and gets a star |
| Dashboard    | `PlanCityScene`: one building for each day          | A slow wave runs through the plan, a pin hovers above today | Today's building grows with each finished task; pointing at a day names it                                             |
| Coding stats | `SolvedTowersScene`: one block for each problem     | A wave lifts the layers of the towers in turn               | Pointing at a tower or its name lifts it                                                                               |

All of them can be turned by dragging sideways. They show recorded data only (`planDays` in
`src/lib/plan-days.ts`, `src/lib/coding/stats.ts`).

`engine.ts` is the one stage behind them, `Stage3D.tsx` the frame around them:

- three.js is loaded when the browser is idle. Until then, and whenever 3D is not possible, a still
  drawing stands in its place (`DayStack`, a flat calendar, `BlocksFlat`). Tasks never wait for it.
- The idle motion runs at no more than 30 frames a second and stops off screen and in hidden tabs.
- Every scene has a Pause button; the choice is kept on the device. With the system's reduced motion
  setting the scenes stand still until Play is pressed.
- With data saver, on weak devices and without a graphics chip, the drawing stays and "Show in 3D"
  offers the scene. A device that falls behind first loses sharpness and shadows, then the motion.
- The scenes are hidden from screen readers. Everything they show is also text on the page.

## Smaller details

- Cards with a link or a figure lean back and lift under the pointer (`lift`).
- A status mark and today's streak cell turn over once, on the user's own action (`turn-over`).
- The task table is shared by Today and the dashboard and becomes cards on a phone.
- The phone menu is a dialog that keeps the focus, closes with Escape and gives the focus back.
- No animation delays an action.

## Coding statistics

- Users link public usernames on `/profile`. That is not a proof of ownership and is never called one.
  The names and the display name are part of `user_state.settings`, which row level security already
  limits to its owner, so no database change was needed.
- `/api/coding` accepts a platform and a username, never an address, and only from signed-in users.
  It asks each platform once for simultaneous requests, keeps answers for ten minutes and spaces
  Codeforces requests two seconds apart.
- If Codeforces turns the server away, the user's own browser asks it directly.
- Every part is `ok`, `hidden` (private) or `unavailable`. Missing data is said to be missing and is
  never shown as zero. If a part fails, its last good value for the same account stays.
- Solved totals are added across platforms, and a problem solved on both counts twice.
- Statistics are loaded when the app is open (older than ten minutes, or on Refresh), not while it is
  closed. They never complete a study task.
