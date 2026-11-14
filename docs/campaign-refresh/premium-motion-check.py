from pathlib import Path
exec(Path('docs/campaign-refresh/coastal-check.py').read_text().split('b = DevTools()')[0])
b=DevTools(); b.call('Page.enable'); b.call('Runtime.enable')
b.call('Emulation.setDeviceMetricsOverride',{'width':1440,'height':1000,'deviceScaleFactor':1,'mobile':False})
b.call('Page.navigate',{'url':'http://127.0.0.1:5173/'})
for _ in range(60):
    if b.js("!!document.querySelector('.delivery-ticker-track')"): break
    time.sleep(.2)
time.sleep(.6)
report={}
report['colours']=b.js("({background:getComputedStyle(document.querySelector('.delivery-ticker')).backgroundColor,text:getComputedStyle(document.querySelector('.delivery-ticker')).color})")
first=b.js("getComputedStyle(document.querySelector('.delivery-ticker-track')).transform")
time.sleep(.5)
report['moving']=first!=b.js("getComputedStyle(document.querySelector('.delivery-ticker-track')).transform")
b.js("document.querySelector('[aria-label=\"Pause delivery announcement\"]').click()")
report['pause']=b.js("getComputedStyle(document.querySelector('.delivery-ticker-track')).animationPlayState==='paused'")
b.js("document.querySelector('[aria-label=\"Play delivery announcement\"]').click();document.activeElement.blur()")
report['resume']=b.js("getComputedStyle(document.querySelector('.delivery-ticker-track')).animationPlayState==='running'")
report['desktopOverflow']=b.js('document.documentElement.scrollWidth>innerWidth')
b.js("document.querySelector('.coastal-editorial').scrollIntoView({behavior:'instant',block:'center'})")
time.sleep(1.4)
report['editorialRevealed']=b.js("[...document.querySelectorAll('.coastal-editorial [data-motion]')].every(n=>n.classList.contains('motion-visible'))")
report['imageEntrance']=b.js("document.querySelector('.coastal-editorial-photo').classList.contains('motion-media-visible')")
for width in [390,320]:
    b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':844,'deviceScaleFactor':1,'mobile':True})
    b.js('window.scrollTo({top:0,behavior:"instant"})')
    time.sleep(.3)
    report[str(width)+'Overflow']=b.js('document.documentElement.scrollWidth>innerWidth')
    if width==390: b.screenshot('premium-motion-mobile')
b.call('Emulation.setDeviceMetricsOverride',{'width':2560,'height':1400,'deviceScaleFactor':1,'mobile':False})
report['wideScreenLoopCoverage']=b.js("document.querySelector('.delivery-ticker-group').getBoundingClientRect().width>=innerWidth")
b.call('Emulation.setEmulatedMedia',{'features':[{'name':'prefers-reduced-motion','value':'reduce'}]})
time.sleep(.3)
report['reducedMotion']=b.js("getComputedStyle(document.querySelector('.delivery-ticker-track')).animationName==='none' && getComputedStyle(document.querySelector('.delivery-static-copy')).display==='block' && getComputedStyle(document.querySelector('.delivery-ticker-toggle')).display==='none'")
report['runtimeErrors']=b.errors
Path('docs/campaign-refresh/premium-motion-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
try: b.call('Browser.close')
except Exception: pass
