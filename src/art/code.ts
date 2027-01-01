/**
 * The function that answers the hero's question, from Architect's own source
 * (AccessPolicy.check). The hero draws one bar per word, so indents and word
 * lengths are true to the code.
 */
export const CODE: readonly string[] = [
  "def check(self, ref: str) -> Access:",
  "    \"\"\"Resolve a user/model supplied path and decide whether it may be read.\"\"\"",
  "    ref = ref.strip()",
  "    if not ref or \"\\x00\" in ref:",
  "        return Access(ref, None, \"empty or invalid path\")",
  "    candidate = Path(ref)",
  "    if not candidate.is_absolute():",
  "        candidate = self.root / ref",
  "    try:",
  "        resolved = candidate.resolve()",
  "    except (OSError, RuntimeError) as exc:",
  "        return Access(ref, None, f\"cannot resolve path: {exc}\")",
  "    rel = self.relative(resolved)",
  "    if rel is None or rel == \".\":",
  "        return Access(ref, None, \"outside the project\")",
  "    # Check both the name used and the symlink target, so a link named",
  "    # `notes.txt` pointing at `.env` is still refused.",
  "    lexical = self.relative(Path(os.path.normpath(candidate)))",
  "    for name in (rel, lexical):",
  "        if name is None or name == \".\":",
  "            continue",
  "        reason = self.hidden_reason(name)",
  "        if reason:",
  "            return Access(rel, None, reason)",
]

/** Lines that hold the answer. */
export const isAnswer = (line: string) => line.includes('reason')
