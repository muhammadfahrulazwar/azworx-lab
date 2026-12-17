# SPDX-License-Identifier: Apache-2.0
"""Production browser smoke; run with Python playwright, a Chromium executable and axe-core.
Start a local static server on port 4173 with dist as its root; no deployment.
CHROMIUM_PATH optional (default Playwright Chromium); AXE_PATH required for a11y."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:4173/"
PRESETS = ["circular", "elliptical", "near-parabolic", "unbound", "equal-mass", "radial"]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-gpu"])
    context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = context.new_page()
    page.set_default_timeout(8000)
    errors, remote = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    context.on("request", lambda req: remote.append(req.url) if not req.url.startswith(BASE) else None)
    page.goto(BASE)
    theme = page.get_by_label("Tema tampilan")
    theme.select_option("dark")
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.add_script_tag(path=os.environ["AXE_PATH"])
    def axe(tag):
        result = page.evaluate("async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations")
        assert not result, (tag, [(r["id"], [n["target"] for n in r["nodes"]]) for r in result])
        print("axe", tag, "0 violations")
    axe("home-dark")
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), ("home",width)
    page.get_by_role("link", name="Buka laboratorium orbit").click()
    apply = page.get_by_role("button", name="Terapkan parameter")
    expect(apply).to_be_enabled()
    page.get_by_text("Detail ilmiah & kondisi terapan").click()
    idx = page.get_by_test_id("step-index")
    expect(idx).to_have_text("0")
    def data():
        with page.expect_download() as d:
            page.get_by_role("button", name="Ekspor JSON").click()
        return json.loads(Path(d.value.path()).read_text())
    baseline = data()
    page.get_by_label("Satuan Jarak awal").select_option("km")
    page.get_by_label("Satuan Jarak awal").select_option("m")
    page.get_by_label("Satuan Jarak awal").select_option("AU")
    page.get_by_label("Satuan Kelajuan relatif").select_option("m/s")
    page.get_by_label("Satuan Kelajuan relatif").select_option("km/s")
    apply.click()
    expect(apply).to_be_enabled()
    assert data()["scenario"] == baseline["scenario"], "unit switch changed SI"
    for preset in PRESETS:
        page.locator("#preset").select_option(preset)
        expect(apply).to_be_enabled()
        apply.click()
        expect(apply).to_be_enabled()
        expect(idx).to_have_text("0")
        assert data()["scenario"]["presetId"] == preset
    page.get_by_role("button", name="Langkah").click()
    expect(idx).to_have_text("1")
    page.locator("#massA").fill("not-a-number")
    expect(apply).to_be_disabled()
    assert data()["scenario"]["presetId"] == "radial"
    axe("lab-invalid-dark")
    page.locator("#preset").select_option("circular")
    apply.click()
    expect(apply).to_be_enabled()
    page.get_by_role("button", name="Mulai").click()
    page.get_by_role("button", name="Jeda").wait_for()
    page.wait_for_timeout(300)
    page.locator("#preset").select_option("equal-mass")
    page.once("dialog", lambda dialog: dialog.dismiss())
    apply.click()
    assert data()["scenario"]["presetId"] == "circular"
    page.get_by_role("button", name="Jeda").click()
    expect(page.get_by_role("button", name="Lanjutkan")).to_be_enabled()
    n = int(idx.text_content())
    page.wait_for_timeout(150)
    assert int(idx.text_content()) == n
    page.get_by_role("button", name="Langkah").click()
    expect(idx).to_have_text(str(n+1))
    page.get_by_role("button", name="Ulangi").click()
    expect(idx).to_have_text("0")
    expect(page.locator("#preset")).to_have_value("equal-mass")
    assert data()["scenario"]["presetId"] == "circular"
    page.once("dialog", lambda dialog: dialog.accept())
    page.get_by_role("button", name="Pulihkan default").click()
    expect(apply).to_be_enabled()
    expect(page.locator("#preset")).to_have_value("circular")
    page.get_by_role("button", name="v lingkar").click()
    expect(page.locator("#angle")).to_have_value("90")
    page.get_by_role("button", name="v lepas").click()
    expect(page.locator("#angle")).to_have_value("90")
    apply.click()
    expect(apply).to_be_enabled()
    assert data()["lastSnapshot"]["diagnostics"]["initialCategory"] == "near-parabolic"
    for name in ["Perbesar orbit", "Perkecil orbit", "Pas", "Geser kiri", "Geser kanan", "Geser atas", "Geser bawah", "Perluas tampilan", "Perkecil tampilan"]:
        page.get_by_role("button", name=name, exact=True).click()
    for name in ["Jejak","Prediksi","Kecepatan","Percepatan"]:
        page.get_by_role("checkbox", name=name, exact=True).click()
    for name in ["Asumsi & batas","Eksperimen panduan","Referensi","Persamaan"]:
        page.get_by_role("button", name=name, exact=True).click()
        expect(page.get_by_role("button", name=name, exact=True)).to_have_attribute("aria-pressed","true")
    for mode in ["light","dark"]:
        theme.select_option(mode)
        axe("lab-"+mode)
        for w in [320,375,390,768,1024,1280,1440]:
            page.set_viewport_size({"width":w,"height":900})
            page.wait_for_timeout(50)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (mode,w)
        page.set_viewport_size({"width":844,"height":390})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # System follows OS, and explicit theme persists.
    theme.select_option("system")
    page.emulate_media(color_scheme="light")
    expect(page.locator("html")).to_have_attribute("data-theme","light")
    page.emulate_media(color_scheme="dark")
    expect(page.locator("html")).to_have_attribute("data-theme","dark")
    theme.select_option("light")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme","light")
    expect(apply).to_be_enabled()
    # Offline after bundle and worker load.
    context.set_offline(True)
    page.get_by_role("button", name="Langkah").click()
    expect(page.get_by_role("button", name="Lanjutkan")).to_be_enabled()
    context.set_offline(False)
    # Visibility transition is simulated (no claim of testing real OS background behavior).
    page.get_by_role("button", name="Lanjutkan").click()
    page.get_by_role("button", name="Jeda").wait_for()
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true}); document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.get_by_role("button", name="Lanjutkan")).to_be_enabled()
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false}); document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.get_by_role("button", name="Lanjutkan")).to_be_enabled()
    assert not errors, errors
    assert not remote, remote
    print("PASS: all 6 presets, exact SI units, validation, cancel/restart/default, single step, pause, export, controls, 14 theme/width combinations + landscape, theme, offline; Chromium", browser.version)
    # Isolated worker-construction failure and worker error; recover without altering physics.
    fallback = browser.new_context()
    fallback.add_init_script("window.Worker = class { constructor(){throw new Error('test worker unavailable')} };")
    fp = fallback.new_page()
    fp.goto(BASE+"#lab")
    expect(fp.get_by_role("button",name="Langkah")).to_be_enabled()
    expect(fp.get_by_text("Mode lokal terbatas.",exact=False)).to_be_visible()
    fp.get_by_role("button",name="Langkah").click()
    expect(fp.get_by_role("button",name="Lanjutkan")).to_be_enabled()
    fallback.close()
    crash = browser.new_context()
    crash.add_init_script("const RealWorker=window.Worker;window.Worker=class extends RealWorker {constructor(...args){super(...args);window.testWorker=this;}}")
    cp = crash.new_page()
    cp.goto(BASE+"#lab")
    expect(cp.get_by_role("button",name="Langkah")).to_be_enabled()
    cp.evaluate("window.testWorker.dispatchEvent(new ErrorEvent('error'))")
    expect(cp.get_by_text("Proses simulasi terputus.",exact=False)).to_be_visible()
    expect(cp.get_by_role("button",name="Langkah")).to_be_disabled()
    cp.get_by_role("button",name="Ulangi").click()
    expect(cp.get_by_role("button",name="Langkah")).to_be_enabled()
    crash.close()
    print("PASS: hidden transition, worker-constructor fallback and worker-error restart")
    browser.close()
