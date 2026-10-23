import asyncio, os, sys
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'frames-portrait')
CARDS = [('open', 2.6), ('end', 3.4)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        await pg.goto('file://' + os.path.join(HERE, 'cards-portrait.html'))
        await pg.evaluate('document.fonts.ready')
        await pg.wait_for_timeout(400)
        for cid, dur in CARDS:
            d = os.path.join(OUT, cid); os.makedirs(d, exist_ok=True)
            n = int(round(dur * 24))
            for i in range(n):
                await pg.evaluate(f'window.setCard("{cid}", {i/24}, {dur})')
                await pg.screenshot(path=os.path.join(d, f'f{i:05d}.png'))
            print(cid, n, 'frames')
        await b.close()
asyncio.run(main())
