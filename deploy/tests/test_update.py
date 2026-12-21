import hashlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, call, patch
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import update as cd

SHA = "abcde" * 8
OTHER = "f" * 40


def archive(files):
    stream = io.BytesIO()
    with ZipFile(stream, "w") as zip_file:
        for name, data in files.items():
            zip_file.writestr(name, data)
    return stream.getvalue()


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        state = root / ".cache/cd"
        state.mkdir(parents=True)
        self.start_patch("ROOT", root)
        self.start_patch("STATE", state)
        self.api = self.start_patch("github", Mock())
        self.docker = self.start_patch("dc", Mock())
        self.https = self.start_patch("smoke", Mock())
        self.backup = self.start_patch("backup", Mock())
        self.files = {}
        for path in cd.PROTECTED:
            local = root / path
            local.parent.mkdir(parents=True, exist_ok=True)
            local.write_bytes(b"base\r\n")
            self.files["troday/" + path] = b"base\n"
        self.run_info = dict(head_sha=SHA, head_branch="main", event="push", status="completed",
                             conclusion="success", id=123, run_attempt=2,
                             repository={"id": 1}, head_repository={"id": 1})
        self.bundle = dict(id=4, name=f"troday-{SHA}-2", expired=False)
        self.prepare()

    def start_patch(self, name, value):
        stub = patch.object(cd, name, value)
        self.addCleanup(stub.stop)
        return stub.start()

    def prepare(self, latest=SHA):
        data = archive({"troday-deploy.zip": archive(self.files)})
        self.bundle["digest"] = "sha256:" + hashlib.sha256(data).hexdigest()
        self.api.side_effect = [
            {"commit": {"sha": SHA}}, {"workflow_runs": [self.run_info]},
            {"artifacts": [self.bundle]}, data, {"commit": {"sha": latest}},
            {"commit": {"sha": latest}},
        ]

    def test_untrusted_or_incomplete_runs_never_deploy(self):
        for key, value in (("head_sha", OTHER), ("head_branch", "dev"), ("event", "pull_request"),
                           ("status", "in_progress"), ("conclusion", "failure"),
                           ("head_repository", {"id": 2})):
            with self.subTest(key=key):
                self.api.side_effect = [{"workflow_runs": [{**self.run_info, key: value}]}]
                self.assertIsNone(cd.artifact_for(SHA))
        self.docker.assert_not_called()

    def test_missing_expired_or_previous_attempt(self):
        for items in ([], [dict(self.bundle, expired=True)], [dict(self.bundle, name=f"troday-{SHA}-1")]):
            self.api.side_effect = [{"workflow_runs": [self.run_info]}, {"artifacts": items}]
            self.assertIsNone(cd.artifact_for(SHA))

    def test_protected_database_change(self):
        self.files["troday/BE/schema.sql"] = b"new schema"
        self.prepare()
        with self.assertRaisesRegex(RuntimeError, "schema.sql"):
            cd.update()
        self.backup.assert_not_called()
        self.docker.assert_not_called()

    def test_bad_digest(self):
        self.bundle["digest"] = ""
        with self.assertRaisesRegex(ValueError, "checksum"):
            cd.update()
        self.docker.assert_not_called()

    def test_traversal(self):
        self.files["troday/../../outside"] = b"bad"
        self.prepare()
        with self.assertRaisesRegex(ValueError, "Unsafe"):
            cd.update()
        self.docker.assert_not_called()

    def test_newer_commit_stops_rollout(self):
        self.prepare(OTHER)
        cd.update()
        self.backup.assert_not_called()
        self.assertFalse(cd.read("current"))

    def test_success_no_repeat_and_manual_rollback(self):
        cd.update()
        self.assertEqual(cd.read("current"), SHA)
        self.assertEqual(cd.read("previous"), "bootstrap")
        override = json.loads((cd.STATE / "releases" / SHA / "images.json").read_text())
        self.assertEqual(set(override["services"]), {"web", "be", "ai"})
        self.assertEqual(override["services"]["be"]["image"], "troday-be:" + SHA)
        self.api.side_effect = [{"commit": {"sha": SHA}}]
        cd.update()
        self.backup.assert_called_once()
        cd.update(rollback=True)
        self.assertEqual(cd.read("current"), "bootstrap")
        self.assertEqual(cd.read("blocked"), SHA)
        self.api.side_effect = [{"commit": {"sha": SHA}}]
        cd.update()
        self.assertEqual(self.backup.call_count, 2)

    def test_build_failure_keeps_running_version_and_retry_can_succeed(self):
        self.docker.side_effect = [None, RuntimeError("build failed")]
        with self.assertRaisesRegex(RuntimeError, "build failed"):
            cd.update()
        self.backup.assert_not_called()
        self.assertFalse(cd.read("current"))
        self.assertEqual(cd.read("blocked"), SHA)
        self.docker.side_effect = None
        # The verified source was already staged before the build failed.
        self.api.side_effect = [
            {"commit": {"sha": SHA}}, {"workflow_runs": [self.run_info]},
            {"artifacts": [self.bundle]}, {"commit": {"sha": SHA}}, {"commit": {"sha": SHA}},
        ]
        cd.update(retry=True)
        self.assertEqual(cd.read("current"), SHA)
        self.assertFalse(cd.read("blocked"))

    def test_backup_failure_leaves_current(self):
        self.backup.side_effect = RuntimeError("backup")
        with self.assertRaisesRegex(RuntimeError, "backup"):
            cd.update()
        self.docker.assert_has_calls([call("build", s, version=SHA) for s in cd.SERVICES])
        self.assertFalse(cd.read("pending"))
        self.assertEqual(cd.read("blocked"), SHA)
        self.https.assert_not_called()

    def test_new_commit_during_backup_skips_switch(self):
        self.api.side_effect = [*list(self.api.side_effect)[:-1], {"commit": {"sha": OTHER}}]
        cd.update()
        self.backup.assert_called_once()
        self.https.assert_not_called()
        self.assertFalse(cd.read("pending"))

    def test_bad_https_restores_old_version(self):
        self.https.side_effect = [RuntimeError("unhealthy"), None]
        with self.assertRaisesRegex(RuntimeError, "unhealthy"):
            cd.update()
        self.assertEqual(cd.read("current"), "bootstrap")
        self.assertEqual(cd.read("blocked"), SHA)
        self.assertFalse(cd.read("pending"))
        self.assertEqual(self.docker.call_args.kwargs["version"], "bootstrap")

    def test_interrupted_release_recovers_before_network(self):
        cd.write("pending", json.dumps(dict(old="bootstrap", new=SHA, previous="")))
        cd.update()
        self.api.assert_not_called()
        self.assertEqual(cd.read("current"), "bootstrap")
        self.assertFalse(cd.read("pending"))


if __name__ == "__main__":
    unittest.main()
