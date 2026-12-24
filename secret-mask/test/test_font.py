"""Shape text with HarfBuzz (what Chrome and Firefox use) and check what gets masked.

Usage: python test/test_font.py    (needs uharfbuzz and fonttools; set HUSH_FONT to test another file)
"""

import os
import random
import string
import unittest
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = Path(__file__).parent.parent
FONT_PATH = os.environ.get("HUSH_FONT", str(ROOT / "dist/HushMono.ttf"))
FONT = hb.Font(hb.Face(hb.Blob.from_file_path(FONT_PATH)))

# ⟦brackets⟧ mark what should be masked. All of these are made up.
SECRETS = [
    "OPENAI_API_KEY=sk-proj-⟦abc123def456ghi789⟧",
    "key is sk-proj-⟦abc123def456ghi789⟧ ok",
    "sk-proj-⟦abc123def456ghi789abc⟧ ",
    "ANTHROPIC_API_KEY: 'sk-ant-api03-⟦abc-DEF_123456789+/=⟧'",
    'AUTH_TOKEN="Bearer sk-⟦abcdefghijklmnop1234⟧"',
    "https://me:ghp_⟦abcdefghijklmnopqrstuvwxyz0123456789⟧@github.com/a/b",
    "SECRET=⟦sk-short⟧",
    "AKIA⟦IOSFODNN7EXAMPLE⟧",
    "ghp_⟦abcdefghijklmnopqrstuvwxyz0123456789⟧",
    "Authorization: Bearer ⟦abcdefghijklmnop1234==⟧",
    'password="⟦correct horse battery⟧" # note',
    r'password="⟦ab\"cd⟧" x',
    '{"accessToken": "⟦abc⟧", "id": 7}',
    "clientSecret: '⟦it is here⟧',",
    "DB_PASSWORD=⟦p@ss,w0rd;!⟧ # note",
    "postgres://admin:⟦hunter2⟧@db.example.com:5432/app",
    "eyJ⟦hbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.abc_def-123⟧.",
    'password := "⟦hunter2⟧"',
    "password:    ⟦hunter2⟧",
    "password   = ⟦hunter2⟧",
    # A quoted value is a secret even in code, and so is a known key without quotes.
    'const password = "⟦hunter2⟧"',
    'self.password = "⟦hunter2⟧"',
    "const key = ghp_⟦abcdefghijklmnopqrstuvwxyz0123456789⟧",
    "PASSWORD=⟦nullify⟧",
    "PASSWORD=⟦await⟧",
]

# Closing punctuation stays readable, with or without a closing quote.
ENDINGS = [
    'password="⟦hunter2⟧";',
    'password="⟦hunter2⟧',
    'password = "⟦hunter2⟧;',
    'login(password="⟦hunter2⟧)',
    'login(password="⟦hunter2⟧);',
    'login(password="⟦hunt)er2);⟧"',
    "login(password=⟦hunter2⟧)",
    "login(password=⟦hunter2⟧, user=bob)",
    "{token: ⟦abc123⟧}",
    "password=⟦hunter2⟧;",
    "password=⟦hun;ter),2⟧;",
]

# Nothing here should be masked.
READABLE = [
    "http://localhost:3000/path",
    "risk-averse-people-do-this-often",
    "pip install sk-learn",
    "npm_config_registry_url=https://example.com",
    "PORT=8080 DEBUG=true NODE_ENV=production",
    "the secret garden, a token gesture",
    'password=""',
    "if (token === null || password == other) {",
    "Token::new() && token => token.id",
    "const token = await getToken()",
    "token = await getToken();",
    "token = getToken()",
    "token = other;",
    "const token = other",
    "let apiKey = config.apiKey;",
    "await login({ password, token: user.token })",
    "login(username: string, password: string): void",
    "token: string | null = null,",
    'api_key = os.environ["API_KEY"]',
    'api_key = os.getenv("API_KEY")',
    "self.token = token",
    "login(password=password, token=user_token)",
    "next_key = last_key + 1",
    "token = previous or None",
    "secret: {",
    "TOKEN=$OTHER",
    'TOKEN="$OTHER"',
    "TOKEN=$(gh auth token)",
    "token: ${{ secrets.GITHUB_TOKEN }}",
    "postgres://{user}:{password}@{host}/db",
    "https://example.com?token={token}",
    'log("token: " + token)',
    'input("Password: ")',
    'printf("token=%s", token)',
    "$token = $request->token;",
]


def shape(text):
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(FONT, buffer, {})
    return buffer.glyph_infos


def font_mask(text):
    """The text with a dot for every character the font masks."""
    # The cluster is the index of the character a glyph came from. A ligature
    # joins several characters into one glyph, so there can be fewer glyphs.
    masked = {info.cluster for info in shape(text)
              if FONT.glyph_to_string(info.codepoint).startswith("mask.")}
    return "".join("•" if i in masked else char for i, char in enumerate(text))


def random_password(rng, symbols):
    return "".join(rng.choices(string.ascii_letters + string.digits + symbols, k=rng.randint(10, 24)))


class MaskTest(unittest.TestCase):
    def test_unfinished_keys_keep_their_shaping_context(self):
        # Chrome may cache everything before the last safe boundary as we type.
        for text in ("sk-proj-abc123def456ghi789abc", "ghp_abc123def456ghi789",
                     "Bearer abc123def456ghi789", 'password = "hunter2', "postgres://me:hunter2"):
            for n in range(2, len(text) + 1):
                with self.subTest(prefix=text[:n]):
                    last = shape(text[:n])[-1]
                    self.assertTrue(last.flags & hb.GlyphFlags.UNSAFE_TO_BREAK)

    def test_marked_cases(self):
        for case in SECRETS + ENDINGS:
            parts = case.replace("⟧", "⟦").split("⟦")
            expected = "".join("•" * len(p) if i % 2 else p for i, p in enumerate(parts))
            with self.subTest(case):
                self.assertEqual(font_mask("".join(parts)), expected)

    def test_code_stays_readable(self):
        for case in READABLE:
            with self.subTest(case):
                self.assertEqual(font_mask(case), case)

    def test_sample_text_shows_masking(self):
        """Font Book shows the sample on three lines, or on one with spaces between."""
        sample = TTFont(FONT_PATH)["name"].getDebugName(19)
        masked = ['password="•••••••"', "sk-••••••••••••••••", "token = getToken()"]
        self.assertEqual([font_mask(line) for line in sample.split("\n")], masked)
        self.assertEqual(font_mask(sample.replace("\n", " ")), " ".join(masked))

    def test_any_length_stays_masked(self):
        for text, visible in (("ghp_" + "a1" * 2000, 4), ("x://u:" + "p" * 90 + "@h", 8)):
            self.assertEqual(font_mask(text).count("•"), len(text) - visible)

    def test_random_passwords_are_not_mistaken_for_code(self):
        rng = random.Random(7)
        forms = ["PASSWORD={}", "password: {}", "password = {}", 'password="{}"', "'password': '{}'"]
        for symbols, allowed in (("", 0), ("!@#$%^&*-_", 0.0005), ("!@#$%^&*-_=+()[]{};:,.<>/?|~", 0.002)):
            shown = 0
            for index in range(20000):
                password = random_password(rng, symbols)
                before, after = forms[index % len(forms)].split("{}")
                masked = font_mask(before + password + after)[len(before):]
                shown += not masked.startswith("•" * len(password.rstrip(",;)]}")))
            with self.subTest(symbols):
                self.assertLessEqual(shown / 20000, allowed)


if __name__ == "__main__":
    unittest.main()
