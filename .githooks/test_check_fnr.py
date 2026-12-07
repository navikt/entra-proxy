import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from check_fnr import CANDIDATE, valid_checksums


HOOK = Path(__file__).with_name("pre-commit").resolve()


def identifier(prefix):
    digits = [int(digit) for digit in prefix]
    for weights in ((3, 7, 6, 1, 8, 9, 4, 5, 2), (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)):
        control = (-sum(digit * weight for digit, weight in zip(digits, weights))) % 11
        if control == 10:
            raise ValueError("Prefix cannot produce a valid identifier")
        digits.append(control)
    return "".join(map(str, digits)).encode()


class CheckFnrTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.directory = Path(self.temporary.name)
        self.environment = {
            key: value for key, value in os.environ.items()
            if not key.startswith("GIT_")
        }
        self.git("init", "--quiet")
        self.valid = identifier("010190001")

    def git(self, *arguments):
        return subprocess.check_output(
            ["git", *arguments], cwd=self.directory, env=self.environment,
            stderr=subprocess.PIPE,
        )

    def stage(self, content, filename="example.txt"):
        (self.directory / filename).write_bytes(content)
        self.git("add", "--", filename)

    def run_hook(self):
        return subprocess.run(
            [str(HOOK)], cwd=self.directory, env=self.environment,
            capture_output=True,
        )

    def commit(self):
        self.git(
            "-c", "user.name=Hook Test", "-c", "user.email=hook@example.invalid",
            "-c", "core.hooksPath=/dev/null", "commit", "--quiet", "-m", "Initial",
        )

    def test_blocks_valid_identifier_without_disclosing_it(self):
        self.stage(b"first line\n" + self.valid)
        result = self.run_hook()
        self.assertEqual(result.returncode, 1)
        self.assertIn(b'"example.txt":2:', result.stderr)
        self.assertNotIn(self.valid, result.stdout + result.stderr)

    def test_blocks_d_number(self):
        self.stage(identifier("410190001"))
        self.assertEqual(self.run_hook().returncode, 1)

    def test_allows_synthetic_identifiers(self):
        for prefix in ("014190001", "018190000"):
            with self.subTest(prefix=prefix):
                synthetic = identifier(prefix)
                self.assertTrue(valid_checksums(synthetic))
                self.stage(synthetic)
                self.assertEqual(self.run_hook().returncode, 0)

    def test_rejects_each_incorrect_control_digit(self):
        for position in (9, 10):
            with self.subTest(position=position):
                invalid = bytearray(self.valid)
                invalid[position] = ord("0") + (invalid[position] - ord("0") + 1) % 10
                self.assertFalse(valid_checksums(invalid))
                self.stage(invalid)
                self.assertEqual(self.run_hook().returncode, 0)

    def test_rejects_control_digit_ten(self):
        self.assertFalse(valid_checksums(b"01019012300"))
        self.stage(b"01019012300")
        self.assertEqual(self.run_hook().returncode, 0)

    def test_requires_numeric_boundaries(self):
        self.stage(b"9" + self.valid + b" " + self.valid + b"9")
        self.assertEqual(self.run_hook().returncode, 0)

    def test_checks_index_not_working_tree(self):
        self.stage(self.valid)
        (self.directory / "example.txt").write_bytes(b"safe")
        self.assertEqual(self.run_hook().returncode, 1)
        self.stage(b"safe")
        (self.directory / "example.txt").write_bytes(self.valid)
        self.assertEqual(self.run_hook().returncode, 0)

    def test_blocks_modified_and_renamed_files(self):
        self.stage(b"safe")
        self.commit()
        self.stage(self.valid)
        self.assertEqual(self.run_hook().returncode, 1)
        self.git("mv", "example.txt", "renamed.txt")
        self.assertEqual(self.run_hook().returncode, 1)

    def test_git_commit_is_blocked_by_installed_hook(self):
        self.git("config", "core.hooksPath", str(HOOK.parent))
        self.stage(self.valid)
        result = subprocess.run(
            [
                "git", "-c", "user.name=Hook Test",
                "-c", "user.email=hook@example.invalid",
                "commit", "--quiet", "-m", "Must be blocked",
            ],
            cwd=self.directory, env=self.environment, capture_output=True,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"Commit blocked.", result.stderr)
        self.assertNotIn(self.valid, result.stdout + result.stderr)

    def test_handles_unusual_filenames_and_binary_content(self):
        self.stage(b"\x00\n" + self.valid, "odd\nname.txt")
        result = self.run_hook()
        self.assertEqual(result.returncode, 1)
        self.assertIn(b'"odd\\nname.txt":2:', result.stderr)

    def test_ignores_deleted_files_and_symlinks(self):
        self.stage(b"safe")
        self.commit()
        self.git("rm", "--quiet", "example.txt")
        (self.directory / "link").symlink_to(self.valid.decode())
        self.git("add", "link")
        self.assertEqual(self.run_hook().returncode, 0)

    def test_candidate_ranges(self):
        for day in range(100):
            for month in range(100):
                with self.subTest(day=day, month=month):
                    candidate = f"{day:02}{month:02}0000000".encode()
                    expected = (
                        (1 <= day <= 31 or 41 <= day <= 71)
                        and 1 <= month <= 12
                    )
                    self.assertEqual(bool(CANDIDATE.fullmatch(candidate)), expected)


if __name__ == "__main__":
    unittest.main()
