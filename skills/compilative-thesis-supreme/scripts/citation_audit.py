"""Offline cross-check of keyed drafts, bibliography and page-level excerpts."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import unicodedata


def normalized(text):
    return " ".join(unicodedata.normalize("NFC", text).split())


def keys(text):
    text = re.sub(r"(?ms)^\s*~~~.*?^~~~|^\s*\x60\x60\x60.*?^\x60\x60\x60|\x60[^\x60\n]*\x60", "", text)
    for group in re.findall(r"\[([^\]\n]*@[^\]\n]+)\]", text):
        yield from re.findall(r"(?<![\w.])@([\w:./+-]*[\w+-])", group)
    for group in re.findall(r"\\(?:cite[pt]?|parencite|textcite|autocite)\*?(?:\[[^\]]*\])*\{([^}]+)\}", text):
        yield from (k.strip() for k in group.split(","))


def relevance(claim,excerpt):
    """Surface warnings for paired passages. Never an entailment decision."""
    def words(t):
        return {w for w in re.findall(r"[^\W\d_]+",t.casefold()) if len(w)>3} - {
            'della','delle','degli','dello','sono','that','this','with','were','from','their','have','anche'}
    def numeric(t):
        return {re.sub(r"\s+", "",v).replace(',','.') for v in re.findall(r"[+\-−]?\d+(?:[.,]\d+)?(?:\s*%)?",t)}
    def has(t,p):
        return bool(re.search(r'\b(?:'+p+r')\b',t,re.I))
    signals=[]
    if numeric(claim)-numeric(excerpt):signals.append('number or unit absent')
    if not words(claim)&words(excerpt):signals.append('no content overlap or translation')
    for name,p in [('negation',r'non|no|not|never|mai|senza|without'),('direction',r'riduce|ridotto|inferiore|lower|decreased|decreases|less')]:
        if has(claim,p)!=has(excerpt,p): signals.append(name+' differs')
    causal=r'caus\w+|provoca\w*|determina\w*|leads? to|led to|produce[sd]?'
    if has(claim,causal) and not has(excerpt,causal):signals.append('possible causal upgrade')
    for name,p in [('uncertainty',r'may|might|could|suggest\w*|potrebbe\w*|può|suggerisc\w*'),
                   ('scope',r'only|solo|soltanto|some|alcun[ie]|except|tranne')]:
        if has(excerpt,p) and not has(claim,p): signals.append(name+' lost')
    return signals


def claim_link(manuscript,claim,key):
    """Check that the citation immediately follows a unique review-copy claim."""
    sentence=normalized(claim)
    if not sentence:
        return 'claim absent from manuscript'
    matches=list(re.finditer(r'(?<!\w)'+re.escape(sentence)+r'(?!\w)',manuscript))
    if not matches:
        return 'claim absent from manuscript'
    if len(matches)!=1:
        return 'repeated claim, provide a unique passage'
    tail=manuscript[matches[0].end():].split("\n",1)[0]
    group=re.match(r'\s*[.,;:!?]?\s*(?:\[[^\]]+\]|\\(?:cite[pt]?|parencite|textcite|autocite)\*?(?:\[[^\]]*\])*\{[^}]+\})',tail)
    # Do not accept a matching reference in an unrelated paragraph.
    if not group or key not in set(keys(group.group())):
        return 'expected adjacent citation '+key
    return None


def audit(draft, bib, ledger):
    cited = set(keys(draft.read_text(encoding="utf-8")))
    entries = Counter(re.findall(r"(?im)^\s*@(?!comment\b|string\b|preamble\b)\w+\s*[{(]\s*([^,\s]+)\s*,", bib.read_text(encoding="utf-8")))
    issues = []
    if not cited:
        issues.append("no supported citations found")
    for label, items in (("missing bibliography", cited - entries.keys()),
                         ("uncited entry", entries.keys() - cited),
                         ("duplicate key", {k for k in entries if entries[k] > 1})):
        issues.extend(f"{label}: {k}" for k in sorted(items))
    rows = json.loads(ledger.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("expected an array of evidence records")
    root = ledger.resolve().parent
    manuscript = "\n".join(normalized(block) for block in re.split(r"\n\s*\n",draft.read_text(encoding="utf-8")))
    pairs = []
    checked = set()
    pages = {}
    for i, row in enumerate(rows, 1):
        try:
            key, page, quote = row["key"], row["page"], row["excerpt"]
            if not isinstance(key, str) or not key or type(page) is not int or page < 1:
                raise ValueError("invalid key or page")
            if not isinstance(quote, str) or not normalized(quote):
                raise ValueError("empty excerpt")
            path = (root / row["file"]).resolve()
            if root not in path.parents or path.suffix.lower() not in (".txt", ".md"):
                raise ValueError("expected a local text file under the ledger directory")
            if key not in cited:
                issues.append(f"unused evidence: {key}")
            if path not in pages:
                pages[path] = path.read_text(encoding="utf-8").split("\f")
            content = normalized(pages[path][page - 1])
            pattern = r"(?<!\w)" + re.escape(normalized(quote)) + r"(?!\w)"
            if not re.search(pattern, content):
                raise ValueError(f"excerpt absent on page {page} for {key}")
            if 'secondary' in row:
                original = row['secondary']
                claim = row.get('claim')
                if not isinstance(original, str) or not original.strip() or not isinstance(claim, str):
                    raise ValueError('secondary attribution requires original name and claim')
                if normalized(original).casefold() not in normalized(claim).casefold() or not re.search(
                        r"\b(?:as cited in|as quoted in|citat[oaie] (?:in|da)|riportat[oaie] da|apud)\b", claim, re.I):
                    raise ValueError('secondary attribution missing from claim')
            checked.add(key)
            if 'claim' in row:
                claim = row['claim']
                if not isinstance(claim,str) or not normalized(claim) or normalized(claim) not in manuscript:
                    raise ValueError('claim absent from manuscript')
                problem=claim_link(manuscript,claim,key)
                if problem:
                    issues.append(f"record {i}: {problem}")
                signals = relevance(claim,quote)
                pairs.append(dict(record=i,key=key,signals=signals,manual_review_required=True))
                issues.extend(f"record {i}: {signal}" for signal in signals)
        except (IndexError, KeyError, TypeError, ValueError, OSError) as exc:
            issues.append(f"record {i}: {exc}")
    issues.extend(f"no matched evidence: {k}" for k in sorted(cited - checked))
    return dict(pairs=pairs,cited=sorted(cited), matched=sorted(checked), issues=issues,
                coverage="Keyed citations and supplied excerpts only. Verify identity, claim support and completeness manually.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("draft", "bib", "ledger"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    try:
        result = audit(args.draft, args.bib, args.ledger)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(int(bool(result["issues"])))
