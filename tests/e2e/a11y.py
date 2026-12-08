"""axe-core audit of key pages. Needs axe-core: AXE_PATH=/path/to/axe.min.js (kept out of the project's dependencies)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import *
from playwright.sync_api import sync_playwright

AXE = os.environ.get("AXE_PATH", "/home/claude/testtools/node_modules/axe-core/axe.min.js")
R = Results()

def audit(page, label):
    page.add_script_tag(path=AXE)
    res = page.evaluate("async () => { const r = await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] }); return r.violations.map(v => ({id:v.id, impact:v.impact, n:v.nodes.length, help:v.help, sample:v.nodes[0].target.join(' ').slice(0,100)})); }")
    serious = [v for v in res if v["impact"] in ("serious", "critical")]
    minor = [v for v in res if v["impact"] not in ("serious", "critical")]
    R.check(f"{label}: no serious/critical axe violations", not serious, json.dumps(serious)[:700])
    for v in minor:
        print(f"      note ({v['impact']}): {v['id']} x{v['n']} - {v['help']} @ {v['sample']}")

with sync_playwright() as p:
    b = p.chromium.launch()
    def page_for(mock, w=1280, h=900):
        ctx = b.new_context(viewport={"width": w, "height": h}); install(ctx, mock); return ctx, ctx.new_page()
    ctx, pg = page_for(Mock()); pg.goto(BASE + "/animations"); pg.wait_for_selector("[data-testid=animation-gallery]"); pg.wait_for_timeout(2600)
    audit(pg, "gallery page")
    pg.get_by_role("button", name="Preview Fireworks").click(); pg.wait_for_selector("[data-animation=fireworks] canvas"); pg.wait_for_timeout(1200)
    audit(pg, "gallery preview dialog (open)")
    pg.keyboard.press("Escape"); pg.get_by_role("button", name="Select Dreamwave Galaxy").click(); pg.wait_for_timeout(300)
    audit(pg, "gallery with a card in the Selected state")
    ctx.close()
    ctx, pg = page_for(Mock()); pg.goto(BASE + "/?occasion=birthday"); pg.wait_for_selector("#recipientName"); pg.wait_for_timeout(2600)
    audit(pg, "create form (with picker and ads)")
    ctx.close()
    ctx, pg = page_for(Mock(tokens=1000, adfree_configured=True, adfree_cost=300, adfree_days=7)); pg.goto(BASE + "/profile"); pg.wait_for_selector("#adfree-heading"); pg.wait_for_timeout(1800)
    audit(pg, "profile page (ad-free section)")
    pg.get_by_role("button", name="Go ad-free with tokens").click(); pg.wait_for_timeout(500)
    audit(pg, "ad-free confirmation dialog")
    ctx.close()
    ctx, pg = page_for(Mock(signed_in=False, greetings={"ABC123": row()})); pg.goto(BASE + "/g/ABC123"); pg.wait_for_selector("text=Tap to open"); pg.wait_for_timeout(2600)
    audit(pg, "shared greeting (envelope, ad rails)")
    ctx.close()
    ctx, pg = page_for(Mock(tokens=500, greetings={"ABC123": row(id="00000000-0000-4000-8000-0000000000cc")})); pg.goto(BASE + "/dashboard"); pg.wait_for_selector("[data-testid=creation-allowance]"); pg.wait_for_timeout(1500)
    audit(pg, "dashboard (creation allowance card)")
    ctx.close()
    plan = {"id": "plan-uuid-1", "name": "Test Plan", "description": "For testing", "price_inr": 99, "duration_days": 30, "daily_creations": 2, "monthly_creations": 3, "ad_free_days": 7}
    ctx, pg = page_for(Mock(tokens=0, plans=[plan])); pg.goto(BASE + "/premium"); pg.wait_for_selector("[data-testid=creation-plans]"); pg.wait_for_timeout(1500)
    audit(pg, "premium page with a creation plan")
    ctx.close()
    ctx, pg = page_for(Mock(signed_in=False)); pg.add_init_script("try{sessionStorage.setItem('sw-reply-context', JSON.stringify({code:'ABC123', occasion:'birthday', senderName:'Sam'}))}catch(e){}")
    pg.goto(BASE + "/reply/ABC123"); pg.wait_for_selector("h1:has-text('Send a greeting back')"); pg.wait_for_timeout(1500)
    audit(pg, "Send a Greeting Back landing page (signed out)")
    ctx.close()
    ctx, pg = page_for(Mock(signed_in=False)); pg.add_init_script("try{sessionStorage.setItem('sw-reply-context', JSON.stringify({code:'ABC123', occasion:'birthday', senderName:'Sam'}))}catch(e){}")
    pg.goto(BASE + "/thankyou/ABC123"); pg.wait_for_selector("[data-testid=send-greeting-back]"); pg.wait_for_timeout(1500)
    audit(pg, "thank-you page with the Send a Greeting Back button")
    ctx.close()
    ctx, pg = page_for(Mock(tokens=500)); pg.goto(BASE + "/reply/ABC123"); pg.wait_for_selector("#recipientName", timeout=25000); pg.wait_for_timeout(1500)
    audit(pg, "reply creation form (banner + prefilled recipient)")
    ctx.close()
    b.close()
sys.exit(R.summary())
