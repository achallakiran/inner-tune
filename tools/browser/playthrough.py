from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for game in ('stage','lane'):
        pg=b.new_page(viewport={'width':844,'height':390}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:8125/inner-tune/lane.html?game={game}&level=amazinggrace&go=1&wx='); pg.wait_for_timeout(2500)
        n=pg.evaluate("window.__lane.rows.length")
        for i in range(n):
            pg.evaluate("window.__lane.press(window.__lane.run.next().clear)"); pg.wait_for_timeout(20)
        pg.wait_for_timeout(500)
        print(game,n,pg.inner_text('#endT'),'|',pg.inner_text('#endS'),errs); pg.close()
    b.close()
