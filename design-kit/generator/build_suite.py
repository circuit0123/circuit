"""Generate the Circuit v5 screen suite from system.py.

Run:  python3 build_suite.py <out_dir>
Writes one .dc.html per screen into <out_dir>/v5/ plus foundations.
"""
import os
import sys

from system import (C, P, RADIUS, COVERS, ICONS, TYPE, SPACE, t, icon, logo_mark, logo_lockup, logo_tile,
                    startup_logo, avatar, avatar_stack, button, icon_button, chip, tag, section_title,
                    large_title, nav_header, back_button, tab_bar, cover_glow, progress, bottom_bar,
                    invite_card, post, grouped, row, switch, field, page, STARTUP_MARKS, TONES, chennai_map, MAP_PINS)

S = {}  # filename -> (title, html)


def screen(fname, title):
    def deco(fn):
        S[fname] = (title, fn)
        return fn
    return deco


# ------------------------------------------------------------ onboarding ----
@screen("Welcome.dc.html", "Welcome")
def welcome():
    return f"""{cover_glow('aurora', top=-40, opacity=0.55)}
<div class="in" style="position: relative; padding-top: 120px; display: flex; flex-direction: column; align-items: center; text-align: center">
  {logo_mark(56)}
  <div style="margin-top: 16px; font-size: 32px; line-height: 1; font-weight: 600; letter-spacing: -0.035em">circuit</div>
  <h1 style="margin: 40px 32px 0 32px; {t('display')}">Meet the people building near you.</h1>
  <p style="margin: 12px 40px 0 40px; {t('body', C['text-secondary'])}">Three warm introductions a day, each through someone you both know.</p>
</div>
{bottom_bar(f'''<div style="display: flex; flex-direction: column; gap: 8px">
  {button('Continue with Google', 'primary', 'Invite.dc.html', full=True)}
  {button('Continue with email', 'secondary', 'Invite.dc.html', full=True, icon_name='mail')}
  <p style="margin: 8px 0 0 0; text-align: center; {t('caption', C['text-secondary'])} font-weight: 400">By continuing you agree to the <a href="#terms" style="text-decoration: underline">Terms</a> and <a href="#privacy" style="text-decoration: underline">Privacy Policy</a>.</p>
</div>''', sticky_bg=False)}"""


def onboarding_head(step, back):
    return f"""{nav_header(back_button(back), '', f'<a class="tap" href="#skip" style="height: 44px; display: flex; align-items: center; padding: 0 8px; {t("callout", C["text-secondary"])}">Skip</a>' if step > 3 else '')}
<div style="margin: 4px 16px 0 16px">{progress(step, 5)}</div>"""


@screen("Invite.dc.html", "Invite code")
def invite():
    return f"""{onboarding_head(1, 'Welcome.dc.html')}
<div class="in" style="margin: 32px 16px 0 16px">
  <h1 style="margin: 0; {t('display')}">Got an invite code?</h1>
  <p style="margin: 8px 0 0 0; {t('body', C['text-secondary'])}">Circuit is invite-only while we start in Chennai. Codes come from a friend, a mentor or your college.</p>
  <div style="margin-top: 24px">{field('Invite code', 'X924RPMJ', '10 characters', 'code', mono=True)}</div>
  <p style="margin: 8px 0 0 0; display: flex; align-items: center; gap: 6px; {t('subhead', C['text-secondary'])}">{icon('lock', 16)}2 more characters</p>
</div>
{bottom_bar(f'''{button('Continue', 'primary', 'Role.dc.html', full=True)}
<a href="#waitlist" style="display: block; margin-top: 12px; text-align: center; {t('callout', C['text-secondary'])}">No code? Join the waitlist</a>''')}"""


@screen("Role.dc.html", "Your role")
def role():
    opts = [("Student", "Find startups that want your skills", "profile", True),
            ("Founder", "Find help, hires and first users", "jobs", False),
            ("Mentor", "Help founders who need what you know", "vouch", False),
            ("E-cell or incubator", "Run your community on Circuit", "home", False)]
    items = []
    for name, sub, ic, on in opts:
        bd = C["accent"] if on else C["border"]
        bg = C["accent-soft"] if on else C["surface"]
        dot = (f'<span style="width: 22px; height: 22px; border-radius: 999px; background: {C["accent"]}; color: {C["on-accent"]}; display: flex; align-items: center; justify-content: center">{icon("check", 14, "currentColor", 2.6)}</span>'
               if on else f'<span style="width: 22px; height: 22px; box-sizing: border-box; border-radius: 999px; border: 1.5px solid {C["icon-muted"]}"></span>')
        items.append(f"""<button class="tap" role="radio" aria-checked="{'true' if on else 'false'}" style="width: 100%; min-height: 72px; padding: 12px 16px; border: 1px solid {bd}; border-radius: {RADIUS['md']}px; background: {bg}; color: {C['text']}; display: flex; gap: 12px; align-items: center; text-align: left; cursor: pointer">
  <span style="flex: 0 0 40px; height: 40px; border-radius: 10px; background: rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: center">{icon(ic, 22)}</span>
  <span style="flex: 1 1 auto"><span style="display: block; {t('headline')}">{name}</span><span style="display: block; {t('subhead', C['text-secondary'])}">{sub}</span></span>{dot}</button>""")
    return f"""{onboarding_head(2, 'Invite.dc.html')}
<div class="in" style="margin: 32px 16px 0 16px">
  <h1 style="margin: 0; {t('display')}">What brings you here?</h1>
  <p style="margin: 8px 0 0 0; {t('body', C['text-secondary'])}">This shapes who we introduce you to. You can change it later.</p>
  <div role="radiogroup" aria-label="Your role" style="margin-top: 24px; display: flex; flex-direction: column; gap: 8px">{''.join(items)}</div>
</div>
{bottom_bar(button('Continue', 'primary', 'Photo.dc.html', full=True))}"""


@screen("Photo.dc.html", "Photo and cover")
def photo():
    keys = ["sakthi", "kavya", "farhan", "night", "log", "aurora"]
    tiles = []
    for i, k in enumerate(keys):
        on = i == 0
        ring = f"box-shadow: 0 0 0 2px {C['bg']}, 0 0 0 4px {C['accent']}; " if on else ""
        tiles.append(f'<button class="tap" aria-pressed="{"true" if on else "false"}" aria-label="Cover {i + 1}" style="height: 72px; padding: 0; border: 0; border-radius: {RADIUS["md"]}px; overflow: hidden; {ring}cursor: pointer"><img src="{COVERS[k]}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block"></button>')
    return f"""{onboarding_head(3, 'Role.dc.html')}
<div class="in" style="margin: 32px 16px 0 16px">
  <h1 style="margin: 0; {t('display')}">Add a face and a cover</h1>
  <p style="margin: 8px 0 0 0; {t('body', C['text-secondary'])}">People say yes to intros when they can see who they're meeting.</p>
  <div style="margin-top: 24px; position: relative; height: 164px; border-radius: {RADIUS['lg']}px; overflow: hidden">
    <img src="{COVERS['sakthi']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block">
    <button class="tap" aria-label="Add profile photo" style="position: absolute; left: 16px; bottom: 16px; width: 72px; height: 72px; border-radius: 999px; border: 3px solid {C['bg']}; background: {C['surface-raised']}; color: {C['text']}; display: flex; align-items: center; justify-content: center; cursor: pointer">{icon('camera', 28)}</button>
  </div>
  <h2 style="margin: 24px 0 8px 0; {t('subhead', C['text-secondary'])} font-weight: 500">Pick a cover</h2>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">{''.join(tiles)}</div>
</div>
{bottom_bar(button('Continue', 'primary', 'Offers.dc.html', full=True))}"""


@screen("Offers.dc.html", "Offers and needs")
def offers():
    give = [("React", True), ("Maps", True), ("UI design", True), ("Flutter", False), ("Python", False), ("Pitch decks", False), ("Tamil content", False), ("Sales", False)]
    need = [("A mentor", True), ("Paid internship", True), ("Co-founder", False), ("Pricing help", False), ("Test users", False)]
    return f"""{onboarding_head(4, 'Photo.dc.html')}
<div class="in" style="margin: 32px 16px 0 16px">
  <h1 style="margin: 0; {t('display')}">What do you offer and need?</h1>
  <a class="tap" href="#resume" style="margin-top: 16px; display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: {RADIUS['md']}px; border: 1px dashed {C['border']}">
    <span style="flex: 0 0 40px; height: 40px; border-radius: 10px; background: {C['accent-soft']}; color: {C['accent']}; display: flex; align-items: center; justify-content: center">{icon('upload', 22)}</span>
    <span><span style="display: block; {t('callout')} font-weight: 600">Upload your resume</span><span style="display: block; {t('subhead', C['text-secondary'])}">We'll suggest these for you to confirm</span></span></a>
  <h2 style="margin: 24px 0 8px 0; {t('headline')}">I can help with</h2>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">{''.join(chip(n, s) for n, s in give)}</div>
  <h2 style="margin: 24px 0 8px 0; {t('headline')}">I'm looking for</h2>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">{''.join(chip(n, s) for n, s in need)}</div>
</div>
{bottom_bar(f'''{button('Finish', 'primary', 'Home.dc.html', full=True)}
<p style="margin: 8px 0 0 0; text-align: center; {t('caption', C['text-secondary'])} font-weight: 400">Your first introductions arrive tomorrow at 8:00 AM.</p>''')}"""


# ------------------------------------------------------------ core app ------
@screen("Home.dc.html", "Home")
def home():
    right = icon_button("plus", "New post", "#compose") + f'<a class="tap" href="Profile.dc.html" aria-label="Profile" style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center">{avatar("RS", "green", 32)}</a>'
    log = f"""<div style="margin-top: 10px; border: 1px solid {C['border']}; border-radius: {RADIUS['md']}px; overflow: hidden">
  <div style="display: flex; gap: 10px; align-items: center; padding: 10px 12px; background: rgba(255,255,255,0.03)">{startup_logo('tatvagrid', 28)}<span style="flex: 1; {t('subhead')} font-weight: 600">Tatvagrid · v2.4</span>{tag('Shipped', 'accent')}</div>
  <div style="padding: 8px 12px; border-top: 1px solid {C['border']}; display: flex; gap: 8px; align-items: center; {t('subhead', C['text'])}">{icon('check', 14, C['accent'], 2.4)}Offline plot logging</div>
  <div style="padding: 8px 12px; border-top: 1px solid {C['border']}; display: flex; gap: 8px; align-items: center; {t('subhead', C['text'])}">{icon('check', 14, C['accent'], 2.4)}Map tiles cached for 7 days</div></div>"""
    return f"""{cover_glow('sakthi', top=-140, opacity=0.35)}
<header class="in" style="position: relative; height: 56px; padding: 6px 8px 0 16px; display: flex; justify-content: space-between; align-items: center">{logo_lockup(22, 20)}<div style="display: flex; gap: 4px; align-items: center">{right}</div></header>
<div class="in d1" style="position: relative">
{section_title('Your intros this week', 'See all', 'Intros.dc.html', 'title1', 12)}
<div class="scroller" style="margin-top: 12px; padding: 0 16px; display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory">
  {invite_card('sakthi', 'New today', 'Coffee with Sakthi', 'Backend mentor · 4 km', 'Meera', 'M', 'warm')}
  {invite_card('kavya', 'New today', 'Call with Kavya', 'Growth lead, edtech · 11 km', 'Arun', 'A', 'cool')}
  {invite_card('farhan', 'Waiting', 'Meet Farhan', 'Founder, agritech · 6 km', 'Ishaan', 'I', 'green')}
</div></div>
<div class="in d2" style="position: relative">
{section_title('Happening in Chennai')}
<a class="tap" href="Event.dc.html" style="margin: 12px 16px 0 16px; display: flex; gap: 12px; align-items: center; padding: 8px 12px 8px 8px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}">
  <img src="{COVERS['night']}" alt="" style="flex: 0 0 60px; width: 60px; height: 60px; border-radius: {RADIUS['md']}px; object-fit: cover">
  <span style="flex: 1 1 auto; min-width: 0"><span style="display: block; {t('subhead', C['highlight'])} font-weight: 500">[DAY], 7:00 PM</span>
  <span style="display: block; {t('headline')}">Circuit Night</span>
  <span style="display: flex; align-items: center; gap: 6px; margin-top: 2px; {t('subhead', C['text-secondary'])}">{avatar_stack([('M', 'warm'), ('A', 'cool')], 18)}Meera and Arun are going</span></span>
  {icon('chevron', 20, C['icon-muted'], 2)}</a></div>
<div class="in d3" style="position: relative">
{section_title('From people near you')}
<div style="margin-top: 4px">{post('DM', 'green', 'Divya M', 'Founder, Tatvagrid · 2h', 'Shipped offline sync for our farm map. Field teams can log plots with zero signal.', 24, 6, attachment=log)}</div></div>
{tab_bar('home')}"""


@screen("Intros.dc.html", "Intros")
def intros():
    seg = "".join(
        f'<button class="tap" role="tab" aria-selected="{"true" if i == 0 else "false"}" style="height: 36px; border: 0; border-radius: 9px; background: {"rgba(255,255,255,0.12)" if i == 0 else "transparent"}; color: {C["text"] if i == 0 else C["text-secondary"]}; font-size: 13px; font-weight: 600; cursor: pointer">{l}</button>'
        for i, l in enumerate(["Today", "Sent", "Connected"]))
    items = [("sakthi", "Coffee with Sakthi", "Meera vouches · Backend mentor", tag("New", "accent")),
             ("kavya", "Call with Kavya", "Arun vouches · Growth lead", tag("New", "accent")),
             ("farhan", "Meet Farhan", "Ishaan vouches · Agritech founder", tag("Waiting"))]
    rows = "".join(f"""<a class="tap" href="IntroDetail.dc.html" style="display: flex; gap: 12px; align-items: center; padding: 12px 16px; border-top: {'0' if i == 0 else '1px solid ' + C['border']}">
  <img src="{COVERS[k]}" alt="" style="flex: 0 0 64px; width: 64px; height: 64px; border-radius: {RADIUS['md']}px; object-fit: cover">
  <span style="flex: 1 1 auto; min-width: 0"><span style="display: block; {t('headline')}">{ti}</span><span style="display: flex; align-items: center; gap: 4px; margin-top: 2px; {t('subhead', C['text-secondary'])}">{icon('vouch', 14, C['accent'], 2.2)}{sub}</span></span>{tg}</a>""" for i, (k, ti, sub, tg) in enumerate(items))
    return f"""{large_title('Intros', '3 new · next batch tomorrow at 8:00 AM', icon_button('settings', 'Intro settings', 'Settings.dc.html'))}
<div class="in" role="tablist" aria-label="Intro status" style="margin: 16px 16px 0 16px; padding: 2px; border-radius: 11px; background: {C['surface']}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px">{seg}</div>
<section class="in d1" aria-label="Today" style="margin: 16px 16px 0 16px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; overflow: hidden; margin-left: 16px">{rows}</section>
<div class="in d2" style="margin: 16px 16px 0 16px; padding: 16px; border-radius: {RADIUS['lg']}px; border: 1px solid {C['border']}; display: flex; gap: 12px; align-items: flex-start">
  <span style="flex: 0 0 40px; height: 40px; border-radius: 10px; background: {C['accent-soft']}; color: {C['accent']}; display: flex; align-items: center; justify-content: center">{icon('intro', 22)}</span>
  <span><span style="display: block; {t('callout')} font-weight: 600">Introduce two people you know</span><span style="display: block; margin-top: 2px; {t('subhead', C['text-secondary'])}">Good intros you make show on your profile as vouches.</span>
  <a href="#make-intro" style="display: inline-block; margin-top: 8px; {t('callout', C['accent'])} font-weight: 600">Make an intro</a></span></div>
{tab_bar('intros')}"""


def intro_detail_body(sheet=False):
    slots = [("Tue", "Evening", False), ("Thu", "5:00 PM", True), ("Sat", "Morning", False)]
    sl = "".join(f'<button class="tap" aria-pressed="{"true" if on else "false"}" style="flex: 1 1 0; height: 56px; border: 1px solid {C["accent"] if on else C["border"]}; border-radius: {RADIUS["md"]}px; background: {C["accent-soft"] if on else C["surface"]}; color: {C["text"]}; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer"><span style="{t("subhead")} font-weight: 600">{d}</span><span style="{t("caption", C["text-secondary"])} font-weight: 400">{tm}</span></button>' for d, tm, on in slots)
    return f"""{cover_glow('sakthi', top=-80, opacity=0.5)}
{nav_header(back_button('Intros.dc.html'), '', icon_button('more', 'More options', '#more'))}
<div class="in" style="position: relative; margin: 4px 16px 0 16px; height: 196px; border-radius: {RADIUS['lg']}px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.35)">
  <img src="{COVERS['sakthi']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block">
  <span style="position: absolute; left: 16px; bottom: 16px">{avatar('SV', 'warm', 56, 'rgba(255,255,255,0.9)')}</span></div>
<section class="in d1" style="position: relative; margin: 16px 16px 0 16px">
  <div style="{t('subhead', C['accent'])} font-weight: 500">Intro · new today</div>
  <h1 style="margin: 2px 0 0 0; {t('display')}">Meet Sakthi Vel</h1>
  <div style="margin-top: 2px; display: flex; align-items: center; gap: 4px; {t('body', C['text-secondary'])}">Backend mentor · ex-Zoho ·{icon('pin', 16)}4 km</div></section>
<section class="in d2" aria-label="Introduced by" style="position: relative; margin: 16px 16px 0 16px; padding: 12px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}">
  <div style="display: flex; align-items: center; gap: 10px">{avatar('M', 'warm', 32)}<span style="flex: 1 1 auto; {t('subhead', C['text-secondary'])}">Introduced by<span style="display: block; {t('callout')} font-weight: 600; color: {C['text']}">Meera · Kaveri incubator</span></span>{icon('vouch', 20, C['accent'], 2, 'Vouched')}</div>
  <p style="margin: 10px 0 0 0; {t('body')}">“He fixed our sync bug in one weekend. Talk to him before you pick a database.”</p></section>
<section class="in d3" style="position: relative; margin: 16px 16px 0 16px">
  <h2 style="margin: 0; {t('subhead', C['text-secondary'])} font-weight: 500">Why you two</h2>
  <p style="margin: 4px 0 0 0; {t('body')}">You're choosing a database for an offline-first app. He has built offline sync twice.</p></section>
<section class="in d4" style="position: relative; margin: 16px 16px 0 16px">
  <h2 style="margin: 0 0 8px 0; {t('subhead', C['text-secondary'])} font-weight: 500">Suggest a time</h2>
  <div style="display: flex; gap: 8px">{sl}</div></section>
{bottom_bar(f'''{button('Ask Meera to intro', 'primary', 'AskSheet.dc.html', full=True, icon_name='intro')}
<p style="margin: 8px 0 0 0; text-align: center; {t('caption', C['text-secondary'])} font-weight: 400">Meera sees it first. Sakthi only hears if she says yes.</p>''')}"""


@screen("IntroDetail.dc.html", "Meet Sakthi")
def intro_detail():
    return intro_detail_body()


@screen("AskSheet.dc.html", "Ask Meera")
def ask_sheet():
    return f"""{intro_detail_body()}
<div class="dim" style="position: absolute; inset: 0; background: rgba(0,0,0,0.6)"><a href="IntroDetail.dc.html" aria-label="Close" style="position: absolute; inset: 0"></a></div>
<div class="sheet" role="dialog" aria-modal="true" aria-label="Ask Meera to introduce you" style="position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 16px 34px 16px; border-radius: {RADIUS['xl']}px {RADIUS['xl']}px 0 0; background: {C['surface']}">
  <span aria-hidden="true" style="display: block; width: 36px; height: 5px; margin: 0 auto; border-radius: 3px; background: rgba(255,255,255,0.2)"></span>
  <div style="display: grid; grid-template-columns: 72px minmax(0, 1fr) 72px; align-items: center; margin-top: 8px">
    <a class="tap" href="IntroDetail.dc.html" style="height: 44px; display: flex; align-items: center; {t('callout', C['text-secondary'])}">Cancel</a>
    <h2 style="margin: 0; text-align: center; {t('headline')}">Ask Meera</h2><span></span></div>
  <div style="display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 12px">
    {avatar('RS', 'green', 44)}<svg width="64" height="22" viewBox="0 0 64 22" aria-hidden="true"><path d="M2 18C2 2 62 2 62 18" fill="none" stroke="{C['accent']}" stroke-width="1.75" stroke-linecap="round" stroke-dasharray="3 4"></path><circle cx="32" cy="6" r="3" fill="{C['accent']}"></circle></svg>{avatar('SV', 'warm', 44)}</div>
  <p style="margin: 12px 0 0 0; text-align: center; {t('subhead', C['text-secondary'])}">Meera sees your note first. Sakthi only hears about it if Meera says yes.</p>
  <div style="margin-top: 16px">{field('Your note to Meera', 'Hi Meera, could you introduce me to Sakthi? I am choosing a database for an offline-first app and would love 20 minutes of his advice.', fid='note', multiline=True, rows=3)}</div>
  <div style="display: flex; justify-content: space-between; align-items: center; min-height: 52px; margin-top: 4px"><span style="{t('body')}">Share my profile with Sakthi</span>{switch(True, 'Share my profile with Sakthi')}</div>
  <div style="margin-top: 8px">{button('Send request', 'primary', 'Intros.dc.html', full=True)}</div>
</div>"""


@screen("Discover.dc.html", "Discover")
def discover():
    seg = "".join(
        f'<button class="tap" role="tab" aria-selected="{"true" if l == "Startups" else "false"}" style="height: 36px; border: 0; border-radius: 9px; background: {"rgba(255,255,255,0.12)" if l == "Startups" else "transparent"}; color: {C["text"] if l == "Startups" else C["text-secondary"]}; font-size: 13px; font-weight: 600; cursor: pointer">{l}</button>'
        for l in ["People", "Startups", "Jobs"])
    data = [("tatvagrid", "Tatvagrid", "Agritech · Guindy · 3.2 km", tag("Hiring 2", "accent"), "Startup.dc.html"),
            ("kalvi", "Kalvi Labs", "Edtech · Adyar · 2.4 km", tag("Not hiring"), "#kalvi"),
            ("sutragrid", "Sutragrid", "Logistics · Velachery · 5.8 km", tag("Hiring 1", "accent"), "#sutragrid"),
            ("zetapulse", "Zetapulse", "Deeptech · Perungudi · 7.1 km", tag("Listed"), "#zetapulse"),
            ("navalam", "Navalam", "Climate · Saidapet · 4.0 km", tag("Listed"), "#navalam")]
    rows = "".join(f'<a class="tap" href="{h}" style="display: flex; gap: 12px; align-items: center; padding: 10px 16px; border-top: {"0" if i == 0 else "1px solid " + C["border"]}">{startup_logo(k, 44)}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; {t("headline")}">{n}</span><span style="display: block; {t("subhead", C["text-secondary"])}">{sub}</span></span>{tg}</a>' for i, (k, n, sub, tg, h) in enumerate(data))
    return f"""{large_title('Discover', None, icon_button('pin', 'Map view', 'Map.dc.html'))}
<div class="in" style="margin: 12px 16px 0 16px; position: relative">
  <label for="q" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Search</label>
  <span style="position: absolute; left: 12px; top: 10px; color: {C['text-secondary']}">{icon('search', 20)}</span>
  <input id="q" placeholder="Startups, people, skills" autocomplete="off" style="width: 100%; box-sizing: border-box; height: 40px; padding: 0 12px 0 40px; border: 0; border-radius: 10px; background: {C['surface-raised']}; color: {C['text']}; font-size: 15px; outline: none"></div>
<div class="in d1" role="tablist" aria-label="Discover" style="margin: 12px 16px 0 16px; padding: 2px; border-radius: 11px; background: {C['surface']}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px">{seg}</div>
<div class="in d1 scroller" style="margin: 12px 0 0 0; padding: 0 16px; display: flex; gap: 8px; overflow-x: auto">{chip('Hiring', True)}{chip('Within 5 km', False, 'pin')}{chip('On Circuit', False, 'vouch')}{chip('Agritech')}</div>
<a class="tap in d2" href="Startup.dc.html" style="margin: 16px 16px 0 16px; display: block; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}; padding: 8px">
  <span style="display: block; position: relative; height: 112px; border-radius: {RADIUS['md']}px; overflow: hidden"><img src="{COVERS['log']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block"></span>
  <span style="display: flex; gap: 12px; align-items: center; padding: 10px 4px 2px 4px">{startup_logo('tatvagrid', 40)}<span style="flex: 1"><span style="display: block; {t('caption', C['text-secondary'])}">FEATURED THIS WEEK</span><span style="display: block; {t('headline')}">Tatvagrid is hiring 2 roles</span></span>{icon('chevron', 20, C['icon-muted'], 2)}</span></a>
<section class="in d3" aria-label="Startups nearby" style="margin-top: 8px">{rows}</section>
{tab_bar('discover')}"""


@screen("Map.dc.html", "Map")
def map_screen():
    toggle = (f'<div role="tablist" aria-label="View" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; padding: 2px; border-radius: 11px; background: rgba(23,26,25,0.92); box-shadow: 0 8px 24px rgba(0,0,0,0.4)">'
              f'<a class="tap" role="tab" aria-selected="false" href="Discover.dc.html" style="height: 36px; padding: 0 14px; border-radius: 9px; display: flex; align-items: center; {t("subhead", C["text-secondary"])} font-weight: 600">List</a>'
              f'<a class="tap" role="tab" aria-selected="true" href="Map.dc.html" style="height: 36px; padding: 0 14px; border-radius: 9px; background: rgba(255,255,255,0.12); display: flex; align-items: center; {t("subhead")} font-weight: 600">Map</a></div>')
    search = (f'<div style="position: relative; flex: 1 1 auto"><label for="mq" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Search the map</label>'
              f'<span style="position: absolute; left: 12px; top: 10px; color: {C["text-secondary"]}">{icon("search", 20)}</span>'
              f'<input id="mq" placeholder="Search Chennai" autocomplete="off" style="width: 100%; box-sizing: border-box; height: 40px; padding: 0 12px 0 40px; border: 0; border-radius: 11px; background: rgba(23,26,25,0.92); color: {C["text"]}; font-size: 15px; outline: none; box-shadow: 0 8px 24px rgba(0,0,0,0.4)"></div>')
    sheet = f"""<div class="sheet" style="position: absolute; left: 0; right: 0; bottom: 83px; padding: 8px 16px 16px 16px; border-radius: {RADIUS['xl']}px {RADIUS['xl']}px 0 0; background: {C['surface']}; box-shadow: 0 -12px 32px rgba(0,0,0,0.45)">
  <span aria-hidden="true" style="display: block; width: 36px; height: 5px; margin: 0 auto; border-radius: 3px; background: rgba(255,255,255,0.2)"></span>
  <div style="display: flex; gap: 12px; align-items: center; margin-top: 12px">{startup_logo('tatvagrid', 52)}
    <span style="flex: 1 1 auto; min-width: 0"><span style="display: flex; align-items: center; gap: 6px"><span style="{t('headline')}">Tatvagrid</span>{icon('vouch', 14, C['accent'], 2.2, 'On Circuit')}</span>
    <span style="display: block; {t('subhead', C['text-secondary'])}">Agritech · Guindy · 1.8 km from you</span></span>{tag('Hiring 2', 'accent')}</div>
  <p style="margin: 10px 0 0 0; {t('body', C['text-secondary'])}">Farm maps for field teams. Divya, the founder, is open to intros this week.</p>
  <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px; margin-top: 12px">{button('View', 'secondary', 'Startup.dc.html')}{button('Get introduced', 'primary', 'IntroDetail.dc.html', icon_name='intro', extra='font-size: 15px;')}</div>
  <p style="margin: 10px 0 0 0; text-align: center; {t('caption', C['text-secondary'])} font-weight: 400">Pins show the neighbourhood, never an exact address.</p></div>"""
    return f"""<div style="position: absolute; inset: 0">{chennai_map()}</div>
<div class="in" style="position: absolute; left: 12px; right: 12px; top: 12px; display: flex; gap: 8px; align-items: center">{search}{toggle}</div>
<div class="in d1 scroller" style="position: absolute; left: 0; right: 0; top: 64px; padding: 0 12px; display: flex; gap: 8px; overflow-x: auto">
  <span style="display: contents">{chip('Hiring', True)}</span>{''.join(f'<span style="border-radius: 999px; background: rgba(23,26,25,0.92)">{chip(l, False, ic)}</span>' for l, ic in [('Within 5 km', 'pin'), ('On Circuit', 'vouch'), ('Agritech', None)])}</div>
<div class="in d2" style="position: absolute; right: 12px; top: 116px; display: flex; flex-direction: column; gap: 8px">
  <a class="tap" href="#locate" aria-label="Centre on me" style="width: 44px; height: 44px; border-radius: 12px; background: rgba(23,26,25,0.92); color: {C['text']}; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 24px rgba(0,0,0,0.4)">{icon('discover', 22)}</a></div>
{sheet}
{tab_bar('discover')}"""


@screen("Startup.dc.html", "Tatvagrid")
def startup():
    roles = [("Frontend intern", "₹15k / month · 6 months", "You match 4 of 5 skills"), ("Backend engineer", "₹6–8L / year", "You match 2 of 4 skills")]
    rr = "".join(row(n, f"{p} · {m}", f'<span style="flex: 0 0 40px; height: 40px; border-radius: 10px; background: {C["surface-raised"]}; display: flex; align-items: center; justify-content: center">{icon("jobs", 22)}</span>', icon("chevron", 20, C["icon-muted"], 2), "#role", first=(i == 0)) for i, (n, p, m) in enumerate(roles))
    return f"""<div style="position: relative; height: 180px"><img src="{COVERS['log']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block">
  <div aria-hidden="true" style="position: absolute; inset: 0; background: linear-gradient(rgba(11,13,12,0.2), rgba(11,13,12,0) 40%, {C['bg']})"></div>
  <div style="position: absolute; left: 0; right: 0; top: 0">{nav_header(back_button('Discover.dc.html'), '', icon_button('share', 'Share', '#share'))}</div></div>
<div class="in" style="position: relative; margin: -40px 16px 0 16px">{startup_logo('tatvagrid', 72)}</div>
<section class="in d1" style="margin: 12px 16px 0 16px">
  <div style="display: flex; align-items: center; gap: 8px"><h1 style="margin: 0; {t('display')}">Tatvagrid</h1>{tag('On Circuit', 'accent')}</div>
  <div style="margin-top: 2px; {t('body', C['text-secondary'])}">Agritech · Guindy · 3.2 km</div>
  <p style="margin: 12px 0 0 0; {t('body')}">Farm maps for field teams. Offline first, fast on cheap phones, readable in bright sunlight.</p>
  <div style="display: flex; align-items: center; gap: 8px; margin-top: 12px; {t('subhead', C['text-secondary'])}">{avatar_stack([('DM', 'green'), ('KP', 'cool')], 24, C['bg'])}Divya M and 1 teammate</div></section>
<div class="in d2" style="margin: 16px 16px 0 16px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px">{button('Follow', 'secondary', '#follow')}{button('Ask for an intro', 'primary', 'IntroDetail.dc.html', icon_name='intro', extra='font-size: 15px;')}</div>
<div class="in d3">{section_title('Open roles', None, '#', 'headline', 24)}{grouped(rr)}</div>
<p class="in d3" style="margin: 12px 16px 0 16px; {t('caption', C['text-secondary'])} font-weight: 400">Founders reply in about 2 days on average.</p>"""


@screen("Event.dc.html", "Circuit Night")
def event():
    return f"""{cover_glow('night', top=-80, opacity=0.45)}
{nav_header(back_button('Home.dc.html'), '', icon_button('share', 'Share', '#share'))}
<div class="in" style="position: relative; margin: 4px 16px 0 16px; height: 208px; border-radius: {RADIUS['lg']}px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.35)"><img src="{COVERS['night']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block"></div>
<section class="in d1" style="position: relative; margin: 16px 16px 0 16px">
  <h1 style="margin: 0; {t('display')}">Circuit Night</h1>
  <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px; {t('subhead', C['text-secondary'])}">{logo_tile(24)}Hosted by <span style="color: {C['text']}; font-weight: 500">Circuit</span></div></section>
<section class="in d2" style="position: relative; margin: 16px 16px 0 16px; display: flex; flex-direction: column; gap: 12px">
  <div style="display: flex; gap: 12px; align-items: center"><span aria-hidden="true" style="flex: 0 0 44px; height: 44px; border-radius: 10px; border: 1px solid {C['border']}; overflow: hidden; display: flex; flex-direction: column"><span style="height: 14px; background: rgba(255,255,255,0.08); font-size: 9px; line-height: 14px; font-weight: 600; text-align: center; color: {C['text-secondary']}">[MON]</span><span style="flex: 1; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 600">[DD]</span></span>
    <span><span style="display: block; {t('callout')} font-weight: 600">[DAY], [DATE]</span><span style="display: block; {t('subhead', C['text-secondary'])}">7:00 PM – 9:30 PM</span></span></div>
  <div style="display: flex; gap: 12px; align-items: center"><span aria-hidden="true" style="flex: 0 0 44px; height: 44px; border-radius: 10px; border: 1px solid {C['border']}; display: flex; align-items: center; justify-content: center">{icon('pin', 22)}</span>
    <span><span style="display: block; {t('callout')} font-weight: 600">[VENUE]</span><span style="display: block; {t('subhead', C['text-secondary'])}">Chennai · address shared once you're approved</span></span></div></section>
<section class="in d3" aria-label="Going" style="position: relative; margin: 16px 16px 0 16px; padding: 12px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}; display: flex; align-items: center; gap: 10px">{avatar_stack([('M', 'warm'), ('A', 'cool'), ('I', 'green')], 28)}<span style="{t('subhead', C['text'])}">Meera, Arun and Ishaan are going</span></section>
<section class="in d4" style="position: relative; margin: 16px 16px 0 16px"><h2 style="margin: 0; {t('subhead', C['text-secondary'])} font-weight: 500">About</h2><p style="margin: 4px 0 0 0; {t('body')}">Short demos, then tables by topic. Everyone leaves with three people to follow up with.</p></section>
{bottom_bar(button('Request to join', 'primary', '#join', full=True))}"""


# ------------------------------------------------------- messages & you -----
@screen("Inbox.dc.html", "Inbox")
def inbox():
    threads = [("SV", "warm", "Sakthi Vel", "Thursday at 5 works. Sortd near Guindy?", "2m", True),
               ("KR", "cool", "Kavya Raman", "Sending the pricing sheet tonight", "1h", True),
               ("DM", "green", "Divya M · Tatvagrid", "You: Thanks, sent my GitHub", "Mon", False),
               ("AS", "cool", "Arun S", "You: Same college, yes!", "Sun", False)]
    rows = "".join(f"""<a class="tap" href="Chat.dc.html" style="display: flex; gap: 12px; align-items: center; padding: 12px 16px">{avatar(i, tn, 48)}
  <span style="flex: 1 1 auto; min-width: 0; border-bottom: 0"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="{t('headline')} font-weight: {600 if u else 500}">{n}</span><span style="{t('subhead', C['text-secondary'])}">{tm}</span></span>
  <span style="display: flex; justify-content: space-between; gap: 8px; align-items: center"><span style="{t('subhead', C['text'] if u else C['text-secondary'])} white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{m}</span>{'<span style="flex: 0 0 10px; height: 10px; border-radius: 999px; background: ' + C['accent'] + '"></span>' if u else ''}</span></span></a>""" for i, tn, n, m, tm, u in threads)
    req = f"""<section class="in" aria-label="Intro request" style="margin: 16px 16px 0 16px; padding: 12px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}">
  <div style="display: flex; gap: 10px; align-items: center">{avatar('I', 'green', 32)}<span style="flex: 1; {t('subhead', C['text-secondary'])}"><strong style="color: {C['text']}; font-weight: 600">Ishaan</strong> wants to introduce you to <strong style="color: {C['text']}; font-weight: 600">Farhan</strong></span>{tag('Intro', 'accent')}</div>
  <p style="margin: 8px 0 0 0; {t('body')}">“Farhan needs a frontend dev who knows maps. That's you.”</p>
  <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px; margin-top: 12px">{button('Later', 'secondary', '#later', small=True)}{button('Accept and say hi', 'primary', 'Chat.dc.html', small=True, extra='font-size: 15px;')}</div></section>"""
    return f"""{large_title('Inbox', None, icon_button('plus', 'New message', '#new'))}
{req}
<section class="in d1" aria-label="Conversations" style="margin-top: 8px">{rows}</section>
{tab_bar('inbox')}"""


@screen("Chat.dc.html", "Chat with Sakthi")
def chat():
    msgs = [(False, "Hi Riya! Meera says you're picking a database. Happy to help."),
            (True, "Thank you! It's an offline-first map app. SQLite on the phone, Postgres behind it?"),
            (False, "Good start. The hard part is conflicts, not storage. Let's whiteboard it."),
            (False, "Thursday at 5 works. Sortd near Guindy?")]
    bub = "".join(f'<div class="in" style="align-self: {"flex-end" if me else "flex-start"}; max-width: 78%; padding: 10px 14px; border-radius: {"18px 18px 6px 18px" if me else "18px 18px 18px 6px"}; background: {C["accent"] if me else C["surface-raised"]}; color: {C["on-accent"] if me else C["text"]}; {t("body")} animation-delay: {i * 40}ms">{m}</div>' for i, (me, m) in enumerate(msgs))
    head = f"""<header style="height: 60px; padding: 6px 12px 0 12px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid {C['border']}">{back_button('Inbox.dc.html')}
  {avatar('SV', 'warm', 36)}<span style="flex: 1; min-width: 0"><span style="display: block; {t('headline')}">Sakthi Vel</span><span style="display: flex; align-items: center; gap: 4px; {t('caption', C['text-secondary'])} font-weight: 400">{icon('vouch', 12, C['accent'], 2.4)}Introduced by Meera</span></span>{icon_button('calendar', 'Schedule a meeting', '#schedule', filled=False)}</header>"""
    return f"""{head}
<div style="margin: 16px 0 0 0; text-align: center"><span style="display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: 999px; background: {C['surface']}; {t('caption', C['text-secondary'])}">{icon('intro', 14, C['accent'], 2)}Meera introduced you · 2 Nov</span></div>
<div style="margin: 16px 16px 0 16px; display: flex; flex-direction: column; gap: 8px">{bub}</div>
<div class="in d4" style="margin: 12px 16px 0 16px; padding: 12px; border-radius: {RADIUS['lg']}px; border: 1px solid {C['accent']}; background: {C['accent-soft']}; display: flex; gap: 12px; align-items: center">
  <span style="flex: 0 0 40px; height: 40px; border-radius: 10px; background: rgba(0,0,0,0.2); color: {C['accent']}; display: flex; align-items: center; justify-content: center">{icon('calendar', 22)}</span>
  <span style="flex: 1"><span style="display: block; {t('callout')} font-weight: 600">Thu, 5:00 PM</span><span style="display: block; {t('subhead', C['accent-soft-text'])}">Sakthi suggested a meeting</span></span>{button('Confirm', 'primary', '#confirm', small=True)}</div>
<form style="position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 12px 34px 12px; border-top: 1px solid {C['border']}; background: {C['bg']}; display: flex; gap: 8px; align-items: center">
  <label for="msg" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Message Sakthi</label>
  <input id="msg" placeholder="Message" autocomplete="off" style="flex: 1 1 auto; min-width: 0; height: 44px; box-sizing: border-box; padding: 0 16px; border: 1px solid {C['border']}; border-radius: 999px; background: {C['surface']}; color: {C['text']}; font-size: 15px; outline: none">
  <button class="tap" type="submit" aria-label="Send" style="flex: 0 0 44px; height: 44px; border: 0; border-radius: 999px; background: {C['accent']}; color: {C['on-accent']}; display: flex; align-items: center; justify-content: center; cursor: pointer">{icon('send', 22, 'currentColor', 2)}</button></form>"""


def profile_tabs():
    out = []
    for i, label in enumerate(["Posts", "Vouches", "Intros"]):
        on = i == 0
        bar = f'<span style="position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: {C["text"]}"></span>' if on else ""
        out.append(f'<button role="tab" aria-selected="{"true" if on else "false"}" style="position: relative; height: 44px; border: 0; background: transparent; '
                   f'color: {C["text"] if on else C["text-secondary"]}; {t("callout")} font-weight: 600; cursor: pointer">{label}{bar}</button>')
    return "".join(out)


@screen("Profile.dc.html", "Profile")
def profile():
    return f"""<div style="position: relative; height: 150px"><img src="{COVERS['sakthi']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block">
  <div aria-hidden="true" style="position: absolute; inset: 0; background: linear-gradient(rgba(11,13,12,0.2), rgba(11,13,12,0) 40%, {C['bg']})"></div>
  <div style="position: absolute; left: 0; right: 0; top: 0">{nav_header(back_button('Home.dc.html'), '', icon_button('settings', 'Settings', 'Settings.dc.html'))}</div></div>
<div class="in" style="position: relative; margin: -40px 16px 0 16px; display: flex; justify-content: space-between; align-items: flex-end">{avatar('RS', 'green', 80, C['bg'])}
  <div style="display: flex; gap: 8px; padding-bottom: 4px">{button('Edit profile', 'secondary', '#edit', small=True)}{icon_button('share', 'Share profile', '#share')}</div></div>
<section class="in d1" style="margin: 12px 16px 0 16px">
  <h1 style="margin: 0; {t('title1')}">Riya S.</h1>
  <div style="margin-top: 2px; {t('body', C['text-secondary'])}">Student · [COLLEGE] · Guindy</div>
  <p style="margin: 12px 0 0 0; {t('body')}">Frontend and maps. Building a campus events app on weekends.</p>
  <a class="tap" href="#vouches" style="display: flex; align-items: center; gap: 8px; margin-top: 12px">{avatar_stack([('M', 'warm'), ('A', 'cool'), ('I', 'green')], 24, C['bg'])}<span style="{t('subhead', C['text-secondary'])}">Vouched by <span style="color: {C['text']}">Meera, Arun</span> and 2 others</span></a></section>
<div class="in d2">{grouped(row('React, maps, UI design', 'Can help with', first=True) + row('A mentor · a paid internship', 'Looking for'), 16)}</div>
<div class="in d2" role="tablist" aria-label="Profile" style="margin-top: 16px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-bottom: 1px solid {C['border']}">
  {profile_tabs()}</div>
<div class="in d3">{post('RS', 'green', 'Riya S.', '1d', 'Event map clustering works. 400 pins, still smooth on a ₹9k phone.', 18, 3, vouched=False, intro=False)}</div>"""


@screen("Notifications.dc.html", "Notifications")
def notifications():
    def n(ic, bg, fg, text, time, unread, first=False):
        return (f'<div style="display: flex; gap: 12px; align-items: flex-start; padding: 12px 16px; border-top: {"0" if first else "1px solid " + C["border"]}">'
                f'<span style="flex: 0 0 36px; height: 36px; border-radius: 10px; background: {bg}; color: {fg}; display: flex; align-items: center; justify-content: center">{icon(ic, 20)}</span>'
                f'<span style="flex: 1 1 auto"><span style="display: block; {t("body")} font-weight: {500 if unread else 400}">{text}</span><span style="display: block; {t("subhead", C["text-secondary"])}">{time}</span></span>'
                f'{"<span style=&quot;flex: 0 0 8px; height: 8px; margin-top: 8px; border-radius: 999px; background: " + C["accent"] + "&quot;></span>" if unread else ""}</div>').replace("&quot;", '"')
    today = (n("intro", C["accent-soft"], C["accent"], "Meera said yes. You and Sakthi are connected.", "8 min ago", True, True)
             + n("calendar", "rgba(255,138,115,0.14)", C["highlight"], "Sakthi suggested Thu, 5:00 PM.", "12 min ago", True)
             + n("jobs", C["surface-raised"], C["text"], "Tatvagrid posted a role that fits you.", "3 h ago", False))
    earlier = (n("vouch", C["accent-soft"], C["accent"], "Arun vouched for you: “Reliable and fast.”", "Mon", False, True)
               + n("heart", C["surface-raised"], C["text"], "18 people liked your build log.", "Sun", False))
    return f"""{nav_header(back_button('Home.dc.html'), 'Notifications', '')}
<h2 style="margin: 12px 16px 8px 16px; {t('subhead', C['text-secondary'])} font-weight: 500">Today</h2>
<section class="in" style="margin: 0 16px; border-radius: {RADIUS['md']}px; background: {C['surface']}; overflow: hidden">{today}</section>
<h2 style="margin: 24px 16px 8px 16px; {t('subhead', C['text-secondary'])} font-weight: 500">Earlier</h2>
<section class="in d1" style="margin: 0 16px; border-radius: {RADIUS['md']}px; background: {C['surface']}; overflow: hidden">{earlier}</section>"""


@screen("Settings.dc.html", "Settings")
def settings():
    stepper = (f'<span style="display: flex; align-items: center; gap: 4px"><button class="tap" aria-label="Fewer" style="width: 36px; height: 36px; border: 0; border-radius: 8px; background: {C["surface-raised"]}; color: {C["text"]}; font-size: 18px; cursor: pointer">−</button>'
               f'<span style="width: 28px; text-align: center; {t("headline")}">3</span><button class="tap" aria-label="More" style="width: 36px; height: 36px; border: 0; border-radius: 8px; background: {C["surface-raised"]}; color: {C["text"]}; font-size: 18px; cursor: pointer">+</button></span>')
    intros_g = (row("Daily introductions", "Three people at 8:00 AM", right=switch(True, "Daily introductions"), first=True)
                + row("Allow intro requests", "People you know can introduce you", right=switch(True, "Allow intro requests"))
                + row("Max requests per week", "Protects your time. Founders often pick 2–3", right=stepper))
    privacy_g = (row("Show me on the map", "Neighbourhood only, never exact", right=switch(True, "Show me on the map"), first=True)
                 + row("Private profile", "Only people you've met can see you", right=switch(False, "Private profile")))
    acct_g = (row("Export my data", right=icon("chevron", 20, C["icon-muted"], 2), href="#export", first=True)
              + row("Sign out", right=icon("chevron", 20, C["icon-muted"], 2), href="#signout")
              + f'<a class="tap" href="#delete" style="border-top: 1px solid {C["border"]}; min-height: 52px; padding: 0 16px; display: flex; align-items: center; {t("callout", C["highlight"])}">Delete account</a>')
    return f"""{nav_header(back_button('Profile.dc.html'), 'Settings', '')}
<a class="tap in" href="Profile.dc.html" style="margin: 12px 16px 0 16px; display: flex; gap: 12px; align-items: center; padding: 12px 16px; border-radius: {RADIUS['md']}px; background: {C['surface']}">{avatar('RS', 'green', 48)}<span style="flex: 1"><span style="display: block; {t('headline')}">Riya S.</span><span style="display: block; {t('subhead', C['text-secondary'])}">Edit profile, offers and needs</span></span>{icon('chevron', 20, C['icon-muted'], 2)}</a>
<h2 style="margin: 24px 16px 8px 16px; {t('subhead', C['text-secondary'])} font-weight: 500">Introductions</h2>
<div class="in d1">{grouped(intros_g, 0)}</div>
<h2 style="margin: 24px 16px 8px 16px; {t('subhead', C['text-secondary'])} font-weight: 500">Privacy</h2>
<div class="in d2">{grouped(privacy_g, 0)}</div>
<h2 style="margin: 24px 16px 8px 16px; {t('subhead', C['text-secondary'])} font-weight: 500">Account</h2>
<div class="in d3">{grouped(acct_g, 0)}</div>
<p style="margin: 16px; text-align: center; {t('caption', C['text-secondary'])} font-weight: 400">Circuit beta · [VERSION]</p>"""


# ------------------------------------------------------------ foundations --
def foundations():
    sw = []
    for name, val in C.items():
        sw.append(f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="height: 56px; border-radius: {RADIUS["md"]}px; background: {val}; border: 1px solid {C["border"]}"></span>'
                  f'<span><span style="display: block; {t("subhead")} font-weight: 600">{name}</span><span style="display: block; font-family: \'Geist Mono\', monospace; {t("caption", C["text-secondary"])} font-weight: 400">{val}</span></span></div>')
    types = "".join(f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 8px 0; border-top: 1px solid {C["border"]}"><span style="{t(k)}">{k.capitalize()} — Meet Sakthi</span><span style="font-family: \'Geist Mono\', monospace; {t("caption", C["text-secondary"])} font-weight: 400">{v[0]}/{v[1]} · {v[2]}</span></div>' for k, v in TYPE.items())
    icons_html = "".join(f'<div style="height: 88px; border-radius: {RADIUS["md"]}px; background: {C["surface-raised"]}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px">{icon(n, 24, C["text"])}<span style="font-family: \'Geist Mono\', monospace; {t("caption", C["text-secondary"])} font-weight: 400">{n}</span></div>' for n in ICONS)
    logos = "".join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px">{startup_logo(k, 56)}<span style="{t("caption", C["text-secondary"])} font-weight: 400">{k}</span></div>' for k in STARTUP_MARKS)
    radius = "".join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px"><span style="width: 64px; height: 64px; border-radius: {v if v < 100 else 999}px; background: {C["surface-raised"]}; border: 1px solid {C["border"]}"></span><span style="font-family: \'Geist Mono\', monospace; {t("caption", C["text-secondary"])} font-weight: 400">{k} {v if v < 100 else ""}</span></div>' for k, v in RADIUS.items())
    space = "".join(f'<div style="display: grid; grid-template-columns: 72px 40px minmax(0, 1fr); gap: 12px; align-items: center"><span style="font-family: \'Geist Mono\', monospace; {t("caption", C["text-secondary"])} font-weight: 400">space-{k}</span><span style="{t("subhead")}">{v}</span><span style="height: 12px; width: {max(v * 4, 2)}px; border-radius: 3px; background: {C["accent"]}"></span></div>' for k, v in SPACE.items() if v)
    card = lambda title, inner, span=1: f'<section style="grid-column: span {span}; padding: 28px; border-radius: {RADIUS["xl"]}px; background: {C["surface"]}; border: 1px solid {C["border"]}"><h2 style="margin: 0 0 20px 0; {t("title2")}">{title}</h2>{inner}</section>'
    comps = f"""<div style="display: flex; flex-direction: column; gap: 12px">
  <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center">{button('Primary', 'primary', '#')}{button('Secondary', 'secondary', '#')}{button('Ghost', 'ghost', '#')}{button('Small', 'primary', '#', small=True)}</div>
  <div style="display: flex; gap: 8px; flex-wrap: wrap">{chip('Selected', True)}{chip('Default')}{chip('With icon', False, 'pin')}{tag('Tag')}{tag('Accent', 'accent')}{tag('Date', 'highlight')}</div>
  <div style="display: flex; gap: 12px; align-items: center">{avatar('RS', 'green', 28)}{avatar('SV', 'warm', 36)}{avatar('KR', 'cool', 44)}{avatar('MA', 'green', 64)}{avatar_stack([('M', 'warm'), ('A', 'cool'), ('I', 'green')], 28)}{switch(True, 'On')}{switch(False, 'Off')}</div>
  <div style="display: flex; gap: 16px; align-items: flex-start">{invite_card('sakthi', 'New today', 'Coffee with Sakthi', 'Backend mentor · 4 km', 'Meera', 'M', 'warm')}
    <div style="flex: 1; position: relative; height: 83px; border-radius: {RADIUS['md']}px; overflow: hidden; border: 1px solid {C['border']}">{tab_bar('intros')}</div></div></div>"""
    logo_use = f"""<div style="display: flex; gap: 32px; align-items: center; flex-wrap: wrap">{logo_lockup(28, 24)}{logo_mark(40)}{logo_tile(44)}{logo_tile(24)}</div>
<p style="margin: 16px 0 0 0; {t('body', C['text-secondary'])}">One mark, never redrawn or recoloured. Lockup in headers, mark alone on splash, tile when Circuit is a person (host, bot). Startups show their own logo; fictional sample marks shown here.</p>
<div style="margin-top: 16px; display: flex; gap: 16px; flex-wrap: wrap">{logos}</div>"""
    body = f"""<div style="padding: 64px; display: flex; flex-direction: column; gap: 24px">
<header style="display: flex; justify-content: space-between; align-items: flex-end; gap: 48px">
  <div><div style="{t('caption', C['accent'])}">CIRCUIT DESIGN SYSTEM · V5 · DARK ONLY</div>
  <h1 style="margin: 12px 0 0 0; font-size: 64px; line-height: 68px; font-weight: 600; letter-spacing: -0.04em">Luma × Threads,<br>built from code.</h1></div>
  <p style="margin: 0; max-width: 520px; {t('body', C['text-secondary'])}">Every screen on this canvas is generated from one Python file of tokens, icons and components. The same file exports tokens.css, a Tailwind preset and React icons, so the app and the designs can't drift apart.</p></header>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px">
{card('Colour · semantic tokens', '<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 12px">' + ''.join(sw) + '</div>', 3)}
{card('Logo', logo_use, 2)}
{card('Radius', '<div style="display: flex; gap: 16px; flex-wrap: wrap">' + radius + '</div><p style="margin: 16px 0 0 0; ' + t('subhead', C['text-secondary']) + '">Cards lg 20 with an 8 inset hold md 12 children (concentric).</p>')}
{card('Type · iOS-native scale, Geist', types, 2)}
{card('Spacing · 4 px grid', '<div style="display: flex; flex-direction: column; gap: 8px">' + space + '</div>')}
{card('Icons · 24 grid · 1.75 stroke', '<div style="display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 8px">' + icons_html + '</div>', 3)}
{card('Components', comps, 3)}
</div></div>"""
    return body


def map_web():
    claimed = [("tatvagrid", "Tatvagrid", "Agritech · Guindy", "Hiring 2"), ("pixelpaati", "Pixelpaati", "D2C · T. Nagar", "Hiring 1"),
               ("sutragrid", "Sutragrid", "Logistics · Velachery", "Hiring 1"), ("kalvi", "Kalvi Labs", "Edtech · Adyar", None)]
    listed = [("Zetapulse", "Deeptech · Perungudi"), ("Navalam", "Climate · Saidapet")]
    rows = []
    for i, (k, n, sub, hire) in enumerate(claimed):
        sel = i == 0
        rows.append(f"""<div style="display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: {RADIUS['md']}px; {'background: ' + C['surface-raised'] + '; ' if sel else ''}">{startup_logo(k, 44)}
  <span style="flex: 1 1 auto; min-width: 0"><span style="display: flex; align-items: center; gap: 6px"><span style="{t('headline')}">{n}</span>{icon('vouch', 14, C['accent'], 2.2, 'On Circuit')}</span>
  <span style="display: block; {t('subhead', C['text-secondary'])}">{sub}{' · ' + hire if hire else ''}</span></span>
  {button('Get introduced', 'primary' if sel else 'secondary', '#join', small=True)}</div>""")
    for n, sub in listed:
        rows.append(f"""<div style="display: flex; gap: 12px; align-items: center; padding: 12px">
  <span aria-hidden="true" style="flex: 0 0 44px; height: 44px; border-radius: 12px; background: {C['surface-raised']}; border: 1px dashed {C['icon-muted']}; display: flex; align-items: center; justify-content: center; {t('headline', C['text-secondary'])}">{n[0]}</span>
  <span style="flex: 1 1 auto; min-width: 0"><span style="display: block; {t('headline')}">{n}</span><span style="display: block; {t('subhead', C['text-secondary'])}">{sub} · listed from public info</span></span>
  <a class="tap" href="#claim" style="height: 36px; padding: 0 8px; display: flex; align-items: center; {t('subhead', C['accent'])} font-weight: 600">Claim</a></div>""")
    panel = f"""<aside style="flex: 1 1 400px; max-width: 440px; min-width: 0; box-sizing: border-box; padding: 24px 16px 24px 24px; border-right: 1px solid {C['border']}; display: flex; flex-direction: column">
  <div style="{t('caption', C['accent'])}">CHENNAI · SAMPLE LISTINGS</div>
  <h1 style="margin: 8px 0 0 0; font-size: 34px; line-height: 40px; font-weight: 600; letter-spacing: -0.03em">Chennai's startups, one intro away.</h1>
  <p style="margin: 8px 0 0 0; {t('body', C['text-secondary'])}">Every pin is a real team nearby. Ask someone you both know to introduce you.</p>
  <div style="margin-top: 16px; position: relative"><label for="wq" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Search startups</label>
    <span style="position: absolute; left: 12px; top: 12px; color: {C['text-secondary']}">{icon('search', 20)}</span>
    <input id="wq" placeholder="Search startups, sectors, areas" autocomplete="off" style="width: 100%; box-sizing: border-box; height: 44px; padding: 0 12px 0 40px; border: 1px solid {C['border']}; border-radius: 12px; background: {C['surface']}; color: {C['text']}; font-size: 15px; outline: none"></div>
  <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap">{chip('Hiring', True)}{chip('On Circuit', False, 'vouch')}{chip('Agritech')}{chip('Edtech')}</div>
  <div style="margin-top: 12px; display: flex; flex-direction: column; gap: 2px">{''.join(rows)}</div></aside>"""
    card = f"""<div style="position: absolute; left: 24px; bottom: 24px; width: 340px; max-width: calc(100% - 48px); box-sizing: border-box; padding: 8px; border-radius: {RADIUS['lg']}px; background: {C['surface']}; border: 1px solid {C['border']}; box-shadow: 0 20px 48px rgba(0,0,0,0.5)">
  <div style="position: relative; height: 120px; border-radius: {RADIUS['md']}px; overflow: hidden"><img src="{COVERS['log']}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block"></div>
  <div style="display: flex; gap: 12px; align-items: center; padding: 12px 6px 6px 6px">{startup_logo('tatvagrid', 44)}<span style="flex: 1"><span style="display: block; {t('headline')}">Tatvagrid</span><span style="display: block; {t('subhead', C['text-secondary'])}">Agritech · Guindy · hiring 2</span></span></div>
  <div style="padding: 6px">{button('Join to get introduced', 'primary', '#join', full=True, icon_name='intro', extra='font-size: 15px;')}</div></div>"""
    body = f"""<header style="height: 64px; padding: 0 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid {C['border']}">
  <a href="#home" aria-label="Circuit home">{logo_lockup(24, 20)}</a>
  <nav aria-label="Main" style="display: flex; gap: 24px; flex-wrap: wrap; {t('callout', C['text-secondary'])}"><a href="#map" aria-current="page" style="color: {C['text']}">Map</a><a href="#how">How intros work</a><a href="#campus">For campuses</a></nav>
  {button('Join the beta', 'primary', '#join', small=True)}</header>
<div style="display: flex; flex-wrap: wrap; min-height: 836px">
  {panel}
  <div style="flex: 999 1 480px; min-width: 0; min-height: 480px; position: relative">
    <div style="position: absolute; inset: 0">{chennai_map('200 250 900 760', 'xMidYMid slice', 'tatvagrid', None)}</div>
    {card}
    <p style="position: absolute; right: 12px; bottom: 8px; margin: 0; {t('caption', C['text-secondary'])} font-weight: 400">Stylised preview · production map data © OpenStreetMap contributors</p></div>
</div>"""
    return body


def build(out):
    os.makedirs(os.path.join(out, "v5"), exist_ok=True)
    for fname, (title, fn) in S.items():
        with open(os.path.join(out, "v5", fname), "w") as f:
            f.write(page(title, fn()))
    with open(os.path.join(out, "v5", "Foundations.dc.html"), "w") as f:
        f.write(page("Foundations", foundations(), 1440, 2600))
    with open(os.path.join(out, "v5", "MapWeb.dc.html"), "w") as f:
        f.write(page("Chennai startup map", map_web(), 1440, 900, fluid=True))
    return list(S) + ["Foundations.dc.html", "MapWeb.dc.html"]


if __name__ == "__main__":
    names = build(sys.argv[1] if len(sys.argv) > 1 else "out")
    print(len(names), "files:", ", ".join(names))
