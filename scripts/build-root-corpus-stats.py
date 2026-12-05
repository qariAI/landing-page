# Builds data/arabic-roots-corpus.json (facts only: counts, surah spread, word types, verb forms, co-occurring roots; no Quran text)
# from the Quranic Arabic Corpus morphology file, e.g. https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt
# Usage: python3 scripts/build-root-corpus-stats.py <quran-morphology.txt> data/arabic-roots.json data/arabic-roots-corpus.json
import json,sys,collections,re
qm,data,out=sys.argv[1:4]
roots=json.load(open(data))
norm=lambda s:re.sub('[أإآ]','ا',s).replace('ؤ','و').replace('ئ','ي')
want={norm(''.join(r['radicals'])):r for r in roots}
occ=collections.defaultdict(dict)  # root -> loc(s:a:w) -> features
for line in open(qm,encoding='utf8'):
    p=line.rstrip('\n').split('\t')
    if len(p)<4:continue
    m=re.search(r'ROOT:([^|]+)',p[3])
    if not m:continue
    k=norm(m.group(1))
    if k not in want:continue
    s,a,w,_=p[0].split(':')
    occ[k][(int(s),int(a),int(w))]=(p[2],p[3])
res={};miss=[]
ayahroots=collections.defaultdict(set)
for k,o in occ.items():
    for (s,a,w) in o: ayahroots[(s,a)].add(k)
for k,r in want.items():
    o=occ.get(k,{})
    if not o: miss.append(k);continue
    ay={(s,a) for s,a,w in o}
    sur=collections.Counter(s for s,a,w in o)
    kinds=collections.Counter();forms=collections.Counter();aspect=collections.Counter();lem=set();passive=0
    for (pos,f) in o.values():
        lem.add(re.search(r'LEM:([^|]+)',f).group(1) if 'LEM:' in f else '')
        if pos=='V':
            kinds['verb']+=1
            vf=re.search(r'VF:(\d+)',f); forms[int(vf.group(1)) if vf else 1]+=1
            for t in ('PERF','IMPF','IMPV'):
                if t in f.split('|'): aspect[t]+=1
            if 'PASS' in f.split('|'): passive+=1
        elif 'ACT_PCPL' in f: kinds['active participle']+=1
        elif 'PASS_PCPL' in f: kinds['passive participle']+=1
        elif 'VN' in f.split('|'): kinds['verbal noun']+=1
        elif 'PN' in f.split('|'): kinds['proper noun']+=1
        elif pos=='N' and 'ADJ' in f.split('|'): kinds['adjective']+=1
        elif pos=='N': kinds['noun']+=1
        else: kinds['particle']+=1
    co=collections.Counter()
    for x in ay:
        for k2 in ayahroots[x]:
            if k2!=k: co[k2]+=1
    A=lambda kk:len({(s,a) for s,a,w in occ[kk]})
    co=collections.Counter({k2:n for k2,n in co.items() if n>=2})
    sc=sorted(co,key=lambda k2:-(co[k2]/((len(ay)*A(k2))**0.5)))[:6]
    srt=sorted(o)
    res[r['id']]=dict(words=len(o),ayahs=len(ay),surahs=len(sur),bySurah=sorted(sur.items(),key=lambda x:(-x[1],x[0]))[:6],
      surahCounts=sorted(sur.items()),kinds=dict(kinds),forms=dict(sorted(forms.items())),aspect=dict(aspect),passive=passive,lemmas=len(lem),
      first=f'{srt[0][0]}:{srt[0][1]}',last=f'{srt[-1][0]}:{srt[-1][1]}',
      co=[[want[k2]['id'],co[k2]] for k2 in sc])
json.dump(res,open(out,'w'),ensure_ascii=False,separators=(',',':'))
print('missing',miss)
for r in roots[:5]+roots[-3:]:
    x=res.get(r['id']);print(r['id'],r['quranCount'],r['ayahCount'],x and (x['words'],x['ayahs'],x['surahs']))
bad=[(r['id'],r['quranCount'],res[r['id']]['words']) for r in roots if r['id'] in res and abs(r['quranCount']-res[r['id']]['words'])>2]
print('mismatch',len(bad),bad[:15])
