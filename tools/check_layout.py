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
            check("Studio")
            page.locator('[data-tab="map"]').click()
            assert page.locator("#tree button").count()==3
            check("Map")
        page.goto(origin+"/jigsaw/")
        page.wait_for_url(origin+"/jigrem/")
        assert not errors, errors
    finally:
        browser.close()
        server.shutdown()
