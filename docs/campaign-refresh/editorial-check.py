from pathlib import Path
exec(Path('docs/campaign-refresh/coastal-check.py').read_text().split('b = DevTools()')[0])
b=DevTools();b.call('Runtime.enable');b.call('Page.enable')
b.call('Emulation.setEmulatedMedia',{'features':[{'name':'prefers-reduced-motion','value':'reduce'}]})
def wait(expr):
    for _ in range(90):
        if b.js(expr):return
        time.sleep(.2)
    raise AssertionError(expr)
def shot(name):
    b.js("document.querySelectorAll('.editorial-picture img,.campaign-slideshow img').forEach(i=>i.loading='eager')")
    b.js("Promise.race([Promise.all([...document.querySelectorAll('.editorial-picture img,.campaign-slideshow img')].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,5000))])")
    time.sleep(.4);b.screenshot(name)
report={}
for width in [1440,390,320]:
    b.call('Emulation.setDeviceMetricsOverride',{'width':width,'height':1000 if width>1000 else 844,'deviceScaleFactor':1,'mobile':width<600})
    report[str(width)]={}
    for route,selector in [('/', '.campaign-slideshow'),('/products','.catalog-campaign'),('/about','.sun-about .editorial-banner'),('/login','.editorial-auth-layout'),('/register','.editorial-auth-layout')]:
        b.call('Page.navigate',{'url':'http://127.0.0.1:5173'+route});wait('!!document.querySelector('+json.dumps(selector)+')')
        time.sleep(.3)
        label='home' if route=='/' else route[1:]
        if width!=320: shot('editorial-'+str(width)+'-'+label)
        info=b.js("({overflow:document.documentElement.scrollWidth>innerWidth,h1:document.querySelectorAll('h1').length,photos:[...document.querySelectorAll('.editorial-picture img,.campaign-slideshow img')].map(i=>({src:i.currentSrc,loaded:i.naturalWidth>0})),form:!!document.querySelector('form')})")
        if route=='/':
            info['copyEndFraction']=b.js("(()=>{const c=document.querySelector('.campaign-banner-copy').getBoundingClientRect(),p=document.querySelector('.campaign-banner').getBoundingClientRect();return (c.bottom-p.top)/p.height})()")
        report[str(width)][label]=info
        if route in ['/login','/register'] and width==390:
            b.js("document.querySelector('.editorial-auth-layout .editorial-banner').scrollIntoView({behavior:'instant',block:'start'})");shot('editorial-'+label+'-mobile-photo')
    if width==1440:
        product=b.js("fetch('/api/products').then(r=>r.json()).then(p=>p[0]._id)")
        b.call('Page.navigate',{'url':'http://127.0.0.1:5173/product/'+product});wait("!!document.querySelector('.product-lifestyle-campaign')")
        b.js("document.querySelector('.product-lifestyle-campaign').scrollIntoView({behavior:'instant',block:'start'})");shot('editorial-desktop-product')
        report['productBanner']=b.js("!!document.querySelector('.product-lifestyle-campaign .editorial-picture img') && !document.querySelectorAll('.campaign-slide-controls').length")
report['runtimeErrors']=b.errors
Path('docs/campaign-refresh/editorial-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
