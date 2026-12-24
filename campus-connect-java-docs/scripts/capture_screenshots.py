import json
import os
import urllib.request
from playwright.sync_api import sync_playwright

FIG_DIR = os.path.join(os.path.dirname(__file__), "..", "figures")
EVID_DIR = os.path.join(os.path.dirname(__file__), "..", "evidence")
os.makedirs(FIG_DIR, exist_ok=True)
os.makedirs(EVID_DIR, exist_ok=True)

BASE = "http://localhost:8080"


def save_api_evidence():
    with urllib.request.urlopen(f"{BASE}/api/dashboard") as resp:
        data = json.loads(resp.read().decode("utf-8"))
    with open(os.path.join(EVID_DIR, "dashboard_api.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    print("Saved dashboard_api.json")


def click_nav(page, data_page):
    page.locator(f"button[data-page='{data_page}']").click()
    page.wait_for_timeout(450)


def main():
    save_api_evidence()
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 768})
        page = context.new_page()

        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(600)

        # Fig 6.1 Dashboard
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_1_Dashboard.png"))

        # Fig 6.2 Skill Share
        click_nav(page, "skill-posts")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_2_Skill_Share.png"))

        # Fig 6.3 Request Modal (if Send Request button exists)
        req_btns = page.locator("button:has-text('Send Request')")
        if req_btns.count() > 0:
            req_btns.first.click()
            page.wait_for_timeout(300)
            page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_3_Request_Modal.png"))
            cancel = page.locator("#modal-footer button:has-text('Cancel')")
            if cancel.count() > 0:
                cancel.click()
                page.wait_for_timeout(200)

        # Fig 6.4 Find Teammate & Fig 6.5 Team Roster
        click_nav(page, "teams")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_4_Find_Teammate.png"))
        roster_btns = page.locator("button:has-text('Roster')")
        if roster_btns.count() > 0:
            roster_btns.first.click()
            page.wait_for_timeout(400)
            page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_5_Team_Roster.png"))

        # Fig 6.6 Requests (Incoming / Outgoing)
        click_nav(page, "skill-requests")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_6_Requests.png"))

        # Fig 6.7 Sessions
        click_nav(page, "sessions")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_7_Sessions.png"))

        # Fig 6.8 People & Fig 6.11 Validation Error & Fig 6.12 Delete Confirm Dialog
        click_nav(page, "students")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_8_People.png"))

        add_btn = page.locator("button:has-text('Add Student')")
        if add_btn.count() > 0:
            add_btn.click()
            page.wait_for_timeout(250)
            save_btn = page.locator("#modal-footer button:has-text('Create Student')")
            if save_btn.count() > 0:
                save_btn.click()
                page.wait_for_timeout(250)
                page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_11_Validation_Error.png"))
            page.locator("#modal-footer button:has-text('Cancel')").click()
            page.wait_for_timeout(200)

        del_btns = page.locator("button:has-text('Delete')")
        if del_btns.count() > 0:
            del_btns.first.click()
            page.wait_for_timeout(250)
            page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_12_Delete_Confirm_Dialog.png"))
            page.locator("#modal-footer button:has-text('Cancel')").click()
            page.wait_for_timeout(200)

        # Fig 6.9 Lookups
        click_nav(page, "lookups")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_9_Lookups.png"))

        # Fig 6.10 Insights
        click_nav(page, "insights")
        page.screenshot(path=os.path.join(FIG_DIR, "Fig_6_10_Insights.png"))

        browser.close()
        print("Screenshots captured successfully.")


if __name__ == "__main__":
    main()
