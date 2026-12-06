from playwright.sync_api import sync_playwright
import sys
lvl=sys.argv[1] if len(sys.argv)>1 else 'twinkle'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for tag,w,h in [('l',844,390),('p',390,844)]:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        pg.goto(f'http://localhost:8125/inner-tune/lane.html?game=stage&level={lvl}&go=1'); pg.wait_for_timeout(2500)
        for i in range(4):
            pg.evaluate("window.__lane.press(window.__lane.run.next().clear)"); pg.wait_for_timeout(450)
        pg.evaluate("(()=>{const r=window.__lane.run.next();window.__lane.press((r.clear+1)%window.__lane.world.lanes)})()"); pg.wait_for_timeout(250)
        pg.screenshot(path=f'/tmp/stage-{tag}-hit.png'); pg.wait_for_timeout(1500)
        pg.screenshot(path=f'/tmp/stage-{tag}.png')
        print(tag, pg.evaluate("JSON.stringify([window.__lane.run.state.index, window.__lane.world.stats()])"), errs)
        pg.close()
    b.close()
