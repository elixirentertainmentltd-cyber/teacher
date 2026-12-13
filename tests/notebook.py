"""Read-only Next.js smoke test. Run with Python Playwright and a local server."""
import os
from playwright.sync_api import sync_playwright, expect


def check(page, base):
    page.goto(base)
    expect(page.locator(".teachrex img")).to_be_visible()
    assert page.locator(".teachrex img").evaluate("img => img.naturalWidth > 0")
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        if width < 850:
            page.get_by_role("button",name="Open menu").click()
            expect(page.locator(".site-nav")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator(".site-nav")).to_be_hidden()

    page.get_by_role("searchbox").fill("Maths")
    page.get_by_role("searchbox").press("Enter")
    page.wait_for_url("**/resources?q=Maths")
    expect(page.get_by_role("searchbox")).to_have_value("Maths")
    page.locator(".filter-clear").click()
    expect(page.get_by_role("searchbox")).to_have_value("")
    page.wait_for_url(base + "/resources")
    for i in range(1,5):
        page.goto(base)
        page.locator(".stage-card").nth(i-1).click()
        page.wait_for_url("**/resources?stage=KS"+str(i))
        stages = page.locator(".library-selects select").first
        if stages.locator("option").count()>1:
            expect(stages).to_have_value("KS"+str(i))
            for card in page.locator(".resource-card").all():
                expect(card.locator(".resource-footer")).to_contain_text("KS"+str(i))
    page.get_by_role("link",name="Worksheets",exact=True).click()
    page.wait_for_url("**/resources?type=printable")
    if page.locator("option[value='Classroom Worksheets']").count():
        expect(page.locator(".library-selects select").nth(3)).to_have_value("Classroom Worksheets")

    page.goto(base + "/tools")
    page.get_by_text("Start timer",exact=True).click()
    expect(page.locator(".timer-display")).to_have_text("04:59")
    page.get_by_text("Pause timer",exact=True).click()
    page.get_by_text("Reset",exact=True).click()
    expect(page.locator(".timer-display")).to_have_text("05:00")
    page.locator("#pupil-names").fill("Sample")
    page.get_by_text("Pick a name",exact=True).click()
    expect(page.locator(".picked-name strong")).to_have_text("Sample")
    page.locator(".case").click()
    page.get_by_text("Practice",exact=True).click()
    page.locator("#wd-stage").select_option("KS1")
    page.locator(".wd-hint").click()
    expect(page.locator(".wd-extra")).to_be_visible()
    page.locator(".wd-key").first.click()
    expect(page.locator(".wd-cell.is-typed")).to_have_count(1)
    page.goto(base + "/tools/calm-critters")
    page.locator(".cc-preview-link").click()
    expect(page.locator(".cc-demo-controls")).to_be_visible()
    page.locator(".cc-world-picker").click()
    expect(page.locator(".cc-world-menu")).to_be_visible()
    page.locator(".cc-world-menu button").last.click()
    expect(page.locator(".cc-world-menu")).to_be_hidden()


if __name__=="__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        tab = browser.new_page(reduced_motion="reduce")
        errors = []
        tab.on("pageerror",lambda error:errors.append(str(error)))
        check(tab, os.getenv("TEST_ORIGIN","http://localhost:3000").rstrip("/"))
        assert not errors, errors
        browser.close()
        print("Passed navigation, library, classroom tools and both activities.")
