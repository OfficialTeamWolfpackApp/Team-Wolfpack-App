from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,base64
html=Path('admin-sponsorship-enquiries.html').read_text()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 from rules import admins
 html=re.sub(r'https://www.gstatic.com/firebasejs/12.2.1/firebase-[a-z-]+.js','/sdk.js',html)
 def page(i,width):
  p=b.new_page(viewport={'width':width,'height':900});p.set_default_timeout(4500)
  p.add_init_script('window.uid='+json.dumps(admins[i]))
  p.on('pageerror',lambda e:print(e));p.on('dialog',lambda d:d.accept());p.on('console',lambda m:print(m.text[:140]))
  p.route('http://127.0.0.1:9030/**',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.endswith('html') else r.fulfill(body=Path('firebase65.js' if r.request.url.endswith('sdk.js') else 'development/partnership-2027/ledger.mjs').read_text(),content_type='text/javascript'))
  p.goto('http://127.0.0.1:9030/ledger.html')
  p.wait_for_selector('.reviewCard')
  return p
 p=page(0,320);q=page(1,1440)
 def status(t,v):
  t.wait_for_function("v=>[...document.querySelectorAll('.reviewCard .badge')].some(b=>b.textContent===v)",arg=v)
 for t in (p,q):
  t.fill('#directInbox input','fixture')
  assert t.locator('.reviewCard').count()==1
  t.click('.reviewCard summary')
  assert not t.locator('.reviewCard img').count()
  assert '£75.00' in t.inner_text('.reviewCard')
  print(t.evaluate('document.documentElement.scrollWidth'))
 p.get_by_text('Start review',exact=True).click()
 status(q,'Under review')
 for t,label in [(p,'Approve'),(q,'Decline')]:
  t.evaluate('window.hold=true')
  t.get_by_text(label,exact=True).click()
  t.wait_for_function("typeof window.release==='function'")
 p.evaluate('window.release()')
 status(q,'Approved')
 q.evaluate('window.hold=false;window.release()')
 q.wait_for_function("document.querySelector('#directInbox [role=status]').textContent.includes('Another')")
 q.get_by_text('Reopen review',exact=True).click()
 status(p,'Under review')
 q.get_by_text('Decline',exact=True).click()
 status(p,'Declined')
 q.select_option('.reviewFilters select','New')
 assert not q.locator('.reviewCard').count()
 q.fill('#directInbox input','')
 assert q.locator('.reviewCard').count()==1
 p.reload();status(p,'Declined')
 p.evaluate('window.logout()')
 assert not p.inner_text('#directInbox')
 print('Review, concurrency, filters, reload and logout passed')
