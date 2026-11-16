"""Circuit design system v5: the single source of truth.

Tokens (3 tiers), icons, the official logo, startup marks and HTML component
builders. build_suite.py uses these to generate every canvas screen, and
export_kit.py uses them to generate the code kit, so design and code cannot
drift apart.
"""

# ---------------------------------------------------------------- tokens ----
# Tier 1: global palette (raw values). Change only for brand-level decisions.
PALETTE = {
    "ink-950": "#0B0D0C", "ink-900": "#121514", "ink-850": "#171A19", "ink-800": "#1F2321",
    "ink-700": "#2A2F2C", "ink-500": "#6E7671", "ink-400": "#8A918D", "ink-300": "#9AA19D",
    "ink-200": "#C9D0CC", "ink-50": "#F4F6F5",
    "emerald-900": "#06140E", "emerald-800": "#0E2A20", "emerald-700": "#11291F",
    "emerald-600": "#00563F", "emerald-400": "#2FBF8A", "emerald-200": "#9FE3C6",
    "coral-400": "#FF8A73",
    "tint-green-bg": "#1E2A25", "tint-green-fg": "#9FD9BF",
    "tint-warm-bg": "#2A2420", "tint-warm-fg": "#E5C3B4",
    "tint-cool-bg": "#23232E", "tint-cool-fg": "#C3BCF0",
}
P = PALETTE

# Tier 2: semantic tokens (purpose). Components only ever use these.
COLOR = {
    "bg": P["ink-950"],                 # page
    "surface": P["ink-850"],            # cards, grouped lists, sheets
    "surface-raised": P["ink-800"],     # inputs, pressed rows
    "border": P["ink-700"],             # hairlines, card borders
    "text": P["ink-50"],                # primary text
    "text-secondary": P["ink-300"],     # supporting text
    "text-tertiary": P["ink-400"],      # labels in tab bar
    "icon-muted": P["ink-500"],         # inactive icons (non-text, 3:1)
    "accent": P["emerald-400"],         # the ONE action colour
    "on-accent": P["emerald-900"],      # text on accent
    "accent-soft": P["emerald-700"],    # selected/sent backgrounds
    "accent-soft-text": P["emerald-200"],
    "brand": P["emerald-600"],          # brand blocks, logo context
    "highlight": P["coral-400"],        # dates and likes only, never actions
}
C = COLOR

SPACE = {"0": 0, "1": 4, "2": 8, "3": 12, "4": 16, "5": 20, "6": 24, "8": 32, "10": 40, "12": 48}
RADIUS = {"sm": 8, "md": 12, "lg": 20, "xl": 28, "full": 999}  # lg card with 8 inset -> md inside (concentric)
TYPE = {  # name: (size, line-height, weight, tracking em)
    "display": (28, 34, 600, -0.025), "title1": (24, 30, 600, -0.02), "title2": (20, 26, 600, -0.015),
    "headline": (17, 22, 600, 0), "body": (15, 22, 400, 0), "callout": (15, 20, 500, 0),
    "subhead": (13, 18, 400, 0), "caption": (12, 16, 500, 0),
}
MOTION = {"fast": "175ms", "medium": "410ms", "ease": "cubic-bezier(.25,1,.5,1)"}

# Tier 3: component tokens (reference semantics).
COMPONENT = {
    "button-height": 52, "button-height-sm": 36, "button-radius": RADIUS["md"],
    "button-primary-bg": C["accent"], "button-primary-fg": C["on-accent"],
    "button-secondary-bg": "rgba(255,255,255,0.08)", "button-secondary-fg": C["text"],
    "card-radius": RADIUS["lg"], "card-inset": SPACE["2"], "card-bg": C["surface"],
    "tabbar-height": 83, "tabbar-safe-area": 34,
    "avatar-sm": 28, "avatar-md": 36, "avatar-lg": 44, "avatar-xl": 64,
    "screen-inset": SPACE["4"], "hit-target": 44,
}

# ---------------------------------------------------------------- icons -----
# 24px grid, 20px live area, 1.75 stroke, round caps/joins, 2px box corners.
ICONS = {
    "home": '<path d="M4 18a8 8 0 0 1 16 0"/><path d="M3 21h18"/><circle cx="12" cy="10" r="2" fill="currentColor" stroke="none"/>',
    "intro": '<path d="M5 17C5 8 19 8 19 17"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/><circle cx="12" cy="10.25" r="1.5" fill="currentColor" stroke="none"/>',
    "discover": '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z"/>',
    "inbox": '<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
    "profile": '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.5 3.8-5.5 7-5.5s5.8 2 7 5.5"/>',
    "bell": '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    "search": '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    "vouch": '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    "pin": '<path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z"/><circle cx="12" cy="10" r="2"/>',
    "jobs": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    "send": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "back": '<path d="M15 5l-7 7 7 7"/>',
    "chevron": '<path d="M9 6l6 6-6 6"/>',
    "check": '<path d="M5 12.5l4.5 4.5L19 7"/>',
    "undo": '<path d="M8 6L3 11l5 5"/><path d="M3 11h11a6 6 0 0 1 6 6v2"/>',
    "plus": '<path d="M12 6v12M6 12h12"/>',
    "close": '<path d="M6 6l12 12M18 6L6 18"/>',
    "heart": '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    "reply": '<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
    "share": '<path d="M12 4v11M7 9l5-5 5 5"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    "upload": '<path d="M12 16V5M7 10l5-5 5 5"/><path d="M5 19h14"/>',
    "camera": '<path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.5"/>',
    "calendar": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    "settings": '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    "more": '<circle cx="5" cy="12" r="1.25" fill="currentColor"/><circle cx="12" cy="12" r="1.25" fill="currentColor"/><circle cx="19" cy="12" r="1.25" fill="currentColor"/>',
    "lock": '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
}


def icon(name, size=24, color="currentColor", stroke=1.75, label=None):
    a11y = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    body = _close_tags(ICONS[name])
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" '
            f'stroke-width="{stroke}" stroke-linecap="round" stroke-linejoin="round" {a11y}>{body}</svg>')


def _close_tags(svg):
    """The canvas format wants every element closed explicitly: <path .../> -> <path ...></path>."""
    out = []
    i = 0
    while i < len(svg):
        j = svg.find("/>", i)
        if j == -1:
            out.append(svg[i:])
            break
        k = svg.rfind("<", i, j)
        tag = svg[k + 1:].split(" ", 1)[0]
        out.append(svg[i:j] + f"></{tag}>")
        i = j + 2
    return "".join(out)


# ---------------------------------------------------------------- logo ------
_logo_n = [0]


def logo_mark(height=24):
    """The official Circuit mark, unchanged: emerald arc, two end nodes, centre node."""
    _logo_n[0] += 1
    mid = f"cm{_logo_n[0]}"
    w = round(height * 88 / 62, 1)
    return (f'<svg width="{w}" height="{height}" viewBox="6 22 88 62" role="img" aria-label="Circuit">'
            f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
            '<rect x="0" y="0" width="100" height="100" fill="#fff"></rect>'
            '<circle cx="20" cy="68" r="11" fill="#000"></circle><circle cx="80" cy="68" r="11" fill="#000"></circle>'
            '<circle cx="50" cy="39.5" r="8" fill="#000"></circle></mask></defs>'
            f'<path d="M20 68 C20 30, 80 30, 80 68" fill="none" stroke="#2FBF8A" stroke-width="7" stroke-linecap="round" mask="url(#{mid})"></path>'
            '<circle cx="20" cy="68" r="7" fill="#2FBF8A"></circle><circle cx="80" cy="68" r="7" fill="#2FBF8A"></circle>'
            '<circle cx="50" cy="39.5" r="4" fill="#ECEDEF"></circle></svg>')


def logo_lockup(height=24, text_size=20):
    return (f'<span style="display: flex; align-items: center; gap: 8px">{logo_mark(height)}'
            f'<span style="font-size: {text_size}px; line-height: 1; font-weight: 600; letter-spacing: -0.03em; color: {C["text"]}">circuit</span></span>')


def logo_tile(size=44):
    """Circuit as an avatar/host: the mark on a brand-dark tile."""
    r = round(size * 0.27)
    return (f'<span style="flex: 0 0 {size}px; width: {size}px; height: {size}px; border-radius: {r}px; background: {P["emerald-800"]}; '
            f'display: flex; align-items: center; justify-content: center">{logo_mark(round(size * 0.42))}</span>')


# Fictional sample startups get simple geometric marks. In production these come
# from the startup's upload, or the Brandfetch Logo API for unclaimed listings.
STARTUP_MARKS = {
    "tatvagrid": ("#0F3D2E", '<rect x="5" y="5" width="6" height="6" rx="1.5" fill="#9BE7C4"/><rect x="13" y="5" width="6" height="6" rx="1.5" fill="#9BE7C4" opacity=".55"/><rect x="5" y="13" width="6" height="6" rx="1.5" fill="#9BE7C4" opacity=".55"/><rect x="13" y="13" width="6" height="6" rx="1.5" fill="#9BE7C4"/>'),
    "sutragrid": ("#1D2240", '<path d="M4 8c3-3 5 3 8 0s5 3 8 0M4 12c3-3 5 3 8 0s5 3 8 0M4 16c3-3 5 3 8 0s5 3 8 0" fill="none" stroke="#9AB4FF" stroke-width="1.8" stroke-linecap="round"/>'),
    "zetapulse": ("#2A1410", '<path d="M3 13h4l2-5 3 9 2-6 2 2h5" fill="none" stroke="#FF8A73" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    "kalvi": ("#2B2410", '<path d="M12 7c-2-1.5-5-2-8-1.5v11c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-11c-3-.5-6 0-8 1.5zM12 7v11" fill="none" stroke="#E5C3B4" stroke-width="1.8" stroke-linejoin="round"/>'),
    "navalam": ("#102A2A", '<circle cx="12" cy="12" r="3.5" fill="#7FE0D0"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" stroke="#7FE0D0" stroke-width="1.8" stroke-linecap="round"/>'),
    "pixelpaati": ("#2A1030", '<circle cx="7" cy="7" r="2" fill="#F0A6FF"/><circle cx="12" cy="7" r="2" fill="#F0A6FF" opacity=".5"/><circle cx="17" cy="7" r="2" fill="#F0A6FF"/><circle cx="7" cy="12" r="2" fill="#F0A6FF" opacity=".5"/><circle cx="12" cy="12" r="2" fill="#F0A6FF"/><circle cx="17" cy="12" r="2" fill="#F0A6FF" opacity=".5"/><circle cx="7" cy="17" r="2" fill="#F0A6FF"/><circle cx="12" cy="17" r="2" fill="#F0A6FF" opacity=".5"/><circle cx="17" cy="17" r="2" fill="#F0A6FF"/>'),
}


def startup_logo(key, size=44):
    bg, mark = STARTUP_MARKS[key]
    r = round(size * 0.27)
    inner = round(size * 0.6)
    return (f'<span aria-hidden="true" style="flex: 0 0 {size}px; width: {size}px; height: {size}px; border-radius: {r}px; background: {bg}; '
            f'box-shadow: inset 0 0 0 1px rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: center">'
            f'<svg width="{inner}" height="{inner}" viewBox="0 0 24 24">{_close_tags(mark)}</svg></span>')


# ---------------------------------------------------------------- assets ----
COVERS = {
    "sakthi": "/_blob/3abde93ec8bedce0194966a2c5e1561d", "kavya": "/_blob/704739b276c9863d856a6ac36c171eda",
    "farhan": "/_blob/74e6d700babc2e3d76130d350d93affa", "night": "/_blob/c924640e8b58512cd5c2e89fe2fccbbc",
    "log": "/_blob/c5c681012d475cc8675e90505e4179c7", "aurora": "/_blob/56acad8c91a9687a830919004e54caf3",
}

TONES = {"green": ("tint-green-bg", "tint-green-fg"), "warm": ("tint-warm-bg", "tint-warm-fg"), "cool": ("tint-cool-bg", "tint-cool-fg")}


# ---------------------------------------------------------------- atoms -----
def t(name, color=None, extra=""):
    s, lh, w, tr = TYPE[name]
    c = f"color: {color}; " if color else ""
    trk = f"letter-spacing: {tr}em; " if tr else ""
    return f"font-size: {s}px; line-height: {lh}px; font-weight: {w}; {trk}{c}{extra}"


def avatar(ini, tone="green", size=36, ring=None):
    bg, fg = (P[x] for x in TONES[tone])
    fs = max(10, round(size * 0.36))
    ring_css = f"box-shadow: 0 0 0 2px {ring}; " if ring else ""
    return (f'<span aria-hidden="true" style="flex: 0 0 {size}px; width: {size}px; height: {size}px; border-radius: 999px; background: {bg}; color: {fg}; '
            f'{ring_css}display: flex; align-items: center; justify-content: center; font-size: {fs}px; font-weight: 600">{ini}</span>')


def avatar_stack(items, size=22, border=None):
    border = border or C["surface"]
    out = []
    for i, (ini, tone) in enumerate(items):
        bg, fg = (P[x] for x in TONES[tone])
        ml = "" if i == 0 else f"margin-left: -{round(size * 0.35)}px; "
        out.append(f'<span aria-hidden="true" style="{ml}width: {size}px; height: {size}px; border-radius: 999px; background: {bg}; color: {fg}; '
                   f'border: 2px solid {border}; display: flex; align-items: center; justify-content: center; font-size: {max(9, round(size * 0.4))}px; font-weight: 600">{ini}</span>')
    return f'<span style="display: flex">{"".join(out)}</span>'


def button(label, kind="primary", href=None, full=False, icon_name=None, small=False, extra=""):
    h = COMPONENT["button-height-sm"] if small else COMPONENT["button-height"]
    if kind == "primary":
        bg, fg = C["accent"], C["on-accent"]
    elif kind == "secondary":
        bg, fg = COMPONENT["button-secondary-bg"], C["text"]
    else:
        bg, fg = "transparent", C["text-secondary"]
    fs = 15 if small or kind != "primary" else 17
    w = "width: 100%; " if full else ""
    ic = icon(icon_name, 20, "currentColor", 2) if icon_name else ""
    style = (f'{w}height: {h}px; padding: 0 {16 if not small else 14}px; box-sizing: border-box; border: 0; border-radius: {RADIUS["md"]}px; '
             f'background: {bg}; color: {fg}; display: flex; align-items: center; justify-content: center; gap: 8px; '
             f'font-size: {fs}px; font-weight: 600; cursor: pointer; {extra}')
    if href:
        return f'<a class="tap" href="{href}" style="{style}">{ic}{label}</a>'
    return f'<button class="tap" style="{style}">{ic}{label}</button>'


def icon_button(name, label, href="#", size=44, filled=True, dot=False):
    bg = "rgba(255,255,255,0.08)" if filled else "transparent"
    d = (f'<span style="position: absolute; top: 9px; right: 9px; width: 8px; height: 8px; border-radius: 999px; '
         f'background: {C["accent"]}; border: 2px solid {C["bg"]}"></span>') if dot else ""
    return (f'<a class="tap" href="{href}" aria-label="{label}" style="position: relative; flex: 0 0 {size}px; width: {size}px; height: {size}px; '
            f'border-radius: 999px; background: {bg}; color: {C["text"]}; display: flex; align-items: center; justify-content: center">'
            f'{icon(name, 22)}{d}</a>')


def chip(label, selected=False, icon_name=None):
    if selected:
        bg, fg, bd = C["accent-soft"], C["accent-soft-text"], C["accent"]
        ic = icon("check", 14, "currentColor", 2.4)
    else:
        bg, fg, bd = "transparent", C["text"], C["border"]
        ic = icon(icon_name, 14, "currentColor", 2) if icon_name else ""
    return (f'<button class="tap" aria-pressed="{"true" if selected else "false"}" style="height: 36px; padding: 0 12px; border: 1px solid {bd}; '
            f'border-radius: 999px; background: {bg}; color: {fg}; display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; cursor: pointer">{ic}{label}</button>')


def tag(label, kind="neutral"):
    styles = {"neutral": ("rgba(255,255,255,0.08)", C["text-secondary"]), "accent": (C["accent-soft"], C["accent-soft-text"]),
              "highlight": ("rgba(255,138,115,0.14)", C["highlight"])}
    bg, fg = styles[kind]
    return (f'<span style="flex: 0 0 auto; height: 24px; padding: 0 8px; border-radius: 6px; background: {bg}; color: {fg}; '
            f'display: inline-flex; align-items: center; font-size: 12px; font-weight: 500">{label}</span>')


def section_title(text, action=None, href="#", size="title2", mt=24):
    a = f'<a href="{href}" style="{t("callout", C["text-secondary"])}">{action}</a>' if action else ""
    return (f'<div style="margin: {mt}px 16px 0 16px; display: flex; justify-content: space-between; align-items: baseline">'
            f'<h2 style="margin: 0; {t(size)}">{text}</h2>{a}</div>')


def large_title(text, sub=None, right=""):
    s = f'<p style="margin: 2px 0 0 0; {t("subhead", C["text-secondary"])}">{sub}</p>' if sub else ""
    return (f'<div style="padding: 8px 16px 0 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px">'
            f'<div><h1 style="margin: 0; font-size: 34px; line-height: 41px; font-weight: 600; letter-spacing: -0.02em">{text}</h1>{s}</div>'
            f'<div style="display: flex; gap: 8px; padding-bottom: 2px">{right}</div></div>')


def nav_header(left="", title="", right=""):
    tt = f'<span style="{t("headline")} text-align: center">{title}</span>' if title else "<span></span>"
    return (f'<header style="position: relative; height: 56px; padding: 6px 12px 0 12px; display: grid; '
            f'grid-template-columns: 88px minmax(0, 1fr) 88px; align-items: center">'
            f'<div style="display: flex">{left}</div>{tt}<div style="display: flex; justify-content: flex-end; gap: 8px">{right}</div></header>')


def back_button(href):
    return icon_button("back", "Back", href, filled=True)


def tab_bar(active):
    tabs = [("home", "Home", "Home.dc.html", 0), ("intro", "Intros", "Intros.dc.html", 3),
            ("discover", "Discover", "Discover.dc.html", 0), ("inbox", "Inbox", "Inbox.dc.html", 2)]
    items = []
    for ic, label, href, badge in tabs:
        on = label.lower() == active
        col = C["text"] if on else C["text-tertiary"]
        icol = C["accent"] if on else C["icon-muted"]
        cur = ' aria-current="page"' if on else ""
        b = (f'<span style="position: absolute; top: 4px; left: calc(50% + 6px); min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; '
             f'border-radius: 999px; background: {C["accent"]}; color: {C["on-accent"]}; border: 2px solid {C["bg"]}; '
             f'display: flex; align-items: center; justify-content: center; font-size: 11px; line-height: 1; font-weight: 700">{badge}</span>') if badge else ""
        sr = f", {badge} new" if badge else ""
        items.append(f'<a class="tap" href="{href}" aria-label="{label}{sr}"{cur} style="position: relative; height: 49px; display: flex; flex-direction: column; '
                     f'align-items: center; justify-content: center; gap: 3px; color: {col}">{icon(ic, 24, icol, 2 if on else 1.75)}'
                     f'<span style="font-size: 11px; line-height: 13px; font-weight: {600 if on else 500}">{label}</span>{b}</a>')
    return (f'<nav aria-label="Tabs" style="position: absolute; left: 0; right: 0; bottom: 0; height: {COMPONENT["tabbar-height"]}px; box-sizing: border-box; '
            f'padding: 0 8px {COMPONENT["tabbar-safe-area"]}px 8px; background: rgba(11,13,12,0.94); border-top: 1px solid {C["border"]}; '
            f'display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: center">{"".join(items)}</nav>')


def cover_glow(key, top=-100, opacity=0.4):
    return (f'<img src="{COVERS[key]}" alt="" aria-hidden="true" style="position: absolute; left: -60px; top: {top}px; width: 510px; height: 520px; '
            f'object-fit: cover; filter: blur(80px) saturate(1.2); opacity: {opacity}">'
            f'<div aria-hidden="true" style="position: absolute; left: 0; right: 0; top: {top + 300}px; height: 240px; '
            f'background: linear-gradient(rgba(11,13,12,0), {C["bg"]})"></div>')


def progress(step, total=5):
    segs = "".join(f'<span style="height: 4px; border-radius: 2px; background: {C["accent"] if i < step else C["border"]}"></span>' for i in range(total))
    return (f'<div role="progressbar" aria-label="Step {step} of {total}" aria-valuemin="1" aria-valuemax="{total}" aria-valuenow="{step}" '
            f'style="display: grid; grid-template-columns: repeat({total}, minmax(0, 1fr)); gap: 4px">{segs}</div>')


def bottom_bar(inner, sticky_bg=True):
    bg = "rgba(11,13,12,0.94)" if sticky_bg else "transparent"
    bd = f"border-top: 1px solid {C['border']}; " if sticky_bg else ""
    return f'<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 34px 16px; background: {bg}; {bd}">{inner}</div>'


def invite_card(cover, when, title, meta, by, vini, vtone, href="IntroDetail.dc.html", width=264):
    bg, fg = (P[x] for x in TONES[vtone])
    return (f'<a class="tap" href="{href}" style="flex: 0 0 {width}px; scroll-snap-align: start; border-radius: {RADIUS["lg"]}px; background: {C["surface"]}; '
            f'border: 1px solid {C["border"]}; padding: 8px; box-sizing: border-box">'
            f'<span style="display: block; position: relative; height: 148px; border-radius: {RADIUS["md"]}px; overflow: hidden">'
            f'<img src="{COVERS[cover]}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block">'
            f'<span style="position: absolute; left: 8px; top: 8px; height: 24px; padding: 0 8px; border-radius: 999px; background: rgba(11,13,12,0.62); '
            f'display: flex; align-items: center; font-size: 12px; font-weight: 500; color: {C["text"]}">{when}</span></span>'
            f'<span style="display: block; padding: 10px 6px 4px 6px">'
            f'<span style="display: block; {t("headline")}">{title}</span>'
            f'<span style="display: block; margin-top: 2px; {t("subhead", C["text-secondary"])}">{meta}</span>'
            f'<span style="display: flex; align-items: center; gap: 6px; margin-top: 10px; {t("subhead", C["text"])}">'
            f'<span aria-hidden="true" style="width: 20px; height: 20px; border-radius: 999px; background: {bg}; color: {fg}; display: flex; align-items: center; '
            f'justify-content: center; font-size: 10px; font-weight: 600">{vini}</span>{by} vouches{icon("vouch", 14, C["accent"], 2.2)}</span></span></a>')


def post(ini, tone, name, meta, text, likes, replies, vouched=True, bot=False, attachment="", intro=True, liked=False):
    v = icon("vouch", 14, C["accent"], 2.2, "Vouched") if vouched else ""
    b = tag("Bot") if bot else ""
    av = logo_tile(36) if bot else avatar(ini, tone, 36)
    hc = C["highlight"] if liked else C["text-secondary"]
    hf = C["highlight"] if liked else "none"
    heart = (f'<svg width="20" height="20" viewBox="0 0 24 24" fill="{hf}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" '
             f'stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"></path></svg>')
    act = (f'<div style="display: flex; gap: 4px; margin: 2px 0 0 -12px">'
           f'<button class="tap" aria-pressed="{"true" if liked else "false"}" aria-label="Like, {likes}" style="height: 40px; padding: 0 12px; border: 0; background: transparent; color: {hc}; display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer">{heart}{likes}</button>'
           f'<button class="tap" aria-label="Reply, {replies}" style="height: 40px; padding: 0 12px; border: 0; background: transparent; color: {C["text-secondary"]}; display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer">{icon("reply", 20)}{replies}</button>')
    if intro:
        act += f'<a class="tap" href="IntroDetail.dc.html" style="height: 40px; padding: 0 12px; color: {C["text-secondary"]}; display: flex; align-items: center; gap: 6px; font-size: 13px">{icon("intro", 20)}Intro</a>'
    act += "</div>"
    return (f'<article style="display: flex; gap: 12px; padding: 12px 16px; border-bottom: 1px solid {C["border"]}">{av}'
            f'<div style="flex: 1 1 auto; min-width: 0"><div style="display: flex; align-items: center; gap: 4px; {t("body")} line-height: 20px">'
            f'<span style="font-weight: 600">{name}</span>{v}{b}<span style="color: {C["text-secondary"]}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">· {meta}</span></div>'
            f'<p style="margin: 4px 0 0 0; {t("body")}">{text}</p>{attachment}{act}</div></article>')


def grouped(rows_html, mt=8):
    return (f'<section style="margin: {mt}px 16px 0 16px; border-radius: {RADIUS["md"]}px; background: {C["surface"]}; overflow: hidden">{rows_html}</section>')


def row(title, sub=None, left="", right="", href=None, first=False, tall=False):
    bd = "" if first else f"border-top: 1px solid {C['border']}; "
    s = f'<span style="display: block; {t("subhead", C["text-secondary"])}">{sub}</span>' if sub else ""
    inner = (f'{left}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; {t("callout")} font-weight: {600 if sub else 400}">{title}</span>{s}</span>{right}')
    style = f'{bd}min-height: {64 if tall or sub else 52}px; padding: 8px 16px; box-sizing: border-box; display: flex; gap: 12px; align-items: center; color: {C["text"]}'
    if href:
        return f'<a class="tap" href="{href}" style="{style}">{inner}</a>'
    return f'<div style="{style}">{inner}</div>'


def switch(on=True, label=""):
    track = C["accent"] if on else "rgba(255,255,255,0.16)"
    j = "flex-end" if on else "flex-start"
    return (f'<button role="switch" aria-checked="{"true" if on else "false"}" aria-label="{label}" style="flex: 0 0 51px; height: 31px; padding: 2px; border: 0; '
            f'border-radius: 999px; background: {track}; display: flex; justify-content: {j}; cursor: pointer">'
            f'<span style="width: 27px; height: 27px; border-radius: 999px; background: #FFFFFF; box-shadow: 0 2px 4px rgba(0,0,0,0.3)"></span></button>')


def field(label, value="", placeholder="", fid="f", mono=False, multiline=False, rows=3):
    ff = "font-family: 'Geist Mono', monospace; letter-spacing: 0.12em; font-size: 22px; " if mono else "font-size: 15px; "
    base = (f'width: 100%; box-sizing: border-box; border: 1px solid {C["border"]}; border-radius: {RADIUS["md"]}px; background: {C["surface"]}; '
            f'color: {C["text"]}; outline: none; {ff}')
    if multiline:
        ctl = f'<textarea id="{fid}" rows="{rows}" style="{base}display: block; padding: 12px; line-height: 22px; resize: none">{value}</textarea>'
    else:
        ctl = f'<input id="{fid}" value="{value}" placeholder="{placeholder}" autocomplete="off" style="{base}height: 52px; padding: 0 16px">'
    return f'<label for="{fid}" style="display: block; margin-bottom: 6px; {t("subhead", C["text-secondary"])} font-weight: 500">{label}</label>{ctl}'


# ---------------------------------------------------------------- map -------
# A stylised Chennai drawn in one 1000 x 1400 coordinate space. Pins live inside
# the SVG so they stay aligned at any size. Production: MapLibre GL + vector
# tiles styled with these same colours, pins at neighbourhood level only.
MAP = {"land": "#0F1311", "water": "#0B1C22", "river": "#123039", "park": "#12201A",
       "road": "#2A2F2C", "road-minor": "#1A1E1C", "label": P["ink-400"]}

MAP_PINS = {  # key: (x, y, kind, label, sub)
    "tatvagrid": (530, 655, "logo", "Tatvagrid", "Agritech · Guindy · hiring"),
    "kalvi": (738, 712, "logo", "Kalvi Labs", "Edtech · Adyar"),
    "sutragrid": (618, 812, "logo", "Sutragrid", "Logistics · Velachery · hiring"),
    "pixelpaati": (580, 515, "logo", "Pixelpaati", "D2C · T. Nagar · hiring"),
    "zetapulse": (772, 860, "listed", "Zetapulse", "Deeptech · Perungudi · listed from public info"),
    "navalam": (562, 600, "listed", "Navalam", "Climate · Saidapet · listed from public info"),
}
MAP_CLUSTERS = [(640, 420, 12, "Nungambakkam"), (778, 560, 7, "Mylapore"), (660, 930, 5, "Velachery south")]


def chennai_map(view_box="400 280 470 1018", par="xMidYMid meet", selected="tatvagrid", you=(500, 700)):
    m = MAP
    roads_major = ["M760 380 L640 470 L560 560 L515 650 L420 800 L300 1000 L200 1200",
                   "M720 690 L760 900 L790 1400", "M850 760 L880 1100 L900 1400",
                   "M250 250 L380 420 L470 600 L515 650 L600 860 L640 1100",
                   "M560 620 L600 780 L700 820 L770 835", "M835 300 L850 640"]
    roads_minor = ["M420 300 L780 330", "M400 520 L800 560", "M450 600 L640 610", "M600 380 L620 520 L700 620",
                   "M660 600 L720 690", "M480 900 L760 950", "M560 980 L720 1060", "M700 450 L740 600", "M430 700 L470 900"]
    labels = [(640, 386, "NUNGAMBAKKAM"), (560, 478, "T. NAGAR"), (742, 520, "MYLAPORE"), (452, 590, "SAIDAPET"),
              (470, 745, "GUINDY"), (700, 760, "ADYAR"), (560, 870, "VELACHERY"), (705, 905, "PERUNGUDI")]
    out = [f'<svg width="100%" height="100%" viewBox="{view_box}" preserveAspectRatio="{par}" role="group" aria-label="Map of Chennai startups" style="display: block">',
           f'<rect x="0" y="0" width="1400" height="1400" fill="{m["land"]}"></rect>',
           f'<path d="M830 0 C840 300 850 500 860 700 S880 1100 900 1400 L1400 1400 L1400 0 Z" fill="{m["water"]}"></path>',
           f'<path d="M470 690 C520 660 600 680 612 730 C602 792 520 792 480 762 Z" fill="{m["park"]}"></path>']
    out += [f'<path d="{d}" fill="none" stroke="{m["road-minor"]}" stroke-width="3" stroke-linecap="round"></path>' for d in roads_minor]
    out += [f'<path d="M100 430 C300 380 450 470 600 440 S780 430 845 455" fill="none" stroke="{m["river"]}" stroke-width="9" stroke-linecap="round"></path>',
            f'<path d="M150 760 C330 700 460 760 600 700 S760 640 858 662" fill="none" stroke="{m["river"]}" stroke-width="12" stroke-linecap="round"></path>',
            f'<path d="M800 380 L812 700 L830 1000 L850 1400" fill="none" stroke="{m["river"]}" stroke-width="4"></path>']
    out += [f'<path d="{d}" fill="none" stroke="{m["road"]}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"></path>' for d in roads_major]
    out += [f'<text x="{x}" y="{y}" font-family="Geist Mono, monospace" font-size="15" font-weight="500" letter-spacing="1.5" fill="{m["label"]}">{tx}</text>' for x, y, tx in labels]
    out.append(f'<text x="960" y="760" font-family="Geist Mono, monospace" font-size="15" letter-spacing="3" fill="#3C5A63" transform="rotate(-90 960 760)">BAY OF BENGAL</text>')
    for cx, cy, n, area in MAP_CLUSTERS:
        out.append(f'<a href="#cluster" aria-label="{n} startups in {area}"><rect x="{cx - 27}" y="{cy - 27}" width="54" height="54" fill="transparent"></rect>'
                   f'<circle cx="{cx}" cy="{cy}" r="23" fill="{C["accent-soft"]}" stroke="{C["accent"]}" stroke-width="2"></circle>'
                   f'<text x="{cx}" y="{cy + 6}" text-anchor="middle" font-family="Geist, sans-serif" font-size="17" font-weight="700" fill="{C["accent-soft-text"]}">{n}</text></a>')
    if you:
        x, y = you
        out.append(f'<g role="img" aria-label="You are here"><circle cx="{x}" cy="{y}" r="24" fill="{C["accent"]}" opacity="0.16"></circle>'
                   f'<circle cx="{x}" cy="{y}" r="10" fill="{C["text"]}" stroke="{C["bg"]}" stroke-width="4"></circle></g>')
    for key, (x, y, kind, label, sub) in MAP_PINS.items():
        sel = key == selected
        if kind == "logo":
            bg, mark = STARTUP_MARKS[key]
            s = 50 if sel else 40
            ring = C["accent"] if sel else "#F4F6F5"
            sw = 3 if sel else 2
            tail = f'<path d="M{x - 7} {y + s / 2 - 1} L{x} {y + s / 2 + 9} L{x + 7} {y + s / 2 - 1} Z" fill="{ring}"></path>' if sel else ""
            out.append(f'<a href="#{key}" aria-label="{label}, {sub}"><rect x="{x - 28}" y="{y - 28}" width="56" height="56" fill="transparent"></rect>{tail}'
                       f'<rect x="{x - s / 2}" y="{y - s / 2}" width="{s}" height="{s}" rx="{round(s * 0.27)}" fill="{bg}" stroke="{ring}" stroke-width="{sw}"></rect>'
                       f'<svg x="{x - s * 0.3}" y="{y - s * 0.3}" width="{s * 0.6}" height="{s * 0.6}" viewBox="0 0 24 24">{_close_tags(mark)}</svg></a>')
        else:
            out.append(f'<a href="#{key}" aria-label="{label}, {sub}"><rect x="{x - 27}" y="{y - 27}" width="54" height="54" fill="transparent"></rect>'
                       f'<circle cx="{x}" cy="{y}" r="15" fill="{C["surface-raised"]}" stroke="{C["icon-muted"]}" stroke-width="1.5"></circle>'
                       f'<text x="{x}" y="{y + 5}" text-anchor="middle" font-family="Geist, sans-serif" font-size="14" font-weight="600" fill="{C["text-secondary"]}">{label[0]}</text></a>')
    out.append("</svg>")
    return "".join(out)


# ---------------------------------------------------------------- page ------
BASE_CSS = f"""body{{margin:0;background:{C['bg']}}}
a{{color:{C['text']};text-decoration:none}}
button,input,textarea{{font-family:inherit}}
input::placeholder,textarea::placeholder{{color:{C['text-tertiary']}}}
:focus-visible{{outline:2px solid {C['accent']};outline-offset:2px}}
@keyframes in{{from{{opacity:0;transform:translateY(8px)}}to{{opacity:1;transform:none}}}}
@keyframes sheet{{from{{transform:translateY(100%)}}to{{transform:none}}}}
@keyframes dim{{from{{opacity:0}}to{{opacity:1}}}}
.in{{animation:in {MOTION['medium']} {MOTION['ease']} both}}
.d1{{animation-delay:40ms}}.d2{{animation-delay:80ms}}.d3{{animation-delay:120ms}}.d4{{animation-delay:160ms}}
.sheet{{animation:sheet {MOTION['medium']} {MOTION['ease']} both}}.dim{{animation:dim 300ms ease both}}
.tap{{transition:transform {MOTION['fast']} {MOTION['ease']},opacity {MOTION['fast']} ease}}
.tap:active{{transform:scale(.97);opacity:.85}}
.scroller{{scrollbar-width:none}}.scroller::-webkit-scrollbar{{display:none}}
@media (prefers-reduced-motion: reduce){{*{{animation:none !important;transition:none !important}}}}"""


def page(title, body, w=390, h=844, root_extra="", fluid=False):
    _logo_n[0] = 0
    size = f"width: 100%; min-height: {h}px; " if fluid else f"width: {w}px; height: {h}px; "
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Circuit · {title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&amp;family=Geist+Mono:wght@400;500&amp;display=swap" rel="stylesheet">
<style>
{BASE_CSS}
</style>
</helmet>
<div style="{size}position: relative; overflow: hidden; background: {C['bg']}; color: {C['text']}; font-family: Geist, system-ui, sans-serif; -webkit-font-smoothing: antialiased; {root_extra}">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}
</script>
</body>
</html>
"""
