# DELETED SCENES, React build

Joshua Wilson 2026 archive for the DEV New Year Challenge, Build Your 2026 Archive prompt, Best Use of Google AI. Live at https://deleted-scenes-2026.vercel.app. Code at https://github.com/joshwilsonwill-boop/deleted-scenes-2026. DEV posts are drafted, not published yet.

Stack: Vite, React 19, TypeScript, Tailwind CSS 4, Vercel serverless `api/recut.js` for the Gemini rival editor. Vite over Next.js because this is a single page archive with one API route, no SSR need, and January time is tight with Dubai Jan 4 and DSN Jan 15. The vanilla build in `../deleted-scenes/` stays as fallback.

Preview:

```bash
npm install
npm run dev
npm run build
npm run preview
node shot.mjs
```

Gemini key goes in the Vercel environment only, `GEMINI_API_KEY`, optional `GEMINI_MODEL`. Model `gemini-3.8-flash` was verified stable with a free tier on Dec 31 2026 in the vanilla build. Judges never enter a key. With no key the route returns a labelled 503 fallback and no AI answer is faked.

## The actual nine libraries

Installed from npm where a real package exists. Copy-paste registries are vendored as actual component source with attribution in each file header, which is their intended install route. No pattern-only claims.

| Library | Route | License | Where it is used |
| --- | --- | --- | --- |
| affectUI, github.com/flohoeller/affectui | Vendored source, `src/components/affectui/` button, card, badge. No npm package for this project, the `affectui` npm name is an unrelated library | MIT | Play, share and poster buttons, status badge, three cuts card. Dark theme via `--aui-*` variables |
| NumberFlow, github.com/barvian/number-flow | npm `@number-flow/react` 0.6.2 | MIT | Rolling counters, clips in your cut, wins kept, misses hidden |
| Magic UI, github.com/magicuidesign/magicui | Vendored source, `src/components/magicui/` shiny-button, border-beam. No npm package, registry by design | MIT | Shiny Restore and Recut buttons, border beam on the monitor |
| Liquid Glass React, github.com/rdev/liquid-glass-react | npm `liquid-glass-react` 1.1.1 | MIT | Liquid glass inspector pill over a lime to red backing. The component centers itself with a translate, so in-flow use needs the CSS override in `index.css`, and the label sits above the glass so displacement cannot eat the text |
| dnd kit, github.com/clauderic/dnd-kit | npm `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2 | MIT | Sortable drag reorder in the Cut my year list, pointer and keyboard sensors, order saved in share hash and used by poster export |
| Bezier Easing, github.com/gre/bezier-easing | npm `bezier-easing` 3.2.0 | MIT | `slamEase` cubic-bezier(0.22, 1.4, 0.36, 1) and `springEase` cubic-bezier(0.34, 1.56, 0.64, 1) as easing functions in Motion transitions |
| Motion, github.com/motiondivision/motion | npm `motion` 15.0.4 | MIT | Red clip spring entrances with AnimatePresence, layout, playhead, monitor title |
| React Bits, github.com/DavidHDev/react-bits | Vendored source, `src/components/reactbits/` SplitText and Aurora, plus npm `gsap` and `@gsap/react` that SplitText requires. The `react-bits` npm name is an unrelated library | MIT plus Commons Clause | Letter by letter DELETED SCENES title, WebGL aurora background, off under reduced motion |
| Animate UI, github.com/imskyleen/animate-ui | npm `@animate-ui/react` 2.5.2 with `radix-ui` | MIT plus Commons Clause | Animated Switch toggles for every clip, red for deleted scenes, lime for highlights |

Supporting packages: `clsx` and `tailwind-merge` for the Magic UI `cn` helper, `playwright-core` dev only for screenshots.

## Functionality preserved from the vanilla build

16 clips from `data/clips.json`, 11 highlight and 8 deleted, including the Meta Global AI Developer Hackathon clip, accepted Oct 20 2026 Indie track with $150 Meta Model API credits, credits blocked and submission outcome unrecorded, chess at Chess.com rapid 1634 on Dec 4 2026 with training lapsed despite 2,069 games, and 192 verified credentials with the four Grok University credential links as an inspectable sample and no AI Foundations badge. Restore deleted scenes, red clips, playhead scrub and play, four tracks, Proof Gap inspector with Claim, Receipt, Outcome and Gap, visitor toggles with wins and misses counter, three cuts compared, share URL hash with kept set and dragged order, canvas poster export, Gemini panel labelled with example format only until a real run is saved, voice panel pending recording, pending-consent flags on clips. No em dashes. Reduced motion, keyboard focus, and contrast kept.

## Build size and risk

Production build: main JS about 719 kB, gzip about 264 kB, CSS about 37 kB, gzip about 7 kB, plus Motion chunks. That is the cost of nine actual libraries, GSAP, and a WebGL background. Code splitting Aurora and Liquid Glass is the first cut if load time matters more than the effect. Aurora WebGL can stall headless GPUs and will cost battery on low end phones, it is off under reduced motion. Liquid Glass displacement is partial in Safari and Firefox per its own README. dnd kit drag works with pointer and keyboard, touch drag on the grip is usable but toggles remain the reliable mobile path. Animate UI peer dependencies are heavy at install time even though the Switch import tree-shakes. Dubai Jan 4 and DSN Jan 15 still gate the calendar, aim publish Jan 11, deadline Jan 18 08:59 WAT.

Skipped or not checked: live Gemini call with a real key, voice recording and transcript, Jan to Aug build records, Lichess rating (fetch rate limited Dec 31 2026, not quoted), Meta hackathon submission outcome (unrecorded, not claimed), consent clips, deploy, DEV publish. Repo push approved by Joshua Dec 31 2026. The rest need his exact approval.
