"""Portable offline regression checks. Run python3 -B scripts/test_local.py."""
import json
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

import citation_audit
import doi_audit
import paired_review
import semantic_review
import pair_inference

HERE = Path(__file__).resolve().parent


class LocalChecks(unittest.TestCase):
    def test_citation_location(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            draft, bib, ledger = [d / n for n in ('draft.md', 'sources.bib', 'ledger.json')]
            draft.write_text('The rate fell. [@a]')
            bib.write_text('@article{a, title={Example}}')
            (d / 'note.txt').write_text('Other evidence.\fThe rate fell.')
            for page in [1, 2]:
                ledger.write_text(json.dumps([dict(key='a', file='note.txt', page=page,
                                                  excerpt='The rate fell.', claim='The rate fell.')]))
                result = citation_audit.audit(draft, bib, ledger)
                self.assertEqual(bool(result['issues']), page == 1)
            draft.write_text('The rate fell. [@b]')
            self.assertTrue(citation_audit.audit(draft, bib, ledger)['issues'])

    def test_metadata(self):
        row = dict(doi='10.1234/test', year=2020, first_author='B', title='Sample')
        doc = {'message': {'DOI': row['doi'], 'author': [{'family':'B'}],
                           'title':['Sample'], 'issued':{'date-parts':[[2020]]}}}
        self.assertEqual(doi_audit.compare(row, doc)['issues'], [])
        self.assertIn('year', doi_audit.compare(dict(row, year=2021), doc)['issues'])

    def test_disagreement(self):
        items = [dict(before='Some', after='All', expected='revise')]
        sheet = paired_review.sheet(items)
        self.assertNotIn('expected', sheet[0])
        a = dict(id=sheet[0]['id'], decision='accept', reason='test')
        b = dict(a, decision='revise', reason='scope changed')
        self.assertEqual(paired_review.reconcile(items, [a], [b])[0]['decision'], 'uncertain')
        with self.assertRaises(ValueError):
            paired_review.reconcile(items, [a], [])

    def test_offline(self):
        self.assertIs(pair_inference.infer, semantic_review.infer)
        with self.assertRaises(ValueError):
            semantic_review.infer('en', [('', 'text')], HERE)
        def score(a, b):
            return {'label': 'entailment' if b in a else 'neutral'}
        self.assertTrue(semantic_review.review([dict(before='One case', after='One')], score, 'rewrite')[0]['flag'])
        self.assertFalse(semantic_review.review([dict(excerpt='One case', claim='One')], score, 'evidence')[0]['flag'])


if (HERE / 'result_audit.py').exists():
    import result_audit

    class ResultChecks(unittest.TestCase):
        def test_direction(self):
            spec = [dict(id='effect', template='Gain {{delta|1}} points.')]
            data = dict(delta=-1.5)
            self.assertFalse(result_audit.check('Gain -1.5 points.', data, spec)['issues'])
            self.assertTrue(result_audit.check('Gain 1.5 points.', data, spec)['issues'])


if (HERE / 'review_flow.py').exists():
    import review_flow

    class FlowChecks(unittest.TestCase):
        def test_export(self):
            rows = [dict(id='a', title='=Example', source='A & B', decision='included',
                         study='S', design='Survey', finding='Observed', limits='Sample', locator='p. 1')]
            rows += [dict(rows[0], id='b'), dict(id='c', title='Excluded', source='A & B',
                                                 decision='full_excluded', reason='Wrong <year>')]
            with tempfile.TemporaryDirectory() as tmp:
                for lang, label in [('it','Studi distinti'), ('en','Distinct studies')]:
                    d = Path(tmp) / lang
                    stats = review_flow.export(rows, d, lang)
                    self.assertEqual((stats['reports'], stats['studies']), (2,1))
                    svg = ET.parse(d / 'flow.svg').getroot()
                    self.assertEqual(svg.attrib['lang'], lang)
                    self.assertIn(label + ' · 1', ''.join(svg.itertext()))
                    self.assertIn('Wrong <year>', ''.join(svg.itertext()))
                    self.assertIn("'=Example", (d / 'matrix.csv').read_text())
                self.assertEqual((Path(tmp)/'it/flow.json').read_bytes(), (Path(tmp)/'en/flow.json').read_bytes())


if __name__ == '__main__':
    unittest.main()
