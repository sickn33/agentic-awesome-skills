"""Check rendered results against named JSON output fields and approved sentence patterns."""
import argparse
from decimal import Decimal, ROUND_HALF_UP
import json
from pathlib import Path
import re


def render(template, output, comma=False):
    """Expand {{path|precision}} fields with explicit rounding, no expression evaluation."""
    used = []
    def lookup(m):
        key, places = m.groups()
        v = output
        for part in key.split('.'):
            v = v[int(part)] if isinstance(v, list) else v[part]
        if isinstance(v, bool) or not isinstance(v, (int, float, Decimal)):
            raise ValueError(f"{key} must be a number")
        number = Decimal(str(v))
        if not number.is_finite():
            raise ValueError(f"{key} is not finite")
        used.append(key)
        result = format(number.quantize(Decimal(1).scaleb(-int(places)), rounding=ROUND_HALF_UP), 'f')
        return result.replace('.', ',') if comma else result
    text = re.sub(r'\{\{([\w.]+)\|([0-9])\}\}', lookup, template)
    if not used or '{{' in text or '}}' in text:
        raise ValueError('missing or malformed fields')
    return text, used


def check(text, output, rules):
    if not isinstance(rules, list) or not rules:
        raise ValueError('empty or invalid manifest')
    normalize = lambda s: ' '.join(s.split())
    body = normalize(text)
    found, issues, ids, spans = [], [], set(), []
    for row in rules:
        label = row['id']
        if not isinstance(label,str) or not label.strip() or label in ids:
            raise ValueError("invalid or duplicate result id")
        ids.add(label)
        sentence, used = render(row['template'], output, row.get('comma',False))
        matches = list(re.finditer(r'(?<![\w.,+\-−])'+re.escape(normalize(sentence))+r'(?!\w|[.,]\d)',body))
        if len(matches) != 1:
            issues.append({'id':label,'matches':len(matches),'expected':sentence})
        else:
            spans.append(matches[0].span())
            found.append({'id':label,'fields':used})
    uncovered = [m.group() for m in re.finditer(r'\d+(?:[.,]\d+)?',body)
                 if not any(a <= m.start() < b for a,b in spans)]
    return dict(matched=found,issues=issues,unmapped_numbers=uncovered,
                coverage="Exact mapped passages only. Confirm model, units, direction, precision and scope manually.")


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for key in ('draft','output','manifest'):
        cli.add_argument(key,type=Path)
    cli.add_argument('--strict',action='store_true',help='Flag all unmapped digits, including years.')
    args = cli.parse_args()
    try:
        read=lambda p:p.read_text(encoding='utf-8')
        result=check(read(args.draft),json.loads(read(args.output),parse_float=Decimal),json.loads(read(args.manifest)))
    except (OSError,ValueError,TypeError,KeyError,IndexError,ArithmeticError,AttributeError) as e:
        cli.error(str(e))
    print(json.dumps(result,ensure_ascii=False,indent=2))
    raise SystemExit(int(bool(result['issues'] or args.strict and result['unmapped_numbers'])))
