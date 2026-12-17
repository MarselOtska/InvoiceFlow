import urllib.request as u,urllib.error as e,json,pathlib
def session():
 client=u.build_opener(u.HTTPCookieProcessor())
 def call(path='',data=None,status=200,method=None):
  headers={}
  if data=='pdf':
   data=b'--sample\r\nContent-Disposition: form-data; name="file"; filename="invoice.pdf"\r\nContent-Type: application/pdf\r\n\r\n'+(pathlib.Path(__file__).parent/'fixtures/INV-042.pdf').read_bytes()+b'\r\n--sample--\r\n'
   headers={'Content-Type':'multipart/form-data; boundary=sample'}
  elif data is not None:
   data=json.dumps(data).encode()
   headers={'Content-Type':'application/json'}
  try:r=client.open(u.Request('http://127.0.0.1:5086/api/v1/invoices'+path,data,headers,method=method))
  except e.HTTPError as ex:r=ex
  if status is None:return r.code
  assert r.code==status,(r.code,r.read())
  return json.load(r)
 return call
call=session()
a=call('','pdf',202)
i='/'+a['id']
assert a['source']['raw']==179 and a['source']['due']==119
session()(i,status=404)
approve=dict(version=1,decision='approve',reason='Checked PDF')
call(i+'/decisions',approve,400)
call(i+'/fields',dict(version=1,total=119),method='PATCH')
call(i+'/decisions',approve,409)
approve['version']=2
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
start=Barrier(2)
def race(_):
 start.wait(timeout=5)
 return call(i+'/decisions',approve,None)
with ThreadPoolExecutor(max_workers=2) as pool:
 codes=sorted(pool.map(race,range(2)))
 assert codes==[200,409],codes
print('PASS: competing approvals returned 200 and 409')
import time
for _ in range(50):
 if call(i)['state']=='Posted':break
 time.sleep(.1)
r=call(i+'/receipt')
assert r['receipt'] and call('','pdf',202)['receipt']==r['receipt'] and r['postings']==1
print('PASS: isolated review, stale write, correction, approval, replay')
