#!/usr/bin/env python3
"""Run with:  python3 /mnt/skills/plugins/webapp-testing/scripts/with_server.py --server "npx vite --port 5173 --host 127.0.0.1" --port 5173 -- python3 tests/e2e/test_app.py
See harness.py for exactly what is mocked."""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from harness import *  # noqa: F401,F403,E402
from playwright.sync_api import sync_playwright  # noqa: E402

R = Results()
ERRORS = []
ALL_IDS = ["fireworks", "particle-text", "blossom", "dreamwave-galaxy", "ascii-christmas", "particle-heart"]


def ctx_page(browser, mock, w=1440, h=900, **ctx_kw):
    ctx = browser.new_context(viewport={"width": w, "height": h}, **ctx_kw)
    install(ctx, mock)
    page = ctx.new_page()
    errs = []
    watch(page, errs)
    ERRORS.append(errs)
    return ctx, page, errs


def intersects(a, b):
    return not (a["x"] + a["width"] <= b["x"] or b["x"] + b["width"] <= a["x"] or a["y"] + a["height"] <= b["y"] or b["y"] + b["height"] <= a["y"])


def section(t):
    print(f"\n== {t}")


def ads_create_page(browser):
    section("Ads: greeting creation page")
    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m, 1440, 900)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(2500)
    frames = ad_frames(pg)
    sizes = [(w, h) for w, h, _ in frames]
    R.check("desktop: left 300x250, right 160x600 and mid-form 320x50 render", sizes == [(160, 600), (300, 250), (320, 50)], str(frames))
    keys = {(w, h): k for w, h, k in frames}
    R.check("desktop: each unit shows ITS OWN key (no atOptions cross-talk)", keys.get((300, 250)) == AD_KEYS["300x250"] and keys.get((160, 600)) == AD_KEYS["160x600"] and keys.get((320, 50)) == AD_KEYS["320x50"], str(keys))
    R.check("desktop: mid-form 320x50 slot renders inside the form", pg.query_selector("[data-ad-slot='formMiddle320x50']") is not None)
    R.check("desktop: 'Advertisement' label is outside each creative", pg.locator("[data-ad-slot] >> text=Advertisement").count() == 3)
    first_ad = next((i for i, e in enumerate(m.events) if e.startswith("ad:")), None)
    first_rpc = m.events.index("rpc:get_ad_free_status") if "rpc:get_ad_free_status" in m.events else None
    R.check("entitlement is checked BEFORE any ad request", first_rpc is not None and first_ad is not None and first_rpc < first_ad, str(m.events[:6]))
    form = pg.locator("form").bounding_box()
    asides = [pg.locator(f"aside[aria-label='Advertisement, {s}']").bounding_box() for s in ("left", "right")]
    R.check("desktop: ad rails never overlap the form", all(a and not intersects(a, form) for a in asides), f"{asides} vs {form}")
    R.check("desktop: no horizontal overflow", no_hscroll(pg))
    sticky = pg.evaluate("""() => [...document.querySelectorAll("iframe[title^='Advertisement']")].some(f => { let e=f; while(e){ const p=getComputedStyle(e).position; if(p==='fixed'||p==='sticky') return true; e=e.parentElement;} return false; })""")
    R.check("ads are not sticky/fixed/floating", sticky is False)
    pg.screenshot(path="/home/claude/shots/e2e_create_desktop.png", full_page=True)
    ctx.close()

    ctx, pg, errs = ctx_page(browser, Mock(tokens=500), 375, 812)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(2500)
    frames = ad_frames(pg)
    R.check("mobile: only the 320x50 unit renders, with its own key", [(w, h) for w, h, _ in frames] == [(320, 50)] and frames[0][2] == AD_KEYS["320x50"], str(frames))
    R.check("mobile: desktop sidebars are not rendered/squeezed in", pg.query_selector("aside[aria-label^='Advertisement'] iframe") is None)
    ad = pg.locator("iframe[title^='Advertisement']").bounding_box()
    controls = pg.locator("form input:visible, form textarea:visible, form button:visible").evaluate_all("els => els.map(e => { const r = e.getBoundingClientRect(); return {x:r.x,y:r.y+window.scrollY,width:r.width,height:r.height}; })")
    ad_abs = {**ad, "y": ad["y"] + pg.evaluate("window.scrollY")}
    R.check("mobile: ad does not cover any input/button/upload control", not any(intersects(ad_abs, c) for c in controls))
    R.check("mobile: no horizontal overflow", no_hscroll(pg))
    pg.screenshot(path="/home/claude/shots/e2e_create_mobile.png", full_page=True)
    ctx.close()


def ads_entitlement(browser):
    section("Ads: entitlement gate")
    # active ad-free => nothing at all in the DOM, nothing requested
    m = Mock(adfree_active=True)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(3500)
    R.check("ad-free: status RPC was consulted", "rpc:get_ad_free_status" in m.events)
    R.check("ad-free: zero ad iframes in DOM", pg.locator("iframe").count() == 0)
    R.check("ad-free: zero ad containers or reserved boxes in DOM", pg.locator("[data-ad-slot], [data-ad-reserved]").count() == 0)
    R.check("ad-free: provider was never contacted", m.ad_requests == [], str(m.ad_requests))
    R.check("ad-free: not merely hidden - no script nodes reference the provider", pg.evaluate("[...document.scripts].every(s => !(s.src||'').includes('bicea'))"))
    ctx.close()

    # expired / inactive => ads resume
    m = Mock(adfree_active=False)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(2500)
    R.check("expired entitlement: ads are shown again", len(ad_frames(pg)) == 3)
    ctx.close()

    # verification failure must NOT grant ad-free
    m = Mock(adfree_active=True, adfree_rpc_fails=True)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(2500)
    R.check("entitlement check fails -> ads still shown (no unearned ad-free)", len(ad_frames(pg)) == 2)
    ctx.close()

    # viewer is signed out: creator's entitlement must not remove ads; no status call without a session
    m = Mock(signed_in=False, adfree_active=True, greetings={"ABC123": row()})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    pg.wait_for_timeout(2500)
    R.check("signed-out recipient sees ads even if the creator is ad-free", len(ad_frames(pg)) == 2)
    R.check("signed-out viewer: no entitlement RPC is made", "rpc:get_ad_free_status" not in m.events)
    ctx.close()

    # blocked provider must not break the greeting
    m = Mock(signed_in=False, provider_blocked=True, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    drive_to_letter_continue(pg)
    pg.wait_for_timeout(2500)
    R.check("blocked ad provider: greeting flow still works end-to-end", pg.locator("button:has-text('Continue')").is_visible())
    R.check("blocked ad provider: failed slots collapse", pg.locator("[data-ad-slot]").count() == 0, str(pg.locator("[data-ad-slot]").count()))
    R.check("blocked ad provider: no uncaught page errors", not [e for e in errs if e[0] == "pageerror"], str(errs))
    ctx.close()


def viewer_layout_and_flow(browser):
    section("Shared greeting pages: /g/:shortCode")
    m = Mock(signed_in=False, greetings={"ABC123": row()})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    pg.wait_for_timeout(2500)
    frames = ad_frames(pg)
    R.check("/g desktop: left 300x250 + right 160x600", [(w, h) for w, h, _ in frames] == [(160, 600), (300, 250)], str(frames))
    center = pg.evaluate("(() => { const r = document.querySelector(\"aside[aria-label='Advertisement, right']\").previousElementSibling.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })()")
    ads = [pg.locator(f"aside[aria-label='Advertisement, {s}'] iframe").bounding_box() for s in ("left", "right")]
    R.check("/g desktop: greeting column does not intersect either ad", all(not intersects(a, center) for a in ads), f"{ads} {center}")
    R.check("/g desktop: no ads inside the greeting column", pg.locator("div.min-w-0 iframe[title^='Advertisement']").count() == 0)
    R.check("/g desktop: no horizontal overflow", no_hscroll(pg))
    ctx.close()

    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False, greetings={"ABC123": row()}), 390, 844)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    pg.wait_for_timeout(2000)
    R.check("/g mobile: sidebars hidden, greeting never covered", pg.locator("iframe[title^='Advertisement']").count() == 0)
    R.check("/g mobile: no horizontal overflow", no_hscroll(pg))
    ctx.close()

    section("Greeting flow with each animation")
    for aid in ALL_IDS:
        m = Mock(signed_in=False, greetings={"ABC123": row(animation_id=aid)})
        ctx, pg, errs = ctx_page(browser, m)
        pg.goto(BASE + "/g/ABC123")
        drive_to_letter_continue(pg)
        pg.click("button:has-text('Continue')")
        pg.wait_for_selector("[data-testid='greeting-animation-stage']", timeout=10000)
        pg.wait_for_selector(f"[data-animation='{aid}'] canvas", timeout=10000)
        pg.wait_for_timeout(1800)
        painted = pg.evaluate(f"""() => {{ const c=document.querySelector("[data-animation='{aid}'] canvas"); const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; for(let i=3;i<d.length;i+=4*7) if(d[i]>0) return true; return false; }}""")
        R.check(f"[{aid}] renders on /g and paints pixels", painted)
        R.check(f"[{aid}] controls present (Replay / Pause / Open final card)", all(pg.locator(f"[data-testid='greeting-animation-stage'] button:has-text('{t}')").count() >= 1 for t in ("Replay", "Pause", "Open final card")))
        ad_in_stage = pg.locator("[data-testid='greeting-animation-stage'] iframe[title^='Advertisement']").count()
        R.check(f"[{aid}] no ad inside/over the animation", ad_in_stage == 0)
        pg.click("button:has-text('Open final card')")
        pg.wait_for_selector("[data-testid='greeting-animation-stage']", state="detached", timeout=8000)
        R.check(f"[{aid}] continues to the final card without errors", not [e for e in errs if e[0] == "pageerror"], str(errs))
        if aid == "fireworks":
            pg.screenshot(path="/home/claude/shots/e2e_final_card.png")
        ctx.close()

    section("Legacy / tampered animation ids")
    for label, val in (("legacy greeting (no animation_id)", None), ("tampered id", "../../evil"), ("unknown id", "disco-2000")):
        m = Mock(signed_in=False, greetings={"ABC123": row(animation_id=val)})
        ctx, pg, errs = ctx_page(browser, m)
        pg.goto(BASE + "/g/ABC123")
        drive_to_letter_continue(pg)
        pg.click("button:has-text('Continue')")
        pg.wait_for_timeout(2500)
        R.check(f"{label}: skips the animation stage (previous design)", pg.query_selector("[data-testid='greeting-animation-stage']") is None)
        R.check(f"{label}: no page errors", not [e for e in errs if e[0] == "pageerror"], str(errs))
        ctx.close()



def legacy_view_route(browser):
    section("Legacy route: /view/:id now redirects to /g/:id")
    m = Mock(signed_in=False, greetings={"ABC123": row()})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/view/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    R.check("/view/:id redirects to the real shared page", pg.url.endswith("/g/ABC123"), pg.url)
    R.check("/view/:id: greeting loads through the server and shows ad rails", len(ad_frames(pg)) == 2)
    R.check("/view/:id redirect: no page errors", not [e for e in errs if e[0] == "pageerror"], str(errs))
    ctx.close()
    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False))
    pg.goto(BASE + "/diagnostic")
    pg.wait_for_timeout(2500)
    R.check("/diagnostic is gone (falls through to the not-found page)", pg.locator("text=Configuration Check").count() == 0 and pg.locator("text=Setup Required").count() == 0)
    ctx.close()
    # intro: shown once per session, never for recipients
    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False))
    pg.goto(BASE + "/")
    R.check("landing: branded intro still shows on the first visit", pg.locator("text=Loading with love").count() >= 1)
    pg.wait_for_timeout(2600)
    pg.goto(BASE + "/about")
    pg.wait_for_timeout(300)
    R.check("intro does NOT repeat later in the same session", pg.locator("text=Loading with love").count() == 0)
    ctx.close()
    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False, greetings={"ABC123": row()}))
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_timeout(400)
    R.check("recipients opening a shared greeting never wait for the intro", pg.locator("text=Loading with love").count() == 0)
    ctx.close()


def gallery_tests(browser):
    section("Animation Gallery + previews")
    m = Mock(signed_in=True)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/animations")
    pg.wait_for_selector("[data-testid='animation-gallery']", timeout=20000)
    pg.wait_for_timeout(2500)
    cards = pg.locator("[data-animation-card]")
    R.check("gallery shows exactly six cards", cards.count() == 6)
    R.check("each card has title, description, occasions, Preview and Select", all(
        cards.nth(i).locator("h3").count() == 1 and cards.nth(i).locator("p").count() >= 1 and cards.nth(i).locator("ul li").count() >= 1
        and cards.nth(i).locator("button:has-text('Preview')").count() == 1 and cards.nth(i).locator("button:has-text('Select')").count() == 1 for i in range(6)))
    R.check("no heavy animation runs in the gallery itself (0 canvases)", pg.locator("canvas").count() == 0)
    R.check("no ads on the gallery page", pg.locator("iframe").count() == 0)
    titles = {"fireworks": "Fireworks", "particle-text": "Morphing Particles", "blossom": "Interactive Blossom",
              "dreamwave-galaxy": "Dreamwave Galaxy", "ascii-christmas": "ASCII Christmas Tree", "particle-heart": "Particle Light Heart"}
    for aid, name in titles.items():
        pg.get_by_role("button", name=f"Preview {name}").click()
        pg.wait_for_selector(f"[data-animation='{aid}'] canvas", timeout=10000)
        n_canvas = pg.locator("canvas").count()
        txt = pg.locator("[role='dialog']").inner_text()
        R.check(f"[{aid}] preview runs alone (1 canvas) and is labelled as sample data", n_canvas == 1 and "Sample preview" in txt and "Alex" in txt and "Sam" in txt, f"canvases={n_canvas}")
        if aid == "fireworks":
            pg.get_by_role("button", name="Pause").click()
            R.check("Pause toggles to Resume (aria-pressed)", pg.get_by_role("button", name="Resume").get_attribute("aria-pressed") == "true")
            pg.get_by_role("button", name="Resume").click()
            pg.get_by_role("button", name="Replay").click()
            R.check("Replay keeps exactly one canvas and no errors", pg.locator("canvas").count() == 1)
            pg.keyboard.press("Escape")
            pg.wait_for_selector("[role='dialog']", state="detached", timeout=5000)
            R.check("Escape closes the preview (keyboard accessible)", pg.locator("canvas").count() == 0)
        else:
            pg.get_by_role("button", name="Close preview").click()
            pg.wait_for_selector("[role='dialog']", state="detached", timeout=5000)
            R.check(f"[{aid}] Close unmounts the animation (0 canvases)", pg.locator("canvas").count() == 0)
    R.check("previews made NO database writes", m.writes == [], str(m.writes))
    R.check("previews spent NO tokens / called no RPC", not [r for r in m.rpc if r[0] in ("deduct_tokens_secure", "redeem_ad_free")], str(m.rpc))

    # selection persistence
    pg.get_by_role("button", name="Select Interactive Blossom").click()
    sel = pg.locator("[data-animation-card='blossom']").get_attribute("data-selected")
    R.check("Select shows a clear selected state", sel == "true" and pg.locator("[data-animation-card='blossom'] >> text=Selected").count() >= 1)
    R.check("exactly one card is selected", pg.locator("[data-animation-card][data-selected='true']").count() == 1)
    pg.reload()
    pg.wait_for_selector("[data-testid='animation-gallery']", timeout=20000)
    R.check("selection is remembered after reload", pg.locator("[data-animation-card='blossom']").get_attribute("data-selected") == "true")
    R.check("gallery: no uncaught errors", not [e for e in errs if e[0] == "pageerror"], str(errs))
    pg.set_viewport_size({"width": 375, "height": 812})
    pg.wait_for_timeout(500)
    R.check("gallery mobile: no horizontal overflow", no_hscroll(pg))
    pg.get_by_role("button", name="Preview Particle Light Heart").click()
    pg.wait_for_selector("[data-animation='particle-heart'] canvas", timeout=10000)
    pg.wait_for_timeout(1500)
    R.check("preview modal on mobile: no horizontal overflow", no_hscroll(pg))
    pg.screenshot(path="/home/claude/shots/e2e_preview_mobile.png")
    ctx.close()

    # reduced motion: a still frame, no running loop
    ctx, pg, errs = ctx_page(browser, Mock(), reduced_motion="reduce")
    pg.goto(BASE + "/animations")
    pg.wait_for_selector("[data-testid='animation-gallery']", timeout=20000)
    pg.wait_for_timeout(2500)
    pg.get_by_role("button", name="Preview Fireworks").click()
    pg.wait_for_selector("[data-animation='fireworks'] canvas", timeout=10000)
    pg.wait_for_timeout(800)
    snap = "() => { const c=document.querySelector('canvas'); return c.toDataURL().length + ':' + c.toDataURL().slice(-64); }"
    a = pg.evaluate(snap)
    pg.wait_for_timeout(1500)
    b = pg.evaluate(snap)
    R.check("prefers-reduced-motion: canvas is a still frame (does not keep animating)", a == b)
    R.check("prefers-reduced-motion: frame is not blank", pg.evaluate("() => { const c=document.querySelector('canvas'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; for(let i=3;i<d.length;i+=28) if(d[i]>0) return true; return false; }"))
    ctx.close()


def profile_adfree(browser):
    section("Profile: Ad-Free section (token redemption UI)")
    m = Mock(tokens=1000, adfree_configured=False)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/profile")
    pg.wait_for_selector("#adfree-heading", timeout=20000)
    pg.wait_for_timeout(1500)
    R.check("unconfigured: shows 'not available yet' and redeem is disabled", pg.locator("[data-testid='adfree-unavailable']").count() == 1 and pg.get_by_role("button", name="Go ad-free with tokens").is_disabled())
    R.check("unconfigured: no invented price shown", pg.locator("[data-testid='adfree-offer']").count() == 0)
    R.check("shows token balance and 'Ads are shown'", pg.locator("[data-testid='adfree-balance']").inner_text() == "1000" and "Ads are shown" in pg.locator("[data-testid='adfree-status']").inner_text())
    ctx.close()

    m = Mock(tokens=100, adfree_configured=True, adfree_cost=300, adfree_days=7)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/profile")
    pg.wait_for_selector("#adfree-heading", timeout=20000)
    pg.wait_for_timeout(1500)
    R.check("insufficient tokens: button disabled + shortfall explained", pg.get_by_role("button", name="Go ad-free with tokens").is_disabled() and "200 more tokens" in pg.locator("section[aria-labelledby='adfree-heading']").inner_text())
    ctx.close()

    m = Mock(tokens=1000, adfree_configured=True, adfree_cost=300, adfree_days=7, redeem_delay=0.6)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/profile")
    pg.wait_for_selector("#adfree-heading", timeout=20000)
    pg.wait_for_timeout(1500)
    R.check("configured: server-provided cost and duration are displayed", "300 tokens" in pg.locator("[data-testid='adfree-offer']").inner_text() and "7 days" in pg.locator("[data-testid='adfree-offer']").inner_text())
    pg.get_by_role("button", name="Go ad-free with tokens").click()
    dlg = pg.get_by_role("alertdialog")
    R.check("a confirmation appears BEFORE any tokens are spent", dlg.is_visible() and "Spend 300 tokens?" in dlg.inner_text() and not [r for r in m.rpc if r[0] == "redeem_ad_free"])
    R.check("confirmation shows before/after balance (1000 -> 700)", "1000 to 700" in dlg.inner_text())
    pg.get_by_role("button", name="Cancel").click()
    R.check("Cancel spends nothing", not [r for r in m.rpc if r[0] == "redeem_ad_free"] and m.tokens == 1000)
    pg.get_by_role("button", name="Go ad-free with tokens").click()
    confirm = pg.get_by_role("button", name="Spend 300 tokens")
    confirm.dblclick()          # double-click must not double charge
    pg.wait_for_selector("[data-testid='adfree-expiry']", timeout=8000)
    calls = [r for r in m.rpc if r[0] == "redeem_ad_free"]
    R.check("double-click on confirm sends exactly ONE redeem request", len(calls) == 1, str(len(calls)))
    R.check("the request carries only an idempotency key (no cost/duration/user id/expiry)", list(calls[0][1].keys()) == ["p_idempotency_key"] and len(calls[0][1]["p_idempotency_key"]) >= 8, str(calls[0][1]))
    R.check("balance and status update from the server response", pg.locator("[data-testid='adfree-balance']").inner_text() == "700" and "Ad-free active" in pg.locator("[data-testid='adfree-status']").inner_text())
    R.check("expiry date/time is displayed", len(pg.locator("[data-testid='adfree-expiry']").inner_text()) > 8)
    pg.screenshot(path="/home/claude/shots/e2e_profile_adfree.png", full_page=True)
    # after redemption, ads must be gone on a fresh page load
    m.events.clear(); m.ad_requests.clear()
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(3000)
    R.check("after redeeming: create page loads with zero ad iframes and zero provider requests", pg.locator("iframe").count() == 0 and m.ad_requests == [])
    ctx.close()


PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0000003010100c9fe92ef0000000049454e44ae426082")


def fill_and_submit(pg, pick_animation=None, keep_recipient=False):
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.fill("#title", "Happy Birthday!")
    pg.fill("#senderName", "Riya" if keep_recipient else "Sam")
    if not keep_recipient:
        pg.fill("#recipientName", "Alex")
    pg.locator("textarea").first.fill("Wishing you a wonderful day!")
    if pick_animation:
        pg.get_by_role("button", name=f"Select {pick_animation}").click()
    pg.set_input_files("input[type=file][accept='image/*']", {"name": "a.png", "mimeType": "image/png", "buffer": PNG})
    pg.get_by_role("button", name="Select expiry date").click()
    pg.locator("button[name='day']:not([disabled])").last.click()
    pg.get_by_role("button", name="Generate Shareable Link").click()


def create_form_tests(browser):
    section("Create form: animation picker + save payload")
    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(1500)
    R.check("picker shows six animation cards in the form", pg.locator("[data-animation-card]").count() == 6)
    xmas = pg.locator("[data-animation-card='ascii-christmas'] button:has-text('Select')")
    R.check("Christmas-only tree cannot be selected for a Birthday greeting", xmas.is_disabled() and pg.locator("[data-animation-card='ascii-christmas'] >> text=Christmas greetings").count() == 1)
    R.check("previews in the form are free: only read-only lookups, no create/charge/redeem call and no writes",
            not [r for r in m.rpc if r[0] not in ("get_ad_free_status", "get_creation_quota")] and m.writes == [], str([r[0] for r in m.rpc]))
    fill_and_submit(pg, pick_animation="Interactive Blossom")
    pg.wait_for_selector("text=/created successfully|Copy/i", timeout=15000)
    calls = getattr(m, "create_calls", [])
    R.check("saved greeting includes the selected animation_id", len(calls) == 1 and calls[0]["p_greeting"].get("animation_id") == "blossom", str(calls[:1])[:200])
    R.check("creating charges ONCE, via the atomic create_greeting RPC (no separate pre-deduction)", len(calls) == 1 and [r[0] for r in m.rpc].count("deduct_tokens_secure") == 0 and m.tokens == 400, f"tokens={m.tokens}")
    ctx.close()

    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    fill_and_submit(pg)
    pg.wait_for_selector("text=/created successfully|Copy/i", timeout=15000)
    calls = getattr(m, "create_calls", [])
    R.check("no animation chosen -> saved without an animation (legacy design)", len(calls) == 1 and not calls[0]["p_greeting"].get("animation_id"), str(calls[:1])[:200])
    ctx.close()

    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m)
    pg.add_init_script("try{localStorage.setItem('sw-preferred-animation','particle-heart')}catch(e){}")
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#recipientName", timeout=20000)
    pg.wait_for_timeout(800)
    R.check("gallery choice carries into a new greeting as the default", pg.locator("[data-animation-card='particle-heart']").get_attribute("data-selected") == "true")
    ctx.close()


def edit_tests(browser):
    section("Edit: animation changes without losing anything else")
    g = row(id="00000000-0000-4000-8000-0000000000aa", animation_id="fireworks", password="s3cret", music_url=None,
            images=["https://example.test/img1.png"], messages=["First message", "Second message"], final_message="Final words")
    m = Mock(tokens=500, greetings={"ABC123": g})
    ctx, pg, errs = ctx_page(browser, m)
    # edit route loads by id: serve the row for id lookups too
    def by_id(route, request):
        if request.method == "GET" and "id=eq." in request.url and "/rest/v1/greetings" in request.url:
            obj = "object" in request.headers.get("accept", "")
            owner_view = {**{k: v for k, v in g.items() if k != "password"}, "has_password": True}   # the API never returns the password
            return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"}, body=json.dumps(owner_view if obj else [owner_view]))
        return route.fallback()
    ctx.route(re.compile(r"^http://localhost:54321/rest/v1/greetings.*"), by_id)
    pg.goto(BASE + "/dashboard/edit/" + g["id"])
    try:
        pg.wait_for_selector("#recipientName", timeout=20000)
        pg.wait_for_timeout(1500)
        R.check("edit: stored animation is preselected", pg.locator("[data-animation-card='fireworks']").get_attribute("data-selected") == "true")
        R.check("edit: other fields are preserved in the form", pg.input_value("#recipientName") == "Alex" and pg.input_value("#senderName") == "Sam" and pg.input_value("#password") == "")
        R.check("edit: the existing password is NEVER shown (hashed, not readable); field says how to keep it", "Leave blank to keep" in (pg.get_attribute("#password", "placeholder") or ""))
        pg.get_by_role("button", name="Select Particle Light Heart").click()
        pg.get_by_role("button", name="Generate Shareable Link").click()
        pg.wait_for_timeout(2500)
        patches = [w for w in m.writes if w[0] == "PATCH" and "/rest/v1/greetings" in w[1]]
        body = patches[0][2] if patches else {}
        R.check("edit: PATCH sends the new animation_id", body.get("animation_id") == "particle-heart", str(body)[:200])
        R.check("edit: expiry is NOT altered by an animation change", body.get("expires_at", "").startswith("2099-01-01"), str(body.get("expires_at")))
        R.check("edit: recipient, sender, messages preserved; no password column sent",
                body.get("recipient_name") == "Alex" and body.get("sender_name") == "Sam" and "password" not in body and body.get("messages") == ["First message", "Second message"], str(body)[:300])
        R.check("edit: leaving the password blank does NOT touch the stored password", not [r for r in m.rpc if r[0] == "set_greeting_password"], str(m.rpc))
        R.check("edit: animation change does not charge extra tokens", [r[0] for r in m.rpc].count("deduct_tokens_secure") == 0)
    except Exception as e:  # noqa: BLE001
        R.check("edit flow ran", False, repr(e)[:300])
    ctx.close()


def phase1_tests(browser):
    section("PHASE 1: password gate is server-side; protected content never reaches the browser")
    m = Mock(signed_in=False, greetings={"ABC123": row(password="open-sesame", messages=["TOP-SECRET-MESSAGE"], recipient_name="Zoltan")})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("input[type=password]", timeout=20000)
    html = pg.content()
    R.check("locked: the page shows ONLY the password screen (no envelope/names)", pg.locator("text=Tap to open").count() == 0)
    R.check("locked: recipient name and message are NOT in the page", "Zoltan" not in html and "TOP-SECRET-MESSAGE" not in html)
    R.check("locked: no server response contained the content or the password", not any(("TOP-SECRET-MESSAGE" in t or "open-sesame" in t) for t in m.responses_text))
    pg.fill("input[type=password]", "wrong-one")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=Incorrect password", timeout=8000)
    R.check("wrong password: error shown and still no content", "TOP-SECRET-MESSAGE" not in pg.content() and "Zoltan" not in pg.content())
    pg.fill("input[type=password]", "open-sesame")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=Tap to open", timeout=10000)
    R.check("correct password: server returns the content and the greeting starts", True)
    R.check("the password never appeared in ANY server response, even after unlocking", not any("open-sesame" in t for t in m.responses_text))
    R.check("unlocked payload has no password / password_hash / user_id keys", not any(('"password"' in t or "password_hash" in t) for t in m.responses_text if "ABC123" in t))
    ctx.close()

    m = Mock(signed_in=False, greetings={"ABC123": row(password="open-sesame")})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("input[type=password]", timeout=20000)
    for _ in range(8):
        pg.fill("input[type=password]", "nope")
        pg.keyboard.press("Enter")
        pg.wait_for_selector("text=Incorrect password", timeout=8000)
        pg.wait_for_timeout(700)
    pg.fill("input[type=password]", "open-sesame")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("text=/Too many incorrect attempts/", timeout=8000)
    R.check("after 8 wrong guesses even the right password is refused with a clear message", pg.locator("text=Tap to open").count() == 0)
    ctx.close()

    section("PHASE 1: failed saves never cost tokens")
    def submit_with(mock, **kw):
        c, p, e = ctx_page(browser, mock)
        p.goto(BASE + "/?occasion=birthday")
        fill_and_submit(p, **kw)
        return c, p, e

    m = Mock(tokens=500, create_fail="boom")
    ctx, pg, errs = submit_with(m)
    pg.wait_for_selector("text=/You were not charged/", timeout=15000)
    R.check("save fails after upload -> clear 'not charged' message", True)
    R.check("save fails -> balance untouched and no separate deduction call", m.tokens == 500 and [r[0] for r in m.rpc].count("deduct_tokens_secure") == 0)
    R.check("save fails -> uploaded files are cleaned up", len(m.storage_deleted) >= 1, str(m.storage_deleted))
    R.check("save fails -> form is usable again (not stuck submitting)", pg.get_by_role("button", name="Generate Shareable Link").is_enabled())
    ctx.close()

    m = Mock(tokens=500, upload_fail=True)
    ctx, pg, errs = submit_with(m)
    pg.wait_for_selector("text=/You were not charged/", timeout=15000)
    R.check("upload fails -> the save/charge RPC is never even called", not getattr(m, "create_calls", []) and m.tokens == 500)
    ctx.close()

    m = Mock(tokens=500, create_taken_first=True)
    ctx, pg, errs = submit_with(m)
    pg.wait_for_selector("text=/created successfully|Copy/i", timeout=15000)
    calls = m.create_calls
    R.check("short-code collision is retried transparently with a NEW code", len(calls) == 2 and calls[0]["p_greeting"]["short_code"] != calls[1]["p_greeting"]["short_code"], str([c["p_greeting"]["short_code"] for c in calls]))
    R.check("collision retry reuses ONE idempotency key and charges ONCE", calls[0]["p_idempotency_key"] == calls[1]["p_idempotency_key"] and m.tokens == 400, f"tokens={m.tokens}")
    ctx.close()

    m = Mock(tokens=500, create_fail="insufficient_tokens")
    ctx, pg, errs = submit_with(m)
    pg.wait_for_selector("text=/token/i >> nth=0", timeout=15000)
    R.check("server says insufficient tokens -> token warning shown, balance untouched", m.tokens == 500 and pg.locator("text=/not charged/i").count() == 0)
    ctx.close()

    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    pg.wait_for_selector("#password", timeout=20000)
    pg.fill("#password", "MY-PLAINTEXT-PW-123")
    pg.fill("#recipientName", "Alex")
    pg.wait_for_timeout(3500)
    stored = pg.evaluate("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))")
    R.check("a typed password is never written to localStorage (drafts)", "MY-PLAINTEXT-PW-123" not in stored)
    ctx.close()

    section("PHASE 1: editing is free")
    g = row(id="00000000-0000-4000-8000-0000000000bb", animation_id=None)
    m = Mock(tokens=500, greetings={"ABC123": g})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/dashboard")
    try:
        pg.wait_for_selector("text=Happy Birthday, Alex!", timeout=20000)
        pg.locator("button[title='Edit']").first.click()
        pg.wait_for_url(re.compile(r"/dashboard/edit/"), timeout=8000)
        R.check("Edit opens the editor immediately (no payment dialog)", pg.locator("[role=dialog]").count() == 0)
        R.check("opening the editor charged NOTHING", m.tokens == 500 and not [r for r in m.rpc if r[0] in ("deduct_tokens_secure", "create_greeting")], str(m.rpc))
        R.check("Dashboard no longer mentions an edit price", "100 tokens" not in pg.content())
    except Exception as e:  # noqa: BLE001
        R.check("dashboard edit flow ran", False, repr(e)[:300])
    ctx.close()


def phase3_tests(browser):
    section("PHASE 3: allowance display, creation hint, blocked state, plans UI")
    # Dashboard card
    g = row(id="00000000-0000-4000-8000-0000000000cc")
    m = Mock(tokens=500, greetings={"ABC123": g})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/dashboard")
    pg.wait_for_selector("[data-testid=creation-allowance]", timeout=20000)
    card = pg.locator("[data-testid=creation-allowance]").inner_text()
    R.check("dashboard shows today's free creations (1 of 1 left)", "1 of 1 left" in pg.locator("[data-testid=allowance-free]").inner_text())
    R.check("dashboard states the 3:00 AM IST reset and the next reset time", "3:00 AM IST" in card and "Next reset" in card and "IST" in pg.locator("[data-testid=allowance-reset]").inner_text())
    R.check("dashboard says editing never uses an allowance or tokens", "Editing a greeting never uses an allowance or tokens" in card)
    R.check("dashboard shows the token wallet separately", pg.locator("[data-testid=allowance-tokens]").inner_text().startswith("500"))
    ctx.close()

    quota_plan = {"server_now": "2026-11-20T10:00:00+00:00", "free": {"limit": 1, "used": 1, "remaining": 0},
                  "plan": {"plan_id": "p1", "name": "Test Plan", "daily_limit": 2, "daily_used": 1, "monthly_limit": 3, "monthly_used": 2, "expires_at": "2026-12-20T00:00:00+00:00", "monthly_resets_at": "2026-12-01T00:00:00+00:00"},
                  "tokens": {"balance": 500, "cost": 100}, "next_source": "plan", "can_create": True, "next_reset_at": "2026-11-20T21:30:00+00:00"}
    m = Mock(tokens=500, greetings={"ABC123": g}, quota=quota_plan)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/dashboard")
    pg.wait_for_selector("[data-testid=creation-allowance]", timeout=20000)
    R.check("exhausted free + active plan: shows 0 free left and the plan's remaining daily/monthly allowance",
            "0 of 1 left" in pg.locator("[data-testid=allowance-free]").inner_text() and "1 left today" in pg.locator("[data-testid=allowance-plan]").inner_text() and "1 left this period" in pg.locator("[data-testid=allowance-plan]").inner_text(), pg.locator("[data-testid=allowance-plan]").inner_text())
    ctx.close()

    # Create form hint per paying source
    for label, quota, expect in (
        ("free", None, "This uses your free daily creation."),
        ("plan", quota_plan, "This uses your Test Plan allowance (2 of 2 today)."),
        ("tokens", {**quota_plan, "plan": None, "next_source": "tokens"}, "This costs 100 tokens (you have 500)."),
    ):
        m = Mock(tokens=500, quota=quota)
        ctx, pg, errs = ctx_page(browser, m)
        pg.goto(BASE + "/?occasion=birthday")
        pg.wait_for_selector("[data-testid=submit-hint]", timeout=20000)
        R.check(f"create form tells the user what it will use ({label})", pg.locator("[data-testid=submit-hint]").inner_text() == expect, pg.locator("[data-testid=submit-hint]").inner_text())
        ctx.close()

    # Blocked: nothing available
    blocked = {"server_now": "2026-11-20T10:00:00+00:00", "free": {"limit": 1, "used": 1, "remaining": 0}, "plan": None,
               "tokens": {"balance": 50, "cost": 100}, "next_source": "none", "can_create": False, "next_reset_at": "2026-11-20T21:30:00+00:00"}
    m = Mock(tokens=50, quota=blocked)
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/?occasion=birthday")
    fill_and_submit(pg)
    pg.wait_for_selector("text=No creations available right now", timeout=15000)
    R.check("blocked: explains the free creation is used and shows the next reset in IST", "3:00 AM IST" in pg.locator("[data-testid=next-reset]").inner_text() or "IST" in pg.locator("[data-testid=next-reset]").inner_text(), pg.locator("[data-testid=next-reset]").inner_text())
    R.check("blocked: reset time is 3:00 AM IST (21:30 UTC) shown as '3:00 AM IST'", "3:00 AM IST" in pg.locator("[data-testid=next-reset]").inner_text())
    R.check("blocked: nothing was uploaded and nothing was consumed", not [w for w in m.writes if w[1].startswith("/storage")] and not getattr(m, "create_calls", []) and m.tokens == 50)
    R.check("blocked: reassures that editing is still free", "Editing your existing greetings is still free" in pg.content())
    ctx.close()

    # Edit page hint
    g2 = row(id="00000000-0000-4000-8000-0000000000dd", animation_id=None)
    m = Mock(tokens=500, greetings={"ABC123": g2})
    ctx, pg, errs = ctx_page(browser, m)
    def by_id(route, request):
        if request.method == "GET" and "id=eq." in request.url and "/rest/v1/greetings" in request.url:
            obj = "object" in request.headers.get("accept", "")
            v = {**{k: val for k, val in g2.items() if k != "password"}, "has_password": False}
            return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"}, body=json.dumps(v if obj else [v]))
        return route.fallback()
    ctx.route(re.compile(r"^http://localhost:54321/rest/v1/greetings.*"), by_id)
    pg.goto(BASE + "/dashboard/edit/" + g2["id"])
    pg.wait_for_selector("[data-testid=submit-hint]", timeout=20000)
    R.check("edit page says editing is free and never queries the creation quota", "Editing is free" in pg.locator("[data-testid=submit-hint]").inner_text() and "rpc:get_creation_quota" not in m.events, str(m.events))
    ctx.close()

    # Plans on the Premium page
    m = Mock(tokens=0, plans=[])
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/premium")
    pg.wait_for_timeout(3500)
    R.check("with no paid plans the section still shows the free plan and no paid cards",
            pg.locator("[data-testid=creation-plans]").count() == 1
            and "Free Plan" in pg.locator("[data-testid=creation-plans]").inner_text()
            and pg.locator("[data-plan-card]").count() == 0)
    ctx.close()

    plan = {"id": "plan-uuid-1", "name": "Test Plan", "description": "For testing", "price_inr": 99, "duration_days": 30, "daily_creations": 2, "monthly_creations": 3, "ad_free_days": 7}
    m = Mock(tokens=0, plans=[plan])
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/premium")
    pg.wait_for_selector("[data-testid=creation-plans]", timeout=20000)
    txt = pg.locator("[data-plan-card]").inner_text()
    R.check("active paid plan shows price, duration, daily plus free allowance, monthly limit and ad-free days",
            all(x in txt for x in ("₹99", "30 days", "3 greetings per day", "Includes your free 1 greeting every day", "3 greetings in 30 days", "7 days completely ad-free")), txt[:200])
    R.check("free plan is listed first and paid plans say existing tokens keep working",
            "Free Plan" in pg.locator("[data-testid=creation-plans]").inner_text()
            and "Existing tokens keep working" in txt)
    pg.on("dialog", lambda d: d.dismiss())
    # The free plan is the centred slide; paid plans sit blurred on the side until the carousel moves.
    pg.get_by_role("button", name="Next plan").click()
    pg.wait_for_timeout(700)
    pg.get_by_role("button", name="Buy Test Plan").click()
    pg.wait_for_timeout(1500)
    calls = [c for c in m.api_calls if c[0].endswith("/create-order")]
    R.check("buying a plan sends ONLY the plan id (no amount) with the user's access token", len(calls) == 1 and calls[0][1].get("planId") == "plan-uuid-1" and "amount" not in calls[0][1] and calls[0][2].startswith("Bearer "), str(calls)[:200])
    ctx.close()

    m = Mock(tokens=0, verify_response={"success": True, "plan": True, "message": "ok"})
    ctx, pg, errs = ctx_page(browser, m)
    pg.goto(BASE + "/premium-success?order_id=order_x")
    pg.wait_for_selector("text=Your plan is now active", timeout=15000)
    R.check("successful plan payment says the plan is active (not 'tokens added')", "tokens have been added" not in pg.content())
    ctx.close()


def phase4_tests(browser):
    section("SEND A GREETING BACK: public page button, signed-out recipient")
    FORBIDDEN = {"user_id", "id", "reply_to_greeting_id", "is_active", "views_count", "owner"}

    def reach_final_card(mock, w=1440, h=900, **kw):
        c, p, e = ctx_page(browser, mock, w, h, **kw)
        p.goto(BASE + "/g/ABC123")
        drive_to_letter_continue(p)
        p.click("button:has-text('Continue')")
        p.wait_for_selector("[data-testid=send-greeting-back]", timeout=45000)
        return c, p, e

    m = Mock(signed_in=False, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = reach_final_card(m)
    btn = pg.get_by_role("button", name="Send a Greeting Back")
    box = btn.bounding_box()
    R.check("the 'Send a Greeting Back' button is visible on the public greeting's final card", btn.is_visible())
    R.check("it is inside the viewport and large enough to tap (>= 44px tall)", box and box["y"] >= 0 and box["y"] + box["height"] <= 900 and box["height"] >= 44, str(box))
    asides = [pg.locator(f"aside[aria-label='Advertisement, {s}']").bounding_box() for s in ("left", "right")]
    R.check("the button never overlaps an advertisement", all(a is None or not intersects(a, box) for a in asides), str(asides))
    imp = [e for e in m.reply_events if e["p_event"] == "impression"]
    R.check("display is tracked: one impression for this greeting, placement 'celebration'", len(imp) == 1 and imp[0]["p_short_code"] == "ABC123" and imp[0]["p_placement"] == "celebration", str(m.reply_events))
    R.check("the tracking payload carries NO personal data (only event, public code, random token, placement)", set(imp[0].keys()) == {"p_event", "p_short_code", "p_visitor", "p_placement"} and len(imp[0]["p_visitor"]) >= 8)
    btn.click()
    pg.wait_for_url(re.compile(r"/reply/ABC123$"), timeout=10000)
    pg.wait_for_selector("h1:has-text('Send a greeting back')", timeout=15000)   # the lazy landing page has rendered
    R.check("click is tracked", any(e["p_event"] == "click" for e in m.reply_events))
    R.check("signed-out recipient lands on a simple page naming the sender", "Send a greeting back to Sam" in pg.locator("h1").inner_text(), pg.locator("h1").inner_text())
    R.check("that page has no advertisements (like the other sign-in pages)", pg.locator("iframe[title^='Advertisement']").count() == 0)
    R.check("nothing was created or charged just by clicking", not getattr(m, "create_calls", []) and m.tokens == 500)
    R.check("the original greeting was never written to", not [w for w in m.writes if "/rest/v1/greetings" in w[1]], str(m.writes))
    R.check("the landing page makes clear no account is needed to VIEW greetings", "never need an account just to view" in pg.content())
    R.check("landing: no horizontal overflow on desktop", no_hscroll(pg))
    pg.get_by_role("button", name="Continue with Google").click()
    pg.wait_for_timeout(1800)
    R.check("'Continue with Google' starts the Google sign-in (provider=google)", len(m.oauth_requests) == 1 and "provider=google" in m.oauth_requests[0], str(m.oauth_requests))
    pg.go_back()
    pg.wait_for_timeout(800)
    R.check("the way back is remembered as /reply/<code> only", pg.evaluate("sessionStorage.getItem('sw-after-auth')") == "/reply/ABC123")
    pg.goto(BASE + "/g/ABC123")
    pg.wait_for_selector("text=Tap to open", timeout=20000)
    R.check("the ORIGINAL greeting link still works exactly as before", True)
    ctx.close()

    section("SEND A GREETING BACK: signed-in recipient, creation flow and quota")
    def to_reply_form(mock):
        c, p, e = reach_final_card(mock)
        p.get_by_role("button", name="Send a Greeting Back").click()
        p.wait_for_selector("#recipientName", timeout=20000)
        return c, p, e

    m = Mock(tokens=500, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = to_reply_form(m)
    R.check("signed-in recipient goes straight into the creation flow (no extra screens)", pg.url.rstrip("/").endswith("5173") or pg.url.endswith("/"), pg.url)
    R.check("the recipient field is pre-filled with the ORIGINAL SENDER's name (already visible to them)", pg.input_value("#recipientName") == "Sam")
    R.check("a banner says this is a reply and that the original is not changed", "sending this greeting back to Sam" in pg.locator("[data-testid=reply-banner]").inner_text() and "original greeting is not changed" in pg.locator("[data-testid=reply-banner]").inner_text())
    R.check("starting the flow is tracked", any(e["p_event"] == "started" for e in m.reply_events))
    fill_and_submit(pg, keep_recipient=True)
    pg.wait_for_selector("[data-testid=reply-share-hint]", timeout=20000)
    calls = getattr(m, "create_calls", [])
    pl = calls[0]["p_greeting"] if calls else {}
    R.check("the new greeting is saved through the normal create_greeting call with reply_to = the PUBLIC code", len(calls) == 1 and pl.get("reply_to") == "ABC123", str(pl)[:200])
    R.check("no ownership/id/internal fields are ever sent by the browser", not (FORBIDDEN & set(pl.keys())), str(sorted(pl.keys())))
    R.check("the existing charge rules applied once (100 tokens, as before)", m.tokens == 400)
    R.check("the success screen tells them to share the link with the original sender (no fake delivery)", "Share this link with Sam" in pg.locator("[data-testid=reply-share-hint]").inner_text() and "does not send it for you" in pg.locator("[data-testid=reply-share-hint]").inner_text())
    R.check("a share link for the NEW greeting is offered (copy / share)", pg.locator("text=/Copy/i").count() >= 1)
    ctx.close()

    blocked = {"server_now": "2026-11-20T10:00:00+00:00", "free": {"limit": 1, "used": 1, "remaining": 0}, "plan": None,
               "tokens": {"balance": 50, "cost": 100}, "next_source": "none", "can_create": False, "next_reset_at": "2026-11-20T21:30:00+00:00"}
    m = Mock(tokens=50, quota=blocked, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = to_reply_form(m)
    fill_and_submit(pg, keep_recipient=True)
    pg.wait_for_selector("text=No creations available right now", timeout=15000)
    R.check("replies obey the SAME allowance rules: out of allowance -> the usual explanation with the 3:00 AM IST reset", "IST" in pg.locator("[data-testid=next-reset]").inner_text())
    R.check("...and nothing is uploaded, created or charged", not getattr(m, "create_calls", []) and not [w for w in m.writes if w[1].startswith("/storage")] and m.tokens == 50)
    ctx.close()

    m = Mock(tokens=500, create_fail="boom", greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = to_reply_form(m)
    fill_and_submit(pg, keep_recipient=True)
    pg.wait_for_selector("text=/You were not charged/", timeout=15000)
    R.check("a failed reply creation says nothing was charged and keeps the form usable", m.tokens == 500 and pg.get_by_role("button", name="Generate Shareable Link").is_enabled() and pg.locator("[data-testid=reply-share-hint]").count() == 0)
    ctx.close()

    m = Mock(tokens=500, create_taken_first=True, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = to_reply_form(m)
    fill_and_submit(pg, keep_recipient=True)
    pg.wait_for_selector("[data-testid=reply-share-hint]", timeout=20000)
    cc = m.create_calls
    R.check("a short-code collision is retried with the SAME reply_to and ONE idempotency key (charged once)", len(cc) == 2 and cc[0]["p_greeting"]["reply_to"] == cc[1]["p_greeting"]["reply_to"] == "ABC123" and cc[0]["p_idempotency_key"] == cc[1]["p_idempotency_key"] and m.tokens == 400, f"tokens={m.tokens}")
    ctx.close()



def phase4b_tests(browser):
    def with_pending(value):
        return "try{sessionStorage.setItem('sw-after-auth', %s)}catch(e){}" % json.dumps(value)
    section("SEND A GREETING BACK: sign-in round trip, thank-you page, bad input")
    m = Mock(tokens=500)
    ctx, pg, errs = ctx_page(browser, m)
    pg.add_init_script(with_pending("/reply/ABC123"))
    pg.goto(BASE + "/")
    pg.wait_for_selector("#recipientName", timeout=25000)
    R.check("after Google sign-in the recipient is resumed into the reply creation flow", pg.locator("[data-testid=reply-banner]").count() == 1)
    ctx.close()
    for bad in ("https://evil.example", "//evil.example", "/dashboard", "/reply/ab", "javascript:alert(1)"):
        ctx, pg, errs = ctx_page(browser, Mock(tokens=500))
        pg.add_init_script(with_pending(bad))
        pg.goto(BASE + "/")
        pg.wait_for_timeout(3500)
        R.check(f"a tampered post-sign-in redirect ({bad}) is ignored (no open redirect)", pg.url.rstrip("/") == BASE.rstrip("/") and pg.locator("#recipientName").count() == 0, pg.url)
        ctx.close()

    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False))
    pg.add_init_script("try{sessionStorage.setItem('sw-reply-context', JSON.stringify({code:'ABC123', occasion:'birthday', senderName:'Sam'}))}catch(e){}")
    pg.goto(BASE + "/thankyou/ABC123")
    pg.wait_for_selector("[data-testid=send-greeting-back]", timeout=20000)
    R.check("the thank-you page now offers the real Send a Greeting Back (it used to just open the homepage)", pg.get_by_role("button", name="Send a Greeting Back").is_visible())
    pg.get_by_role("button", name="Send a Greeting Back").click()
    pg.wait_for_url(re.compile(r"/reply/ABC123$"), timeout=8000)
    pg.wait_for_selector("h1:has-text('Send a greeting back')", timeout=10000)
    R.check("...and it leads to the same reply page", "back to Sam" in pg.locator("h1").inner_text(), pg.locator("h1").inner_text())
    ctx.close()
    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False))
    pg.goto(BASE + "/reply/ABC123")
    pg.wait_for_selector("h1", timeout=15000)
    R.check("without any saved context the page still works and addresses 'your friend'", "your friend" in pg.locator("h1").inner_text())
    for bad in ("ab", "a%20b", "%3Cscript%3E", "waytoolongwaytoolongxx"):
        pg.goto(BASE + "/reply/" + bad)
        pg.wait_for_timeout(1200)
        R.check(f"an invalid reply code ({bad}) is bounced to the homepage", "/reply/" not in pg.url, pg.url)
    ctx.close()



def phase4c_tests(browser):
    def reach_final_card(mock, w=1440, h=900, **kw):
        c, p, e = ctx_page(browser, mock, w, h, **kw)
        p.goto(BASE + "/g/ABC123")
        drive_to_letter_continue(p)
        p.click("button:has-text('Continue')")
        p.wait_for_selector("[data-testid=send-greeting-back]", timeout=45000)
        return c, p, e
    section("SEND A GREETING BACK: mobile layout and English-only")
    m = Mock(signed_in=False, greetings={"ABC123": row(animation_id=None)})
    ctx, pg, errs = reach_final_card(m, 375, 812)
    btn = pg.get_by_role("button", name="Send a Greeting Back")
    box = btn.bounding_box()
    R.check("mobile: the button is fully inside the 375px screen and tappable", box and box["x"] >= 0 and box["x"] + box["width"] <= 375 and box["height"] >= 44, str(box))
    R.check("mobile: no horizontal overflow on the final card", no_hscroll(pg))
    pg.screenshot(path="/home/claude/shots/e2e_reply_final_mobile.png")
    btn.click()
    pg.wait_for_url(re.compile(r"/reply/ABC123$"), timeout=10000)
    pg.wait_for_selector("h1:has-text('Send a greeting back')", timeout=15000)
    cta = pg.get_by_role("button", name="Continue with Google").bounding_box()
    R.check("mobile: the landing page fits, with a full-width sign-in button", no_hscroll(pg) and cta and cta["x"] >= 0 and cta["x"] + cta["width"] <= 375 and cta["height"] >= 44, str(cta))
    pg.screenshot(path="/home/claude/shots/e2e_reply_landing_mobile.png")
    body = pg.evaluate("document.body.innerText")
    R.check("English-only: no Tamil script and no language switcher anywhere on the flow", not re.search("[\u0B80-\u0BFF]", body) and pg.evaluate("localStorage.getItem('language')") is None)
    ctx.close()
    ctx, pg, errs = ctx_page(browser, Mock(signed_in=False))
    pg.goto(BASE + "/reply/ABC123"); pg.wait_for_selector("h1", timeout=15000)
    pg.screenshot(path="/home/claude/shots/e2e_reply_landing_desktop.png")
    ctx.close()


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        suites = {f.__name__: f for f in (ads_create_page, ads_entitlement, viewer_layout_and_flow, legacy_view_route, gallery_tests, profile_adfree, create_form_tests, edit_tests, phase1_tests, phase3_tests, phase4_tests, phase4b_tests, phase4c_tests)}
        chosen = [suites[n] for n in sys.argv[1:]] or list(suites.values())
        for fn in chosen:
            try:
                fn(b)
            except Exception as e:  # noqa: BLE001
                R.check(f"{fn.__name__} ran to completion", False, repr(e)[:300])
        b.close()
    page_errors = [e for sink in ERRORS for e in sink if e[0] == "pageerror"]
    console_errors = [e for sink in ERRORS for e in sink if e[0] == "console"]
    R.check("no uncaught page errors in the whole run", not page_errors, str(page_errors[:3]))
    R.check("no app console errors in the whole run (sandbox network noise excluded)", not console_errors, str(console_errors[:3]))
    return R.summary()


if __name__ == "__main__":
    sys.exit(main())
