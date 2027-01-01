"""Smoke test the published HTML at small-phone, tablet and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
catalogue = json.loads((root / "tools/projects.json").read_text(encoding="utf-8"))
paths = ["/"] + ["/" + item["slug"] + "/" for item in catalogue]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=root)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    origin = "http://127.0.0.1:" + str(server.server_port)
    browser = pw.chromium.launch(channel="chrome")
    try:
        page = browser.new_page(reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(str(r.status) + " " + r.url) if r.status >= 400 else None)
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())

        def check(path):
            page.evaluate("document.fonts.ready.then(() => true)")
            problem = page.evaluate("""() => {
              const width=document.documentElement.clientWidth;
              const overlap=Array.from(document.querySelectorAll('h1,h2,.filters,.next,select,textarea,nav,.totals,.readout'))
                .filter(el=>el.getBoundingClientRect().right>width+1 || el.getBoundingClientRect().left< -1)
                .map(el=>el.tagName+' '+el.className);
              return [width,document.documentElement.scrollWidth,overlap];
            }""")
            if problem[0] != problem[1] or problem[2]:
                errors.append(f"{path} layout {problem}")

        for width in (320, 390, 768, 1366):
            page.set_viewport_size({"width":width, "height":824})
            page.emulate_media(color_scheme="dark" if width in (390, 1366) else "light")
            for path in paths:
                page.goto(origin+path)
                check(path)
                if path == "/":
                    page.get_by_role("button", name="List view").click()
                    check("List at "+path)
                    page.get_by_role("button", name="Grid view").click()
                    page.locator(".pulse summary").click()
                    check("Milestones")
                if path == "/archive/":
                    page.locator("#loss").click()
                    assert "No complete peer" in page.locator("#alert").inner_text()
                if path == "/jigrem/pvp/":
                    page.locator("#samples").fill("8 9 8 8 10 27")
                    assert "37.04 fps" in page.locator("#times").inner_text()
            print(f"Checked {len(paths)} pages at {width}px")
            page.goto(origin+"/null-search/studio/")
            page.locator("#cards article").first.wait_for(timeout=4000)
            assert not page.locator("#load").is_visible()
            check("Studio")
            page.locator('[data-tab="map"]').click()
            assert page.locator("#tree button").count()==3
            check("Map")
        fixture=dict(title="Fictional record",year="2000",performer="Sample",state="reviewed",id="sample",source="https://example.org/record",playback="https://example.org/video.mp4",rights="https://example.org/terms",streamApproved=True,expires="2099-01-01T00:00:00Z")
        entries=[fixture,dict(fixture,state="pending"),dict(fixture,id="expired",expires="2000-01-01T00:00:00Z"),dict(fixture,id="record",source="javascript:alert(1)")]
        page.route("**/archive/catalogue.json",lambda route:route.fulfill(json={"version":1,"records":entries}))
        page.goto(origin+"/archive/")
        page.locator("#search-record").wait_for(timeout=4000)
        assert page.locator("#holdings li").count()==2
        assert page.locator("#holdings button").count()==1
        assert page.locator("#holdings video").count()==0
        page.locator("#search-record").fill("expired")
        assert page.locator("#holdings button").count()==0
        page.goto(origin+"/jigsaw/")
        page.wait_for_url(origin+"/jigrem/")
        assert not errors, errors
    finally:
        browser.close()
        server.shutdown()
