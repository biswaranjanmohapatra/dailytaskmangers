# Design

## The idea

Preparation is something you build up, so the app is made of slabs and blocks. A finished task is a
slab on the day's stack; a solved problem is a block in a tower. Surfaces have a thin outline and a
solid lower edge, and buttons sink by that edge when pressed.

- One neutral (graphite with a trace of green) and one action colour (petrol).
- Colours keep one meaning: green is done, amber is attention, ochre is LeetCode, blue is Codeforces.
- Archivo for text, JetBrains Mono for code. Both are served by the app itself.
- All tokens are in `src/styles.css`. Tailwind's gray, zinc and blue scales are redefined there, so
  every page draws from the same palette in light and dark.

## Audit and decisions

| Problem found                                            | Change                                                                                    | Motion and why                                                | How                                                           | Cost and fallback                                                                                                                                                          |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Finishing a task felt the same as ticking a form         | A stack that grows with each finished task, on Today and the dashboard                    | A slab is set down once, only after the user's own click      | CSS 3D (`DayStack.tsx`)                                       | No library. With reduced motion the slab is just there                                                                                                                     |
| Status changes were easy to miss                         | A larger mark with a 44px touch area                                                      | The mark turns over once                                      | CSS (`turn-over`)                                             | None                                                                                                                                                                       |
| The streak was five coloured tiles                       | The five weeks as a calendar, with a sign as well as a colour                             | Today's cell turns over when the day is complete              | CSS                                                           | None                                                                                                                                                                       |
| Solved totals were a row of numbers                      | Towers of blocks by difficulty and platform; one block is one problem, or a stated number | Blocks are set down once; drag to turn, hover to pick one out | three.js, loaded when the browser is idle (`BlocksScene.tsx`) | Only on the coding page. Draws only on change. Still drawing (`BlocksFlat.tsx`) with reduced motion, without WebGL, with data saver, on weak devices and until 3D is ready |
| No activity history                                      | Heatmap with platform and period filters                                                  | A cell lifts under the pointer                                | SVG                                                           | Arrow keys, touch and a table                                                                                                                                              |
| Ratings were missing                                     | One chart per platform, never combined                                                    | The line draws itself once                                    | SVG                                                           | Arrow keys                                                                                                                                                                 |
| Task tables scrolled sideways on phones                  | One shared table that becomes cards                                                       | None: tasks must react at once                                | CSS grid                                                      |                                                                                                                                                                            |
| The dashboard repeated the same numbers in several boxes | Header, tasks first, one row of figures, compact subjects                                 | None                                                          |                                                               |                                                                                                                                                                            |
| The phone menu ignored Escape and lost the focus         | A dialog that keeps and returns the focus                                                 | Slides in                                                     | CSS                                                           |                                                                                                                                                                            |

No animation delays an action, loops, or runs while nothing changes.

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
