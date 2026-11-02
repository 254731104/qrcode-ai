"""
FAQ answer de-duplication pass.

Problem: every generated type page answered its first FAQ with a "Yes ..." opener.
That mirrors a pattern the service also has, and it makes the AI summary
and the "thin content" signal worse: dozens of pages opening identically reads
as templated output.

What this does: rewrites "Yes, ..." / "Yes. ..." / "No, ..." openers into a form
that leads with the substance instead of the yes/no. The fact is still stated,
just after the useful information.

Patterns handled:
    "Yes, X ..."      -> "X ... " (the yes is implied by the sentence itself)
    "Yes. X ..."      -> "X ... "
    "Yes, and X ..."  -> "X ... "
    "Yes with a ..."  -> "Works with a ..."
    "Yes — X"         -> "X"
    "No. X"           -> "X"
    "No, X"           -> "X"

Only touches the FAQ answer strings in build_types.py / build_types2.py.
Run from the project root:  python _recon/dedupe_faq.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8")

FILES = ["build_types.py", "build_types2.py"]

# "Yes, and X" -> "X" ; "Yes, but X" -> "X" ; "Yes, X" -> "X"
_LEAD_YES = re.compile(
    r'^\s*"Yes(?:,|\\.|\\u2014|, and|, but|, with|, so)?\s+', re.I)


def rewrite_answer(ans):
    """Strip a leading yes/no from an answer and re-case the remainder."""
    if not ans:
        return ans
    out = ans.strip()
    # Only touch answers whose FIRST word is a yes/no affirmation.
    first = out.split(None, 1)[0].lower().strip(",.;")
    if first not in ("yes", "no"):
        return ans

    body = out
    if first == "yes":
        body = re.sub(r"^Yes(?:,|\.|—| and | but | with | so )?\s*", "", body)
    else:
        body = re.sub(r"^No(?:,|\.|—| and | but | with | so )?\s*", "", body)

    if not body:
        return ans

    # Re-case: "free to create..." -> "Free to create..."
    body = body[0].upper() + body[1:]

    # Fix the grammar left behind by removing "Yes and".
    body = body.replace(", and ", ", ")
    body = body.replace(" and ,", ",")

    # A sentence that now starts with a verb still reads fine, but one that
    # starts with "With" or "For" is fine too. Only guard empty results.
    return body


def process(path):
    src = open(path, encoding="utf-8").read()
    lines = src.split("\n")
    out_lines = []
    changed = 0
    in_faq = False
    pending_q = None

    for line in lines:
        if re.match(r"\s*faq=\[", line):
            in_faq = True
            out_lines.append(line)
            continue

        if in_faq:
            if re.match(r"\s*\],?\s*$", line):
                in_faq = False
                pending_q = None
                out_lines.append(line)
                continue

            # Question line: ("Some question?",      -> remember it
            mq = re.match(r'^\s*\(?"([^"]{5,120})",\s*$', line)
            if mq:
                pending_q = mq.group(1)
                out_lines.append(line)
                continue

            # Answer line, single entry: ("Q", "Yes ...")
            ms = re.match(r'^(\s*)\("([^"]+)", "(Yes|No[^"]*)"\),\s*$', line)
            if ms:
                indent, q, raw = ms.groups()
                new = rewrite_answer(raw)
                if new != raw:
                    changed += 1
                out_lines.append(f'{indent}("{q}", "{new}"),')
                continue

            # Answer line, multi-line entry: "Yes ...")   (ends the tuple)
            ma = re.match(r'^(\s*)"(Yes|No[^"]*)"\),\s*$', line)
            if ma:
                indent, raw = ma.groups()
                new = rewrite_answer(raw)
                if new != raw:
                    changed += 1
                out_lines.append(f'{indent}"{new}"),')
                continue

            # Answer line, multi-line entry, tuple continues on this line:
            #   "Yes ...",\n     (comma, no closing paren yet)
            mac = re.match(r'^(\s*)"(Yes|No[^"]*)",\s*$', line)
            if mac:
                indent, raw = mac.groups()
                new = rewrite_answer(raw)
                if new != raw:
                    changed += 1
                out_lines.append(f'{indent}"{new}",')
                continue

        out_lines.append(line)

    open(path, "w", encoding="utf-8").write("\n".join(out_lines))
    return changed


if __name__ == "__main__":
    total = 0
    for f in FILES:
        p = os.path.join(ROOT, "_recon", f)
        n = process(p)
        total += n
        print(f"  {f}: rewrote {n} answers")
    print(f"\n  total rewritten: {total}")
