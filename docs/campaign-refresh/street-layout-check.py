from pathlib import Path
exec(Path('docs/campaign-refresh/coastal-check.py').read_text().split('b = DevTools()')[0])
b=DevTools();b.call('Page.enable');b.call('Runtime.enable')
b.call('Emulation.setDeviceMetricsOverride',{'width':1440,'height':1000,'deviceScaleFactor':1,'mobile':False})
b.call('Page.navigate',{'url':'http://127.0.0.1:5173/'})
for _ in range(70):
    if b.js("document.querySelectorAll('.street-featured-rail button').length>0"): break
    time.sleep(.2)
if not b.js("document.querySelectorAll('.street-featured-rail button').length>0"):
    b.call('Page.reload',{'ignoreCache':True})
    for _ in range(70):
        if b.js("document.querySelectorAll('.street-featured-rail button').length>0"): break
        time.sleep(.2)
assert b.js("document.querySelectorAll('.street-featured-rail button').length>0"), 'Featured products unavailable from API'
report={}
report['barlowLoaded']=b.js("document.fonts.check('500 16px Barlow')")
b.js("document.querySelector('[aria-label=\"Next featured tee\"]').click()")
report['featuredNext']=b.js("document.querySelectorAll('.street-featured-rail button')[1].getAttribute('aria-pressed')==='true'")
report['featuredLinkMatches']=b.js("(()=>{const name=document.querySelector('.street-featured-bottom h3').textContent;return document.querySelector('.street-featured-rail button.is-selected').getAttribute('aria-label')==='Feature '+name})()")
b.js("document.querySelector('.street-featured-rail button:last-child').click()")
report['featuredEndDisabled']=b.js("document.querySelector('[aria-label=\"Next featured tee\"]').disabled")
b.js("document.querySelector('.street-question-list summary').click()")
report['faqExpands']=b.js("document.querySelector('.street-question-list details').open")
b.js("document.querySelector('[aria-label=\"Pause island marquee\"]').click()")
report['marqueePauses']=b.js("getComputedStyle(document.querySelector('.island-marquee>div')).animationPlayState==='paused'")
for width in [1440,1025,768,390,320]:
    b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':1000 if width>1000 else 844,'deviceScaleFactor':1,'mobile':width<600})
    b.js('window.scrollTo({top:0,behavior:"instant"})');time.sleep(.2)
    report[str(width)]={'overflow':b.js('document.documentElement.scrollWidth>innerWidth'),'heroHeight':b.js("document.querySelector('.campaign-slideshow').offsetHeight")}
    report[str(width)]['monochromeButton']=b.js("getComputedStyle(document.querySelector('.campaign-banner-buttons .sun-button')).backgroundColor==='rgb(17, 17, 17)'")
    if width==390: b.screenshot('street-final-mobile')
    if width==1440: b.screenshot('street-final-desktop')
b.call('Emulation.setEmulatedMedia',{'features':[{'name':'prefers-reduced-motion','value':'reduce'}]})
time.sleep(.3)
report['reducedMarquee']=b.js("getComputedStyle(document.querySelector('.island-marquee>div')).animationName==='none'")
report['runtimeErrors']=b.errors
Path('docs/campaign-refresh/street-layout-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
