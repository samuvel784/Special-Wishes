"""Exercises the app with the Content-Security-Policy ENFORCED (tests/csp/serve.mjs) and fails on any violation.
Both policies now ship enforced in vercel.json.
Backend/provider are mocked (see harness.py), so this proves the policy fits the app's OWN resources and the
mock-provider ad flow. It cannot prove what live Adsterra/Cashfree load at runtime."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import *
from playwright.sync_api import sync_playwright

R = Results()
VIOL = []

def new_page(b, mock, w=1440, h=900):
    ctx = b.new_context(viewport={"width": w, "height": h}); install(ctx, mock); pg = ctx.new_page()
    def on_console(m):
        t = m.text
        if "Content Security Policy" in t or "Refused to" in t:
            VIOL.append((pg.url.split(BASE)[-1] or "/", t[:230]))
    pg.on("console", on_console)
    pg.on("pageerror", lambda e: VIOL.append(("pageerror", str(e)[:200])))
    return ctx, pg

def flow(label, fn):
    before = len(VIOL)
    try:
        fn()
    except Exception as e:  # noqa: BLE001
        R.check(f"{label}: flow ran", False, repr(e)[:200]); return
    new = VIOL[before:]
    R.check(f"{label}: no CSP violations", not new, str(new[:2]))

with sync_playwright() as p:
    b = p.chromium.launch()

    # negative control: the policy really is enforced and the detector really fires
    ctx, pg = new_page(b, Mock(signed_in=False)); pg.goto(BASE + "/"); pg.wait_for_timeout(2500)
    before = len(VIOL)
    pg.evaluate("() => { const s=document.createElement('script'); s.src='https://evil.example/x.js'; document.head.appendChild(s); }")
    pg.evaluate("() => { try { eval('1+1'); } catch(e) {} }")
    pg.wait_for_timeout(500)
    R.check("CONTROL: a script from an unlisted origin IS blocked and detected", len(VIOL) > before, str(VIOL[before:]))
    VIOL.clear(); ctx.close()

    def home():
        c, pg = new_page(b, Mock(signed_in=False)); pg.goto(BASE + "/"); pg.wait_for_timeout(4000); c.close()
    flow("landing page", home)

    def create():
        m = Mock(tokens=500); c, pg = new_page(b, m); pg.goto(BASE + "/?occasion=birthday"); pg.wait_for_selector("#recipientName", timeout=20000); pg.wait_for_timeout(3000)
        frames = ad_frames(pg)
        R.check("ads still render under the enforced CSP (own key in each frame)", [(w, h) for w, h, _ in frames] == [(160, 600), (300, 250), (320, 50)] and all(k for _, _, k in frames), str(frames))
        c.close()
    flow("create form + ads", create)

    def gallery():
        c, pg = new_page(b, Mock()); pg.goto(BASE + "/animations"); pg.wait_for_selector("[data-testid=animation-gallery]", timeout=20000); pg.wait_for_timeout(2500)
        for name in ("Fireworks", "Morphing Particles", "Interactive Blossom", "Dreamwave Galaxy", "ASCII Christmas Tree", "Particle Light Heart"):
            pg.get_by_role("button", name=f"Preview {name}").click(); pg.wait_for_selector("canvas", timeout=10000); pg.wait_for_timeout(900)
            pg.get_by_role("button", name="Close preview").click(); pg.wait_for_selector("[role=dialog]", state="detached")
        c.close()
    flow("six animation previews", gallery)

    def viewer():
        m = Mock(signed_in=False, greetings={"ABC123": row(animation_id="particle-text")}); c, pg = new_page(b, m)
        pg.goto(BASE + "/g/ABC123"); drive_to_letter_continue(pg); pg.click("button:has-text('Continue')")
        pg.wait_for_selector("[data-animation='particle-text'] canvas", timeout=10000); pg.wait_for_timeout(1500)
        R.check("viewer: ads render in rails under the enforced CSP", len(ad_frames(pg)) == 2)
        c.close()
    flow("shared greeting -> animation (incl. ad rails)", viewer)

    def protected():
        m = Mock(signed_in=False, greetings={"ABC123": row(password="pw12345")}); c, pg = new_page(b, m)
        pg.goto(BASE + "/g/ABC123"); pg.wait_for_selector("input[type=password]", timeout=20000)
        pg.fill("input[type=password]", "pw12345"); pg.keyboard.press("Enter"); pg.wait_for_selector("text=Tap to open", timeout=10000); c.close()
    flow("password-protected greeting", protected)

    def profile():
        m = Mock(tokens=1000, adfree_configured=True, adfree_cost=300, adfree_days=7); c, pg = new_page(b, m)
        pg.goto(BASE + "/profile"); pg.wait_for_selector("#adfree-heading", timeout=20000); pg.wait_for_timeout(1200)
        pg.get_by_role("button", name="Go ad-free with tokens").click(); pg.get_by_role("button", name="Spend 300 tokens").click(); pg.wait_for_selector("[data-testid=adfree-expiry]", timeout=8000); c.close()
    flow("profile + ad-free redemption", profile)

    def dashboard():
        m = Mock(tokens=500, greetings={"ABC123": row()}); c, pg = new_page(b, m)
        pg.goto(BASE + "/dashboard"); pg.wait_for_selector("text=Happy Birthday, Alex!", timeout=20000); pg.wait_for_timeout(1000); c.close()
    flow("dashboard", dashboard)
    def reply_pages():
        c, pg = new_page(b, Mock(signed_in=False))
        pg.add_init_script("try{sessionStorage.setItem('sw-reply-context', JSON.stringify({code:'ABC123', occasion:'birthday', senderName:'Sam'}))}catch(e){}")
        pg.goto(BASE + "/reply/ABC123"); pg.wait_for_selector("h1:has-text('Send a greeting back')", timeout=15000)
        pg.goto(BASE + "/thankyou/ABC123"); pg.wait_for_selector("[data-testid=send-greeting-back]", timeout=15000); pg.wait_for_timeout(800); c.close()
    flow("reply landing + thank-you page", reply_pages)
    b.close()
print("\nUnique violations seen:", sorted({v[1][:140] for v in VIOL})[:8])
sys.exit(R.summary())
