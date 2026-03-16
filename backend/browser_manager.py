from playwright.async_api import async_playwright

playwright_instance = None
browser = None


async def start_browser():
    global playwright_instance, browser

    playwright_instance = await async_playwright().start()

    browser = await playwright_instance.chromium.launch(
        headless=True,
        args=["--disable-dev-shm-usage"]
    )

    print("✅ Persistent browser started")


async def stop_browser():
    global playwright_instance, browser

    if browser:
        await browser.close()

    if playwright_instance:
        await playwright_instance.stop()

    print("🛑 Browser stopped")


async def get_browser():
    return browser
