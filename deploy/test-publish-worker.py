import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

spec=importlib.util.spec_from_file_location('worker',Path(__file__).with_name('publish-worker.py'))
w=importlib.util.module_from_spec(spec);spec.loader.exec_module(w)

class WorkerTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();w.QUEUE=Path(self.temp.name)
    def tearDown(self): self.temp.cleanup()
    def queue(self,name='pending.json'): (w.QUEUE/name).write_text('{"id":"test"}')
    def status(self): return json.loads((w.QUEUE/'status.json').read_text())['stage']
    def test_no_job_does_not_build(self):
        with patch.object(w.subprocess,'run') as run: w.run();run.assert_not_called()
    def test_success(self):
        self.queue()
        with patch.object(w.subprocess,'run',return_value=SimpleNamespace(returncode=0)): w.run()
        self.assertEqual(self.status(),'success');self.assertFalse((w.QUEUE/'running.json').exists())
    def test_failure_allows_explicit_retry(self):
        self.queue()
        with patch.object(w.subprocess,'run',return_value=SimpleNamespace(returncode=1)): w.run()
        self.assertEqual(self.status(),'error');self.assertFalse((w.QUEUE/'pending.json').exists())
        self.queue()
        with patch.object(w.subprocess,'run',return_value=SimpleNamespace(returncode=0)): w.run()
        self.assertEqual(self.status(),'success')
    def test_changes_during_build_remain_queued(self):
        self.queue()
        def build(*a,**k): self.queue();return SimpleNamespace(returncode=0)
        with patch.object(w.subprocess,'run',side_effect=build): w.run()
        self.assertTrue((w.QUEUE/'pending.json').exists())
    def test_interrupted_job_recovers(self):
        self.queue('running.json')
        with patch.object(w.subprocess,'run',return_value=SimpleNamespace(returncode=0)): w.run()
        self.assertEqual(self.status(),'success')
    def test_exception_records_failure(self):
        self.queue()
        with patch.object(w.subprocess,'run',side_effect=OSError('test')):
            with self.assertRaises(OSError): w.run()
        self.assertEqual(self.status(),'error')

    def test_planted_status_symlink_is_not_followed(self):
        target=w.QUEUE/'victim.txt';target.write_text('keep')
        (w.QUEUE/'status.tmp').symlink_to(target)
        w.status('build')
        self.assertEqual(target.read_text(),'keep');self.assertEqual(self.status(),'build')
    def test_non_regular_queue_entry_is_discarded(self):
        (w.QUEUE/'pending.json').mkdir()
        with patch.object(w.subprocess,'run') as run: w.run();run.assert_not_called()
        self.assertEqual(self.status(),'error');self.assertFalse((w.QUEUE/'pending.json').exists())
    def test_timeout_records_failure_and_clears_marker(self):
        self.queue()
        with patch.object(w.subprocess,'run',side_effect=w.subprocess.TimeoutExpired('x',1)): w.run()
        self.assertEqual(self.status(),'error');self.assertFalse((w.QUEUE/'running.json').exists())
    def test_sigterm_records_failure_and_clears_marker(self):
        self.queue()
        with patch.object(w.subprocess,'run',side_effect=SystemExit(143)):
            with self.assertRaises(SystemExit): w.run()
        self.assertEqual(self.status(),'error');self.assertFalse((w.QUEUE/'running.json').exists())
    def test_lock_held_gets_specific_message(self):
        self.queue()
        with patch.object(w.subprocess,'run',return_value=SimpleNamespace(returncode=75)): w.run()
        self.assertIn('Another publication',json.loads((w.QUEUE/'status.json').read_text())['message'])

if __name__=='__main__': unittest.main()
