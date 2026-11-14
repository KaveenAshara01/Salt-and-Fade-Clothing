from pathlib import Path
exec(Path('docs/campaign-refresh/coastal-check.py').read_text().split('b = DevTools()')[0])
b=DevTools();b.call('Page.enable');b.call('Runtime.enable')
b.call('Page.navigate',{'url':'http://127.0.0.1:5173/'})
for _ in range(80):
    if b.js("document.querySelectorAll('.street-featured-rail button').length>0"): break
    time.sleep(.2)
report={}
for width in [1440,390,320]:
    b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':1000 if width>1000 else 844,'deviceScaleFactor':1,'mobile':width<600})
    b.call('Emulation.setEmulatedMedia',{'features':[{'name':'prefers-reduced-motion','value':'no-preference'}]})
    b.js('window.scrollTo({top:0,behavior:"instant"})');time.sleep(.3)
    before=b.js("(()=>{const p=document.querySelector('.campaign-slideshow');return {top:p.getBoundingClientRect().top,zoom:Number(p.style.getPropertyValue('--section-zoom')),cover:document.querySelector('.street-featured').getBoundingClientRect().top,header:document.querySelector('header').offsetHeight,height:p.offsetHeight}})()")
    b.js('window.scrollTo({top:240,behavior:"instant"})');time.sleep(.3)
    after=b.js("(()=>{const p=document.querySelector('.campaign-slideshow');const c=document.querySelector('.street-featured');const r=c.getBoundingClientRect();return {top:p.getBoundingClientRect().top,zoom:Number(p.style.getPropertyValue('--section-zoom')),shade:Number(p.style.getPropertyValue('--section-shade')),cover:r.top,coverAbove:c.contains(document.elementFromPoint(innerWidth/2,r.top+12)),overflow:document.documentElement.scrollWidth>innerWidth}})()")
    report[str(width)]={'pinned':abs(after['top']-before['header'])<2,'coverMoves':after['cover']<before['cover'],'coverAbove':after['coverAbove'],'zoomIncreases':after['zoom']>before['zoom'],'darkens':after['shade']>0,'overflow':after['overflow']}
    if width!=320:b.screenshot('section-scroll-'+str(width))
    b.js('window.scrollTo({top:0,behavior:"instant"})');time.sleep(.2)
    report[str(width)]['reverseResets']=b.js("Number(document.querySelector('.campaign-slideshow').style.getPropertyValue('--section-zoom'))<=1.001")
    mid=b.js("(()=>{const p=document.querySelector('.street-image-campaign');const c=p.nextElementSibling;return c.getBoundingClientRect().top+scrollY-p.offsetHeight-parseFloat(getComputedStyle(c).marginTop)})()")
    b.js(f'window.scrollTo({{top:{mid+200},behavior:"instant"}})');time.sleep(.3)
    report[str(width)]['midBannerPins']=b.js("Math.abs(document.querySelector('.street-image-campaign').getBoundingClientRect().top-document.querySelector('header').offsetHeight)<2")
    b.js("document.querySelector('.home-product-carousel').scrollIntoView({behavior:'instant',block:'start'})");time.sleep(.8)
    report[str(width)]['productLinksAccessible']=b.js("(()=>{const n=document.querySelector('.home-product-rail .sun-product-info'),r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+5))})()")
    b.call('Emulation.setEmulatedMedia',{'features':[{'name':'prefers-reduced-motion','value':'reduce'}]});time.sleep(.2)
    report[str(width)]['reducedStatic']=b.js("!document.querySelector('.street-home').hasAttribute('data-section-scroll') && getComputedStyle(document.querySelector('.campaign-slideshow')).position!=='sticky'")
    report[str(width)]['footerReachable']=b.js("(()=>{document.querySelector('.coastal-footer').scrollIntoView({behavior:'instant'});return document.querySelector('.coastal-footer').getBoundingClientRect().top<innerHeight})()")
report['runtimeErrors']=b.errors
Path('docs/campaign-refresh/section-scroll-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
