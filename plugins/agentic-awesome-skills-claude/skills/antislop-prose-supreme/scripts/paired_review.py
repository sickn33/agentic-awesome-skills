"""Generate a blind comparison sheet or reconcile two independent editorial reviews."""
import argparse
import hashlib
import json
from pathlib import Path


def sheet(items):
    if not isinstance(items,list) or not items:
        raise ValueError("supply a nonempty array")
    result=[]
    seen=set()
    for item in items:
        if not isinstance(item,dict):
            raise ValueError("each pair must be an object")
        fields=[f for f in [('before','after'),('excerpt','claim')] if all(k in item for k in f)]
        if len(fields)!=1:
            raise ValueError("expected exactly one pair type")
        a,b=fields[0]
        if not all(isinstance(item[k],str) and item[k].strip() for k in fields[0]):
            raise ValueError("empty passage")
        row={k:item[k] for k in fields[0]}
        code=hashlib.sha256(json.dumps(row,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:16]
        if code in seen:
            raise ValueError("duplicate pair")
        seen.add(code)
        result.append(dict(id=code,**row))
    return sorted(result,key=lambda r:r['id'])


def reconcile(items,first,second):
    pairs=sheet(items)
    def collect(report):
        if not isinstance(report,list):
            raise ValueError("reviews must be arrays")
        output={}
        for row in report:
            if not isinstance(row,dict) or not isinstance(row.get('reason'),str) or not row['reason'].strip():
                raise ValueError("each verdict needs a rationale")
            if row['id'] in output or row['decision'] not in ('accept','revise','uncertain'):
                raise ValueError("duplicate or invalid verdict")
            output[row['id']]=row
        if set(output)!={p['id'] for p in pairs}:
            raise ValueError("stale, missing or extra pair IDs")
        return output
    a,b=collect(first),collect(second)
    rows=[]
    for p in pairs:
        key=p['id']
        x,y=a[key],b[key]
        decision=x['decision'] if x['decision']==y['decision'] else 'uncertain'
        rows.append(dict(id=key,decision=decision,reasons=[x['reason'],y['reason']]))
    return rows


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('pairs',type=Path)
    cli.add_argument('--reviews',nargs=2,type=Path)
    args=cli.parse_args()
    def read(p):return json.loads(p.read_text(encoding='utf-8'))
    try:
        pairs=read(args.pairs)
        if args.reviews:
            if args.reviews[0].samefile(args.reviews[1]):
                raise ValueError('Provide two distinct reviews')
            result=reconcile(pairs,*map(read,args.reviews))
        else:
            result=sheet(pairs)
    except (ValueError,TypeError,KeyError,OSError) as exc:cli.error(str(exc))
    print(json.dumps(result,ensure_ascii=False,indent=2))
    raise SystemExit(int(any(r.get('decision','accept')!='accept' for r in result)))
