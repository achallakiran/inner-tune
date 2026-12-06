import sys
from playwright.sync_api import sync_playwright
out=sys.argv[1]
import os; os.makedirs(out,exist_ok=True)
ids="night-drive happybirthday jinglebells entertainer lullaby moonlight canon toccata".split()
sizes=[('l',844,390),('p',390,844)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for tag,w,h in sizes:
        for i in ids:
            pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(f'http://localhost:8125/inner-tune/lane.html?level={i}'); pg.wait_for_timeout(1500)
            pg.screenshot(path=f'{out}/{i}-{tag}-start.png')
            pg.click('#go'); pg.wait_for_timeout(1200)
            for _ in range(3):
                pg.evaluate("window.__lane.press(window.__lane.run.next().clear)"); pg.wait_for_timeout(250)
            pg.wait_for_timeout(900)
            st=pg.evaluate("JSON.stringify(window.__lane.run.state)")
            open(f'{out}/{i}-{tag}.json','w').write(st)
            pg.screenshot(path=f'{out}/{i}-{tag}-play.png')
            if i in ('canon','entertainer'):
                pg.click('#pauseBtn'); pg.wait_for_timeout(300); pg.screenshot(path=f'{out}/{i}-{tag}-pause.png')
            if errs: print(i,tag,errs)
            pg.close()
    b.close()
