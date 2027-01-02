# DESIGN.md: Clairday

> Read this before changing any UI. Extend it; don't contradict it.
> Last updated: 2027-01-02

## Job
When something pops into my head in the middle of the day, I want to get it out in one keystroke, so I can stop holding it and get back to what I was doing.

## The one idea
**Out of your head, onto the page.** Capture is instant; finishing the day feels like a clear sky.

## Mode
Quiet, with one Character moment ("Clear day.") at the very end of the day's list. A to-do list is used dozens of times a day, so the frequent path stays plain and fast.

## Positioning (decided 2026-12-02)
Minimal to look at, complete underneath. It's for people who dislike managing to-do apps but still need to stay organised: everything a task tracker needs, with nothing to maintain.

**The zero-maintenance test.** Every feature must pass all three:
1. **No setup.** It works the first time without configuration. A typed word turns it on.
2. **Hidden until used.** It adds no permanent screen, column or button. It appears when the task has it.
3. **No chores.** It never creates upkeep: no reviews, no grooming, no empty projects to archive. Where upkeep is unavoidable, the app does it.

## Who it's for
People who work on a laptop all day: developers, freelancers, designers, writers. Their hands are on the keyboard and their attention is on something else.

## Real-use context
Mid-task, in another app (editor, terminal, browser, call), interrupted by a thought. They want it out of their head without leaving what they're doing. No account, no signal needed.

## Muscle-memory rules (decided 2026-12-02)
- One global key to reach the app, from anywhere, always the same.
- Each action has exactly one key, and it is the same in every surface (panel, main window, menu bar).
- Capture never asks a question. Typed words do the filing; defaults handle the rest.
- Same place, same size, no animation, no layout shift, so hands can move before eyes check.
- A whole day can be run without touching the mouse or trackpad, and equally without a single shortcut. Keys are the fast path, never the only path: every action also has a visible click target, and pointer habits (click the menu bar icon, swipe a row, right-click, drag) are first-class.

## Core loop
1. Press `N` (or just start in the focused field)
2. Type the thing
3. Press Enter (it's saved, the field stays focused for the next one)

Target: one keystroke after typing. Completing a task is one click or one tap.

## Signature moment
- Where: the moment the last task for today is checked off.
- What: the list settles, a horizon line draws across, and "Clear day." appears with when you finished and how many you did.
- Feel: one 300ms ease-out line and a fade. Under Reduce Motion it only fades.
- Supporting detail: typing "tomorrow" or "later" anywhere shows a quiet "→ Later" hint and files the task under Later. No date pickers.

## Tokens
- **Spacing:** Tailwind's 4px scale only (1, 2, 3, 4, 6, 8, 12, 16)
- **Type:** Hanken Grotesk. Sizes: 13 / 15 / 17 / 28 / 40. Weights: 400 body, 500 labels, 600 headings. All counts use tabular digits.
- **Color roles (light / dark):**
  - bg: oklch(0.985 0.004 70) / oklch(0.17 0.006 70)
  - surface: oklch(1 0 0) / oklch(0.215 0.007 70)
  - ink: oklch(0.24 0.012 70) / oklch(0.94 0.006 70) (15.8 : 1 / 16.0 : 1)
  - ink-2: oklch(0.49 0.012 70) / oklch(0.72 0.01 70) (6.0 : 1 / 7.7 : 1)
  - accent, "persimmon", for the checkbox, focus and the Later hint only: oklch(0.55 0.17 40) / oklch(0.74 0.14 45)
  - on-accent: white / oklch(0.17 0.006 70)
- **Radius:** 8 for controls, 12 for the composer card (concentric with its 4px inset), full for checkboxes and the toast
- **Elevation:** layered shadow `0 0 0 1px a/.06, 0 1px 2px -1px a/.06, 0 2px 4px a/.04`; in dark mode, a 1px ring at white/.08
- **Motion:**
  - Curve: ease-out `cubic-bezier(0.23, 1, 0.32, 1)`
  - Press: scale 0.97 over 160ms
  - Strike-through draw: 160ms
  - New row: fade in plus a 4px rise over 150ms
  - No motion: delete, typing, keyboard shortcuts
  - Delight only for "Clear day."
- **Icons:** Jiggicons by Adrian Abelarde (`jiggicons-react`), outline variant, using only the 80 free icons for now. In use: Clock for "Do tomorrow", Calendar for "Do today", Download for Export, Upload for Import, and Bell is reserved for reminders. Glyphs the free set lacks (plus, close, chevron, repeat) are drawn in `components/icons.tsx` on the same 24px grid with a 1.5 stroke and round caps. Shown at 18px in rows and 16px in the footer and meta lines.
  - Motion: icons play their spring on pointer hover, which previews an action and never delays it. Keyboard shortcuts never trigger motion or sound. The library already respects Reduce Motion.
  - Sound: plays only on a direct click of an icon control (Do tomorrow/today, Export, Import), at volume 0.5, never on hover.
  - Signature: when the day is just cleared, the WeatherMoon icon (accent colour) plays its motion and sound beside "Clear day.". It stays still and silent when the app opens on a day that's already clear.
  - Setting: a "Sound on/off" toggle in the footer, on by default and saved on this device (`clairday.sound`). Motion has no toggle; Reduce Motion covers it.
  - Native: use `jiggicons-swift` with the same names.
  - Licence: free icons may be used in a paid app with no credit, but may not be redistributed as icons. Paid icons, if bought, stay out of any public repository.

## Voice
Plain, calm, a little warm. Button: "Undo". Empty: "Nothing here yet." Error: "Couldn't save on this device. Your tasks stay until you close this tab."

## Banned
- Stock Geist/Inter defaults, purple/blue gradients, gradient text
- Emoji as icons; colored accent bars on cards; cards inside cards
- "Are you sure?" for reversible actions (use Undo)
- Confetti, bouncing, streak guilt, badges
- Animations on frequent actions longer than 160ms

## Features, and why each one earns its place
- **Typed dates:** "fri", "next week", "in 3 days", "later". Capture stays one line, with no pickers. Ambiguous short words ("sun", "sat", "wed") are ignored, so "Buy sun cream" stays a plain task.
- **Repeats:** "every day", "weekdays", "every mon". Completing a repeating task files the next one quietly, with no toast, because completing is a frequent action.
- **#tags with a filter row:** for people with a few areas of life. Filtering never shows "Clear day.", because that moment belongs to the whole day.
- **Keyboard control:**
  - J/K to move between tasks
  - X to complete, E to edit, T to switch between today and tomorrow, ⌫ to delete
  - ⌥↑↓ to reorder; drag also reorders with a mouse
  - None of these animate.
- **Week strip:** seven dots for the days you cleared everything. It shows progress you can see, deliberately with no streak count and no guilt.
- **Export and import:** your data is yours. An import replaces everything, with Undo.
- **Install and offline:** a web app manifest plus a service worker (production only). It opens instantly from the dock or home screen with no connection. The icon is the completed checkbox.
- **Paste a list:** pasting two or more lines asks once ("Add 6 tasks?") and shows how each line was read. Bullets, numbers and `[ ]` are stripped. It's one undo step.
- **Rolled over:** dated tasks whose day has passed get one calm line: "Keep for today" or "Move to Later". Repeats are excluded because they reschedule themselves.
- **Undo anything:** every change goes through one history, so ⌘Z steps back through completes, moves, edits, reorders, pastes and imports. Only delete, import and paste show an Undo toast; for frequent actions a toast would be noise. ⌘Z shows a brief "Undone".

## Decisions log
- 2026-12-01: added typed dates, repeats, tags, keyboard control, the week strip, and export/import. Rejected: priorities, projects, reminders and notifications, sub-tasks. They compete with one-line capture.
- 2026-12-01: added install/offline, paste-a-list, the rolled-over prompt and full undo history. Still rejected: reminders, priorities, projects, sub-tasks, sync. Sync needs accounts, which breaks "no sign-up before value".
- 2026-12-01: the service worker registers in production only, so development never serves stale files.
- 2026-12-01: drag-to-reorder uses native HTML drag and drop, so it works with a mouse only. On touch, use "Do today" and "Do tomorrow" for now.
- 2026-12-01: localStorage only, no account. A to-do list's value is instant capture; sign-up would be friction before value.
- 2026-12-02: reminders are now in, narrowly. Typing a time ("tomorrow 4pm", "fri at 9") sets a reminder for that moment. Typing a date alone only files the task under that day, with no notification. Notification permission is asked the first time someone types a time, not at launch. This reverses the 2026-12-01 rejection, because timed tasks without a reminder are useless and the reminder costs no extra step.
- 2026-12-02: the native plan is in `docs/roadmap.md` (all versions) and `docs/v1-plan.md` (v1 in detail). These are the plan's decisions:
  - sub-tasks return only as checklists inside a task;
  - priority returns only as a single `!` pin;
  - the native app uses SF Pro (Hanken Grotesk stays on the web);
  - the Dock icon shows only while the main window is open;
  - the menu bar switches to a moon icon after the end of the workday instead of showing text.
- 2026-12-01: completing a task keeps it in place for ~650ms with a strike-through before it moves to Done, so the click is confirmed where it happened.
- 2026-12-30: the landing page's previews and the demo at `/app` follow the Mac app's redesign: a strip of the hour's sky with the sun on its horizon tops every window, a plain page lies under it, and the boxes round the list and Your Day are gone. The sun climbs as you finish tasks and stands whole on a clear day. Colours and positions are copies of the Mac app's `Horizon.swift` and `Theme.swift`: change them there first. In the code: `Sky` in `src/app/app/clairday/horizon.tsx`, `AppSky` and `PanelTop` in `src/app/site/`.
- 2027-01-02: `/wallpapers` gives away the brand's five skies, for the January 30 post. The pictures run edge to edge in the day's order, and each one's name and button stand on its own ground, so nothing covers the sky or the sun. They're served as they are, not resized: the picture you drag off the page is the wallpaper itself. A redrawn one needs a new file name, because browsers keep the old one.
- 2027-01-02: Apple's credit line stands once on the site, at the foot of the home page, because Apple asks for it. It lists every Apple name the site uses, so add any new one there, whichever page it's on.
