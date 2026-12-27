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

| Page         | Scene (`src/components/three`)                      | What moves by itself                                                                                                                      | What moves because of you                                                                                                                                                        |
| ------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today        | `TaskStackScene`: one slab for each task of the day | Open tasks float and turn                                                                                                                 | A finished task slides or drops onto the stack and turns green; with the last one the stack turns once and gets a star. The slab of the task in focus fills up as the timer runs |
| Dashboard    | `PlanCityScene`: one building for each day          | The camera travels along the street, a wave runs through it, a ball hops over the roofs of the last three weeks to today, marked by a pin | The replay builds the plan day by day and the camera goes with it; today's building shoots up with each finished task; pointing at a day names it                                |
| Coding stats | `SolvedTowersScene`: one block for each problem     | A wave lifts the blocks of the towers in turn                                                                                             | Pointing at a tower or its name lifts it                                                                                                                                         |

The camera flies in at the start and then keeps drifting around and up and down. All scenes can be
turned by dragging sideways. Full screen shows the whole scene, circles it, and adds tilting and
zooming; the wheel zooms only there, so it never holds up scrolling. The scenes show recorded data
only (`planDays` in `src/lib/plan-days.ts`, `src/lib/coding/stats.ts`).

`engine.ts` is the one stage behind them, `Stage3D.tsx` the frame around them:

- three.js is loaded when the browser is idle. Until then, and whenever 3D is not possible, a still
  drawing stands in its place (`DayStack`, a flat calendar, `BlocksFlat`). Tasks never wait for it.
- The idle motion stops off screen and in hidden tabs, and runs at no more than 30 frames a second on
  touch devices.
- Every scene has a Pause button; the choice is kept on the device. With the system's reduced motion
  setting the scenes stand still until Play is pressed.
- With data saver, on weak devices and without a graphics chip, the drawing stays and "Show in 3D"
  offers the scene. A device that falls behind first loses sharpness and shadows, then the motion.
- The scenes are hidden from screen readers. Everything they show is also text on the page. The full
  screen is a dialog that keeps the focus, closes with Escape and gives the focus back.

## Replay

"Replay my plan" and the slider next to it show the plan as it was on any day up to today. They only
change the picture, never the data, and work on the flat calendar too.

## The Moon: sign-in page and route

Both are based on the SELENE template by Scrolltide (built from its prompt, adapted to this app). Its
pictures are in `public/moon`; `d` are the wide ones, `m` those for phones.

- **Sign-in** (`src/components/moon/MoonLogin.tsx`): six picture layers of an Earthrise. The dust clears
  and the Earth rises by itself, and scrolling adds the crater and the astronaut. The form is there first
  and works without the pictures. The page scrolls natively, without the template's scroll library, and
  nothing is drawn while nothing moves. With reduced motion the finished picture stands still; with data
  saver no pictures are loaded.
- **Route** on the dashboard (`MoonRoute.tsx`, `route.ts`): the days of the plan on the way from the
  Earth to the Moon. It draws itself once up to today and follows the replay. The kilometres are the
  share of days gone by, not of finished tasks, and the page says so.

## Focus timer

`src/lib/focus.ts` holds the logic, `use-focus.ts` the storage, `FocusTimer.tsx` the controls on Today.

- It is a start time and a length, so it goes on counting while the page is closed or the phone sleeps.
- When it ends, or with "End and save", the whole minutes worked are added to the `focus` slot of
  `DayLog.minutes` for the day it was started on. That field already existed and is synced, so no
  database change was needed; it feeds the weekly hours on the dashboard.
- The running timer itself stays on the device and belongs to the account that started it.
- It never finishes a task by itself; it asks.

## Smaller details

- Cards with a link or a figure lift and lean towards the mouse (`lift`), and rows of cards swing up as
  they are scrolled into view (`rise`), where the browser can do that without a script.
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
