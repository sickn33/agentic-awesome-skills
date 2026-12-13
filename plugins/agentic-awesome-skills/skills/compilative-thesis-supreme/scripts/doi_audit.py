"""Compare a JSON bibliography with Crossref or DataCite. Offline unless --online."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import quote
from urllib.request import urlopen
from urllib.error import URLError


def norm(s):
    return ' '.join(re.findall(r'\w+',unicodedata.normalize("NFKC",s).casefold()))


def clean(s):
    value=re.sub(r'^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)','',s.strip(),flags=re.I).lower()
    if not re.fullmatch(r'10\.\d{4,9}/[a-z0-9._;()/:+-]+',value) or '..' in value:
        raise ValueError("Unsupported DOI format")
    return value


def metadata(doc):
    if 'message' in doc:
        m=doc['message']
        years={str(m[k]['date-parts'][0][0]) for k in ('published','published-print','published-online','issued') if k in m}
        return clean(m['DOI']),m['title'][0],years,[a.get('family',a.get('name','')) for a in m.get('author',[])]
    m=doc['data']['attributes']
    return clean(m['doi']),m['titles'][0]['title'],{str(m['publicationYear'])},[a.get('familyName') or a['name'] for a in m['creators']]


def compare(row,doc):
    doi,title,years,authors=metadata(doc)
    issues=[]
    if doi!=clean(row['doi']): issues.append('doi')
    if not norm(title) or norm(title)!=norm(row['title']): issues.append('title')
    if str(row['year']) not in years: issues.append('year')
    if not norm(row['first_author']) or norm(row['first_author']) not in [norm(a) for a in authors[:1]]:
        issues.append('first_author')
    return dict(issues=issues,registry_title=title,registry_years=sorted(years),registry_authors=authors)


def audit(rows,cache,online=False):
    if not isinstance(rows,list) or not rows:
        raise ValueError('expected nonempty JSON list')
    endpoints={'crossref':'https://api.crossref.org/works/','datacite':'https://api.datacite.org/dois/'}
    seen=set()
    results=[]
    for row in rows:
        doi=clean(row['doi'])
        service=row['registry']
        url=endpoints[service]+quote(doi,safe='/')
        path=cache/(service+'-'+hashlib.sha256(doi.encode()).hexdigest()+'.json')
        try:
            if online:
                with urlopen(url,timeout=20) as response:
                    doc=json.loads(response.read(4_000_000))
                if metadata(doc)[0]!=doi:
                    raise ValueError('unexpected registry DOI')
                cache.mkdir(parents=True,exist_ok=True)
                path.write_text(json.dumps(doc),encoding='utf-8')
            else:
                doc=json.loads(path.read_text(encoding='utf-8'))
            result=compare(row,doc)
        except (URLError,OSError,ValueError,KeyError,TypeError,IndexError) as error:
            result={'issues':['unverified'],'reason':str(error)}
        if doi in seen: result['issues'].append('duplicate DOI')
        seen.add(doi)
        results.append(dict(key=row['key'],doi=doi,registry=service,**result))
    return results


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('references',type=Path)
    cli.add_argument('cache',type=Path)
    cli.add_argument('--online',action='store_true',help='Send public DOI identifiers only to the selected registry and refresh metadata.')
    args=cli.parse_args()
    try:
        results=audit(json.loads(args.references.read_text(encoding='utf-8')),args.cache,args.online)
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as error:
        cli.error(str(error))
    print(json.dumps(results,indent=2,ensure_ascii=False))
    raise SystemExit(int(any(r['issues'] for r in results)))
