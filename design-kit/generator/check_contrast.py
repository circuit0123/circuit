"""WCAG contrast for every text/background pair the system uses."""
from system import C

def lum(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)

PAIRS = [  # (foreground, background, minimum, use)
    ('text', 'bg', 4.5, 'body text'), ('text', 'surface', 4.5, 'text on cards'), ('text', 'surface-raised', 4.5, 'text on inputs'),
    ('text-secondary', 'bg', 4.5, 'secondary text'), ('text-secondary', 'surface', 4.5, 'secondary on cards'),
    ('text-secondary', 'surface-raised', 4.5, 'secondary on inputs'),
    ('text-tertiary', 'bg', 4.5, 'tab labels'), ('icon-muted', 'bg', 3.0, 'inactive icons'),
    ('on-accent', 'accent', 4.5, 'primary button'), ('accent', 'bg', 3.0, 'accent icons/large text'), ('accent', 'surface', 4.5, 'accent text on cards'),
    ('accent-soft-text', 'accent-soft', 4.5, 'selected chip'), ('highlight', 'bg', 4.5, 'date labels'), ('highlight', 'surface', 4.5, 'delete link'),
]
fails = 0
for fg, bg, mn, use in PAIRS:
    r = ratio(C[fg], C[bg]); ok = r >= mn; fails += not ok
    print(f"{'PASS' if ok else 'FAIL'}  {r:5.2f} ≥ {mn}  {fg} on {bg}  ({use})")
print("failures:", fails)
