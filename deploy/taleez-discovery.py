import sqlite3,os,datetime,json,glob,time,subprocess,re
p='/var/lib/openqareer-taleez'
f='/var/lib/openqareer/openqareer.db'
c=sqlite3.connect('file:'+f+'?mode=ro',uri=True,timeout=12)
q=lambda sql:c.execute(sql).fetchall()
import urllib.request as u,urllib.robotparser,urllib.error,gzip,fcntl,collections
lock=open(p+'/tz-live.lock','a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
class Strict(u.HTTPRedirectHandler):
 def redirect_request(self,*a):return None
def get(path):
 if not re.fullmatch('/(?:robots.txt|sitemap-job.xml|apply/[a-z0-9-]{1,171})',path):raise ValueError()
 url='https://taleez.com'+path
 if path!='/robots.txt' and not rp.can_fetch('openqareer',url):raise ValueError()
 raw=u.build_opener(Strict).open(u.Request(url,headers={'User-Agent':'openqareer/1.0 (+https://openqareer.com)'}),timeout=15).read(6000000)
 return (gzip.GzipFile(fileobj=__import__("io").BytesIO(raw)).read(6000000) if raw.startswith(bytes([31,139])) else raw).decode()
def norm(s):return ''.join(ch for ch in s.casefold() if ch.isalnum())
cache=sqlite3.connect(p+'/tz-seen.sqlite')
cache.execute('create table if not exists seen(path text primary key,checked real)')
while True:
 try:
  rp=urllib.robotparser.RobotFileParser();rp.parse(get('/robots.txt').splitlines())
  owners=collections.defaultdict(set)
  for line in open(p+'/owners.jsonl'):
   k,n,path,cid,jid,st=json.loads(line)
   if st=='PUBLISHED':owners[str(cid)].add((k,n))
  paths=set(re.findall('<loc>https://taleez.com(/apply/[a-z0-9-]{1,171})</loc>',get('/sitemap-job.xml')))
  if not paths:raise ValueError('empty sitemap')
  print('cycle',datetime.datetime.now(),len(paths))
  candidates=[]
  for row in q("""select url from company_placement where provider='taleez'"""):paths.discard(row[0].removeprefix('https://taleez.com'))
  for line in open(p+'/owners.jsonl'):
   k,n,path,cid,jid,st=json.loads(line)
   if path in paths:candidates.append(path);paths.remove(path)
  for path in candidates+sorted(paths):
   if cache.execute('select 1 from seen where path=? and checked>?',(path,time.time()-604800)).fetchone():continue
   time.sleep(3)
   try:
    html=get(path)
    d=json.JSONDecoder().raw_decode(html[html.index('{"DATA_QUESTIONS":'):])[0]['DATA_QUESTIONS']
    cid=str(d['companyId'])
    if len(owners[cid])!=1:
     with cache:cache.execute('insert or replace into seen values(?,?)',(path,time.time()))
     continue
    key,name=next(iter(owners[cid]))
    if d['jobStatus']!='PUBLISHED' or d['visibility'] not in ('PUBLIC','INTERNAL_AND_PUBLIC') or path!='/apply/'+d['token'] or norm(d['company'])!=norm(name):continue
    row=c.execute("select company_name from company_directory where company_key=? and status='active'",(key,)).fetchone()
    if not row or norm(row[0])!=norm(name):continue
    verified=[(key,row[0],path,cid+'--'+d['token'],d['id'])]
    limit=1
    if not re.fullmatch('[1-9][0-9]*',cid):continue
    db=sqlite3.connect(f,timeout=15)
    count=0
    for key,name,path,slug,jid in verified:
     sid='ats-taleez-'+slug; pid='ats:taleez:'+slug
     stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
     ev=json.dumps({'verifiedImport':dict(provider='taleez',slug=slug,sourceId=sid,companyKey=key,observedAt=stamp,jobPath=path,jobId=jid,how='B886 Taleez sitemap, published posting, company ID and exact name')})
     with db:
      db.execute('begin immediate')
      if not db.execute("select 1 from company_directory where company_key=? and company_name=? and status='active'",(key,name)).fetchone():continue
      if any(db.execute('select 1 from '+t+' where '+col+'=?',(v,)).fetchone() for t,col,v in [('company_link_admin','placement_id',pid),('company_link_rejection','company_key',key),('vacancy_source_switch','source_id',sid),('vacancy_source_state','source_id',sid),('company_placement','source_id',sid),('company_placement','placement_id',pid)]):continue
      if db.execute("insert into company_placement(placement_id,company_key,type,provider,slug,url,priority,source_id,discovered_by,evidence,updated_at) values(?,?,'ats','taleez',?,?,2,?,'verified_import',?,?)",(pid,key,slug,'https://taleez.com'+path,sid,ev,int(time.time()*1000))).rowcount!=1:continue
      db.execute('insert into vacancy_source_state(source_id,items_found_total,items_active_total,sync_requested_at) values(?,0,0,?)',(sid,stamp))
     count+=1
     for i in range(90):
      time.sleep(5)
      status,err,pending,n=db.execute('select last_status,last_error_message,sync_requested_at,items_active_total from vacancy_source_state where source_id=?',(sid,)).fetchone()
      if not pending:break
     print(count,key,status,n,str(err)[:80],flush=True)
     if pending or '429' in (err or ''):raise RuntimeError('backoff')
     time.sleep(3)
    db.close()
   except urllib.error.HTTPError as e:
    if e.code==429:raise
   except (ValueError,KeyError,OSError,TypeError,AttributeError):continue
  print('cycle complete',datetime.datetime.now());time.sleep(21600)
 except Exception as e:
  print(type(e).__name__,str(e)[:100]);time.sleep(1800)
