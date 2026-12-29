"""Offline fixtures for the optional, untrusted Actions report reader."""
import hashlib
import io
import json
from pathlib import Path
import sys
import unittest
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import skillspector_snapshot as reader

HEAD = 'a' * 40


class SnapshotTest(unittest.TestCase):
    def setUp(self):
        issue = dict(id='YR1', severity='HIGH', location=dict(file='SKILL.md', start_line=9),
                     finding='\x1bhello\u202e', pattern=None)
        self.payload = dict(issues=[issue, issue], analysis_completeness=dict(is_complete=True),
                            execution_successful=True, skill=dict(source='/tmp/example/0'))
        self.skill = dict(root='skills/demo', report='0.json', exit_code=0, state='reported',
                          execution_successful=True, analysis_complete=True, finding_count=2)
        self.manifest = dict(head_sha=HEAD, base_sha='b' * 40, schema_version=1, mode='static-advisory',
                             baseline=None, errors=[], skills=[self.skill])
        self.run = dict(id=10, head_sha=HEAD, head_branch='demo', event='pull_request',
                        workflow_id=370553910, path=reader.WORKFLOW, run_attempt=1,
                        head_repository=dict(id=42, full_name='fork/repo'), status='completed',
                        conclusion='success', repository=dict(id=1134426800, full_name=reader.REPO),
                        pull_requests=[dict(number=7, head=dict(sha=HEAD))])
        self.artifact = dict(id=11, name='skillspector-advisory-7', created_at='12', expired=False,
                             workflow_run=dict(id=10, head_sha=HEAD, head_branch='demo',
                                               repository_id=1134426800, head_repository_id=42))
        self.jobs = [dict(name=name, run_attempt=1, run_id=10, head_sha=HEAD,
                          head_branch='demo', status='completed', conclusion='success',
                          started_at='11', completed_at='13',
                          steps=[dict(name='Scan inert skill snapshots without network', conclusion='success')])
                     for name in ('evidence-ready', 'skillspector-advisory')]

    def collect(self, extra=None, corrupt=False):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
            archive.writestr('manifest.json', json.dumps(self.manifest))
            archive.writestr('0.json', json.dumps(self.payload))
            if extra:
                archive.writestr(extra, '{}')
        data = buffer.getvalue()
        self.artifact.update(size_in_bytes=len(data), digest='sha256:' + hashlib.sha256(data).hexdigest())

        def read(endpoint, binary=False):
            if endpoint.startswith('artifacts?'):
                return dict(artifacts=[self.artifact])
            if endpoint.startswith('workflows/'):
                return dict(total_count=1, workflow_runs=[self.run])
            if endpoint.startswith('runs/'):
                return dict(total_count=2, jobs=self.jobs)
            self.assertEqual(endpoint, 'artifacts/11/zip')
            self.assertTrue(binary)
            return bytes(len(data)) if corrupt else data
        return reader.snapshot(7, read)

    def test_findings(self):
        result = self.collect()
        self.assertEqual(result['status'], 'complete')
        self.assertEqual(result['uniqueFindings'], 1)
        self.assertEqual(result['findings'][0]['context'], 'hello')
        self.assertEqual(result['findings'][0]['path'], 'skills/demo/SKILL.md')
        self.skill.update(exit_code=1, state='scanner-nonzero')
        self.assertEqual(self.collect()['status'], 'scanner-nonzero')
        self.skill.update(exit_code=0, state='partial', analysis_complete=False)
        self.payload['analysis_completeness']['is_complete'] = False
        self.assertEqual(self.collect()['status'], 'partial')

    def test_reject_drift(self):
        for target, key, value in [
            (self.run, 'event', 'push'), (self.run, 'path', 'ci.yml'), (self.run, 'workflow_id', 8),
            (self.run, 'head_sha', 'c'*40), (self.run['pull_requests'][0], 'number', 9),
            (self.jobs[0], 'run_attempt', 2), (self.jobs[1], 'run_id', 8),
            (self.jobs[1]['steps'][0], 'conclusion', 'failure'), (self.artifact, 'created_at', '10'),
            (self.artifact, 'name', 'skillspector-advisory-8'), (self.manifest, 'head_sha', 'd'*40),
            (self.manifest, 'baseline', 'ignore'), (self.skill, 'report', '../0.json'),
            (self.skill, 'finding_count', 0), (self.payload['issues'][0]['location'], 'file', '../../etc'),
        ]:
            with self.subTest(key=key):
                original = target[key]
                target[key] = value
                with self.assertRaises((ValueError, KeyError)):
                    self.collect()
                target[key] = original

    def test_empty_pr_metadata_still_binds_artifact_and_run(self):
        self.run['pull_requests'] = []
        self.assertEqual(self.collect()['pr'], 7)
        self.artifact['workflow_run']['head_repository_id'] = 999
        with self.assertRaises(ValueError):
            self.collect()

    def test_bad_archive(self):
        with self.assertRaises(ValueError):
            self.collect('../x')
        with self.assertRaises(ValueError):
            self.collect(corrupt=True)
        self.payload['extra'] = 'z' * (8 * reader.MIB)
        with self.assertRaises(ValueError):
            self.collect()

    def test_missing_and_expired(self):
        self.assertEqual(reader.snapshot(7, lambda _: dict(artifacts=[]))['status'], 'absent')
        self.artifact['expired'] = True
        self.assertEqual(self.collect()['status'], 'expired')


if __name__ == '__main__':
    unittest.main()
