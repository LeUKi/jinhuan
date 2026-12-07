"""在本地浏览器验证通知引导、权限恢复及已关闭菜单的生命周期。"""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


PUBLIC = Path(__file__).resolve().parents[1] / "public"
HTML = """<!doctype html><meta charset="utf-8"><main></main><aside></aside>
<script type="module">
import {devicePushNudge, devicePushMenu} from '/device-push.js'
let sub = null, permission = 'default'
const changes = new EventTarget()
window.writes = []
window.setPermission = p => { permission = p; if (p === 'denied') sub = null; changes.dispatchEvent(new Event('change')) }
Object.defineProperty(window, 'Notification', {value: {
  get permission() { return permission },
  async requestPermission() {
    if (window.mode === 'prompt-error') throw new DOMException('private error detail', 'NotAllowedError')
    return permission = window.mode === 'denied' ? 'denied' : 'granted'
  },
}})
Object.defineProperty(navigator, 'permissions', {value: {query: async () => changes}})
Object.defineProperty(window, 'PushManager', {value: class {}})
const reg = {getNotifications: async () => [], pushManager: {
  getSubscription: async () => sub,
  async subscribe() {
    if (window.mode === 'abort') throw new DOMException('private error detail', 'AbortError')
    sub = {endpoint: window.mode === 'invalid' ? 'https://fixture.invalid/sub' : 'https://fcm.googleapis.com/fcm/send/fixture',
      toJSON() {return {endpoint: this.endpoint}}, async unsubscribe() {sub = null; return true}}
    return sub
  },
}}
Object.defineProperty(navigator, 'serviceWorker', {value: {register: async () => reg, ready: Promise.resolve(reg)}})
const api = async (path, options) => {
  if (path === '/push/config') return {available: true, public_key: 'BA'}
  if (path === '/push/status') return {enabled: !!sub, scope: 0, failed: false}
  if (path === '/push/subscription') {window.writes.push(options); return {ok:true}}
  throw Error('unexpected request')
}
const h = (tag, attrs, ...children) => {
  const el = document.createElement(tag)
  for (const [k,v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v
    else if (k in el) el[k] = v
    else el.setAttribute(k, v)
  }
  el.append(...children);return el
}
const props = {api,h,userId:101}
window.nudge = () => document.querySelector('main').replaceChildren(devicePushNudge(props))
window.menu = () => document.querySelector('aside').replaceChildren(devicePushMenu(props))
window.removeMenu = () => {
  const node = document.querySelector('aside section')
  document.querySelector('aside').replaceChildren()
  window.detachedRenders = 0
  new MutationObserver(() => window.detachedRenders++).observe(node,{subtree:true,childList:true})
}
window.nudge()
</script>"""


def test(browser, mode, user_agent=None):
    page = browser.new_page(user_agent=user_agent)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def route(request):
        path = urlsplit(request.request.url).path
        if path == "/":
            request.fulfill(body=HTML, content_type="text/html")
        elif path in ("/device-push.js", "/resource-memory.js", "/chat-scroll-anchor.js"):
            request.fulfill(body=(PUBLIC / path[1:]).read_bytes(), content_type="text/javascript")
        else:
            request.abort()

    page.route("**/*", route)
    page.goto("http://127.0.0.1/")
    nudge = page.locator("main")
    page.evaluate("mode => { window.mode = mode; menu() }", mode)
    expect(page.locator("aside")).to_contain_text("未开启")
    page.evaluate("removeMenu()")
    nudge.get_by_role("button", name="开启通知", exact=True).click()
    if mode == "denied":
        expect(nudge).to_contain_text("浏览器已阻止通知")
        page.evaluate("nudge()")
        expect(nudge).to_contain_text("浏览器已阻止通知")
        page.evaluate("setPermission('granted')")
        retry = "完成开启"
    elif mode == "prompt-error":
        expect(nudge).to_contain_text("浏览器未能完成授权")
        assert "private error detail" not in nudge.inner_text()
        retry = "再试一次"
    else:
        expect(nudge).to_contain_text("未能开启设备通知")
        expect(nudge).to_contain_text("推送")
        if user_agent:
            expect(nudge).to_contain_text("更新 Edge" if "EdgA" in user_agent else "系统中此浏览器的通知权限")
        assert "private error detail" not in nudge.inner_text()
        page.evaluate("nudge()")
        expect(nudge).to_contain_text("未能开启设备通知")
        retry = "再试一次"
    assert page.evaluate("writes.length") == 0
    assert page.evaluate("detachedRenders") == 0
    page.evaluate("window.mode = 'ok'")
    nudge.get_by_role("button", name=retry).click()
    expect(nudge).to_contain_text("已开启")
    assert page.evaluate("writes.length") == 1
    page.evaluate("menu()")
    expect(page.locator("aside")).to_contain_text("已开启")
    page.evaluate("setPermission('denied')")
    expect(page.locator("aside")).to_contain_text("浏览器已阻止")
    expect(page.locator("main")).not_to_contain_text("已开启")
    page.evaluate("setPermission('granted')")
    expect(page.locator("aside").get_by_role("button", name="完成开启")).to_be_visible()
    assert page.evaluate("writes.length") == 1
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--channel", help="使用本机已安装的 Chromium 渠道")
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.channel)
        try:
            for case, agent in (("invalid", "Mozilla/5.0 (Linux; Android) EdgA/130"),
                                ("abort", "Mozilla/5.0 (Linux; Android) Chrome/130"),
                                ("denied", None), ("prompt-error", None)):
                test(browser, case, agent)
                print(case, "passed")
        finally:
            browser.close()
