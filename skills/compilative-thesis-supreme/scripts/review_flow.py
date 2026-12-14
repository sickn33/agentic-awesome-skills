"""Generate a screening matrix and a PRISMA 2020-style database/register flow from a JSON decision log."""
import argparse,csv,json
from collections import Counter
from html import escape
from pathlib import Path
import textwrap

FIELDS='id source title decision reason study design finding limits locator'.split()
STAGES={'duplicate','excluded','unavailable','full_excluded','included'}


def summarize(rows):
    if not isinstance(rows,list) or not rows:
        raise ValueError("empty screening log")
    ids=set()
    for r in rows:
        if not isinstance(r,dict) or not all(isinstance(v,str) for v in r.values()):
            raise ValueError('use string fields')
        required=FIELDS[:4]+(['study','design','finding','limits','locator'] if r.get('decision')=='included' else ['reason'])
        if any(not r.get(k,'').strip() for k in required) or r['decision'] not in STAGES or r['id'].strip() in ids:
            raise ValueError('invalid, incomplete or duplicate record: '+r.get('id','?'))
        ids.add(r['id'].strip())
    for r in rows:
        if r['decision']=='duplicate' and r['reason'] not in {x['id'] for x in rows if x['decision']!='duplicate'}:
            raise ValueError('duplicate must point to retained record')
    states=Counter(r['decision'] for r in rows)
    reasons=Counter(r['reason'] for r in rows if r['decision']=='full_excluded')
    screened=len(rows)-states['duplicate']
    sought=screened-states['excluded']
    assessed=sought-states['unavailable']
    studies=len({r['study'].strip() for r in rows if r['decision']=='included'})
    return dict(records=len(rows),sources=dict(Counter(r['source'] for r in rows)),duplicates=states['duplicate'],
        screened=screened,excluded=states['excluded'],sought=sought,unavailable=states['unavailable'],
        assessed=assessed,reasons=dict(reasons),reports=states['included'],studies=studies)


LABELS = {
    'it': ('Selezione degli studi · Banche dati e registri', 'Identificati', 'Duplicati',
           'Esaminati', 'Esclusi allo screening', 'Testi richiesti', 'Irreperibili',
           'Testi valutati', 'Esclusi a testo pieno', 'Rapporti inclusi', 'Studi distinti',
           'Fonti', 'Motivi di esclusione a testo pieno', 'Schema adattato da'),
    'en': ('Study selection · Databases and registers', 'Records identified', 'Duplicates',
           'Records screened', 'Records excluded', 'Reports sought', 'Not retrieved',
           'Reports assessed', 'Full texts excluded', 'Reports included', 'Distinct studies',
           'Sources', 'Reasons for full-text exclusion', 'Adapted from')
}


def svg(s, lang='it'):
    if lang not in LABELS:
        raise ValueError('Expected it or en')
    title, identified, duplicates, screened, excluded, sought, unavailable, assessed, rejected, included, studies, sources, reasons, credit = LABELS[lang]
    stages = [(identified, s['records'], duplicates, s['duplicates']),
              (screened, s['screened'], excluded, s['excluded']),
              (sought, s['sought'], unavailable, s['unavailable']),
              (assessed, s['assessed'], rejected, sum(s['reasons'].values())),
              (included, s['reports'], studies, s['studies'])]
    details = [sources] + [f'{k} · {v}' for k,v in s['sources'].items()]
    if s['reasons']:
        details += [reasons] + [f'{k} · {v}' for k,v in s['reasons'].items()]
    lines=[line for d in details for line in textwrap.wrap(d,64)]
    height=555+len(lines)*24
    parts=[f'<svg lang="{lang}" xmlns="http://www.w3.org/2000/svg" width="760" height="{height}" viewBox="0 0 760 {height}" font-family="sans-serif" font-size="17"><rect width="100%" height="100%" fill="white"/>',
        f'<text x="30" y="34" font-weight="bold">{title}</text>']
    for i,(l,n,r,m) in enumerate(stages):
        y=60+90*i
        for x,label,k,color in [(30,l,n,'#d7f0eb'),(402,r,m,'#edf0f7')]:
            parts.append(f'<rect x="{x}" y="{y}" width="326" height="56" rx="6" fill="{color}"/><text x="{x+14}" y="{y+34}">{label} · {k}</text>')
        parts.append(f'<text x="370" y="{y+34}">→</text>')
        if i<4:parts.append(f'<text x="186" y="{y+80}">↓</text>')
    parts.extend(f'<text x="30" y="{520+24*i}">{escape(line)}</text>' for i,line in enumerate(lines))
    parts.append(f'<text x="30" y="{height-14}" font-size="13">{credit} Page et al. (2021), PRISMA 2020 · doi.org/10.1136/bmj.n71 · CC BY 4.0</text></svg>')
    return ''.join(parts)


def export(rows,out,lang='it'):
    summary=summarize(rows)
    out.mkdir(parents=True,exist_ok=True)
    (out/'flow.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    (out/'flow.svg').write_text(svg(summary,lang),encoding='utf-8')
    with (out/'matrix.csv').open('w',encoding='utf-8',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(FIELDS)
        for row in rows:
            writer.writerow(["'"+v if v.lstrip().startswith(('=','+','-','@')) else v for v in (row.get(k,'') for k in FIELDS)])
    return summary


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('log',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--lang', choices=LABELS, default='it', help='SVG language, default it. Input values are preserved.')
    args=cli.parse_args()
    try: print(json.dumps(export(json.loads(args.log.read_text(encoding='utf-8')),args.output,args.lang),indent=2))
    except (OSError,ValueError) as e:cli.error(str(e))
