# Circuit design system v5: code kit

This is the single source for Circuit's v5 design (Luma × Threads, dark only, emerald-led). The canvas screens and this kit are generated from the same file, `generator/system.py`, so change a token there and regenerate both.

## What's inside
```
tokens/tokens.json        3-tier tokens (palette → semantic → component), W3C-style
tokens/tokens.css         CSS variables + base styles (focus, press, motion, type classes)
tailwind.preset.js        Tailwind preset mapping to those variables
components/icons.tsx      27 icons as React components (24 grid, 1.75 stroke)
components/Logo.tsx       CircuitMark, CircuitLockup, CircuitTile (official mark, unchanged)
icons/svg/*.svg           The same icons as plain SVG files
COMPONENTS.md             Spec for every component: anatomy, variants, states, accessibility
screens/*.dc.html         The 18 canvas screens + public map page + foundations sheet (visual reference)
generator/                system.py, build_suite.py, export_kit.py, check_contrast.py
```

## Regenerate
```bash
cd generator
python3 export_kit.py ..            # tokens, Tailwind preset, icons, logo
python3 build_suite.py ../screens   # canvas screens (writes ../screens/v5/)
python3 check_contrast.py           # every text/background pair vs WCAG AA
```

## Use in the Next.js app
1. Copy `tokens/tokens.css` into `app/` and import it from `app/layout.tsx`, after your global CSS.
2. Load Geist and Geist Mono with `next/font/google` and expose them as `--font-geist-sans` and `--font-geist-mono`.
3. Add the preset in `tailwind.config.js` with `presets: [require('./tailwind.preset.js')]`. Then use classes such as `bg-surface`, `text-text-secondary`, `rounded-lg`, `text-headline` and `duration-fast ease-circuit`.
4. Copy `components/icons.tsx` and `components/Logo.tsx` into `components/ui/`.
5. Build each component in COMPONENTS.md as a React component in `components/ui/`, using only tokens.
6. Rebuild screens one at a time, opening the matching `screens/v5/*.dc.html` as the visual reference. Those files are canvas specs and won't run in a browser.

## Rules
- **Dark mode only.** One action colour (`accent`). `highlight` is only for dates and likes, never for buttons.
- **No raw hex codes or pixel values** in components; use tokens only.
- **The Circuit logo is never redrawn or recoloured.** Always use `Logo.tsx`.
- **Sample content isn't real.** Names, quotes and counts in the screens are placeholders. Anything in `[BRACKETS]` must be filled with real data.
- **Startup logos:** claimed startups upload their own. Unclaimed listings use the Brandfetch Logo API, loaded live from their CDN and never cached, with the lettermark fallback.
- **Accessibility:** all text pairs pass WCAG AA (see `check_contrast.py`), tap targets are at least 44px, focus is always visible, and reduced motion is respected.

## Screen map
| Flow | Screens |
|---|---|
| Onboarding | Welcome → Invite → Role → Photo → Offers → Home |
| Intros | Home (invite carousel) → Intros → IntroDetail → AskSheet → Inbox / Chat |
| Discover | Discover → Map → Startup → IntroDetail |
| Public web | MapWeb (circuitapp.net/chennai, no login) |
| Community | Event (Circuit Night) |
| You | Profile → Settings, Notifications |

## Prompt for your local Claude Code
> Read `design-kit/README.md` and `design-kit/COMPONENTS.md`. On branch `feat/ui-v5`, add the tokens, Tailwind preset, icons and Logo exactly as provided. Then build the components in COMPONENTS.md in `components/ui/`, using tokens only. Then rebuild the screens in the Screen map order, behind the `ui_v2` flag, using `design-kit/screens/v5/*.dc.html` as visual references. Reskin only: no API or database changes. After each screen, run the build and commit. Don't push to main.
