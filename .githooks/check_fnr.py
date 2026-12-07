import json
import re
import subprocess
import sys


CANDIDATE = re.compile(
    rb"(?<![0-9])"
    rb"(?:0[1-9]|[12][0-9]|3[01]|4[1-9]|[56][0-9]|7[01])"
    rb"(?:0[1-9]|1[0-2])[0-9]{7}"
    rb"(?![0-9])"
)
FIRST_WEIGHTS = (3, 7, 6, 1, 8, 9, 4, 5, 2)
SECOND_WEIGHTS = (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)


def valid_checksums(candidate):
    digits = [digit - ord("0") for digit in candidate]
    return all(
        (-sum(digit * weight for digit, weight in zip(digits, weights))) % 11
        == digits[position]
        for weights, position in ((FIRST_WEIGHTS, 9), (SECOND_WEIGHTS, 10))
    )


def scan_staged_files():
    changes = subprocess.check_output(
        [
            "git", "diff", "--cached", "--raw", "--no-abbrev",
            "--no-renames", "--diff-filter=ACMT", "-z",
        ]
    ).split(b"\0")
    findings = 0
    for index in range(0, len(changes) - 1, 2):
        _, mode, _, blob, _ = changes[index].split()
        if mode not in (b"100644", b"100755"):
            continue
        path = changes[index + 1].decode("utf-8", errors="backslashreplace")
        content = subprocess.check_output(["git", "cat-file", "blob", blob])
        for match in CANDIDATE.finditer(content):
            if valid_checksums(match.group()):
                line = content.count(b"\n", 0, match.start()) + 1
                print(
                    f"{json.dumps(path)}:{line}: "
                    "Checksum-valid Norwegian personal identifier detected.",
                    file=sys.stderr,
                )
                findings += 1
    if findings:
        print(
            "Commit blocked. Replace personal identifiers with synthetic IDs "
            "(month +40 or +80) and stage the changes again.",
            file=sys.stderr,
        )
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(scan_staged_files())
