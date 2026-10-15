import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('watcher', Path(__file__).with_name('watch-content.py'))
watcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(watcher)

class PublicationTests(unittest.TestCase):
    def test_debounce_and_success(self):
        calls = []
        publish = lambda: calls.append(True) or 0
        state = watcher.cycle({}, 'new', 0, publish)
        state = watcher.cycle(state, 'new', 10, publish)
        self.assertEqual(calls, [])
        state = watcher.cycle(state, 'new', 30, publish)
        self.assertEqual(state, {'applied': 'new'})
        watcher.cycle(state, 'new', 60, publish)
        self.assertEqual(len(calls), 1)

    def test_failure_preserves_applied_and_retries(self):
        state = watcher.cycle({'applied': 'old'}, 'new', 0, lambda: 0)
        state = watcher.cycle(state, 'new', 30, lambda: 1)
        self.assertEqual(state['applied'], 'old')
        self.assertEqual(state['retry_at'], 90)
        state = watcher.cycle(state, 'new', 60, lambda: self.fail('early retry'))
        self.assertEqual(watcher.cycle(state, 'new', 90, lambda: 0), {'applied': 'new'})

    def test_edits_during_pending_restart_debounce(self):
        state = watcher.cycle({}, 'a', 0, lambda: 0)
        state = watcher.cycle(state, 'b', 30, lambda: self.fail('unstable content'))
        self.assertEqual(state['since'], 30)
        self.assertEqual(state['pending'], 'b')

    def test_revert_to_live_cancels_pending(self):
        state = {'applied': 'old', 'pending': 'new', 'since': 0}
        self.assertEqual(watcher.cycle(state, 'old', 30, lambda: self.fail('unnecessary build')), {'applied': 'old'})

    def test_change_after_build_is_not_lost(self):
        state = {'applied': 'a'}
        state = watcher.cycle(state, 'b', 0, lambda: 0)
        state = watcher.cycle(state, 'b', 30, lambda: 0)
        state = watcher.cycle(state, 'c', 60, lambda: 0)
        self.assertEqual(state['pending'], 'c')
        self.assertEqual(state['applied'], 'b')

if __name__ == '__main__':
    unittest.main()
