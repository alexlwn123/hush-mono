"""Turns patterns.py into OpenType feature code.

Every rule replaces a character's glyph with another one. Contextual lookups run left
to right and see glyphs they have already replaced, so glyphs double as state: a mask
glyph means "still inside a secret", a tagged "=" means "a secret value may follow".
"""

from patterns import (
    CLOSERS, DECLARATIONS, EXPANDING_QUOTES, LEADING_KEYWORDS, OBJECTS, OPERATORS, PLACEHOLDERS,
    QUOTED_REFERENCES, REFERENCES, SAME_NAMES, SECRET_NAMES, SHORT_CALL_STARTS, TOKEN_PREFIXES, WHOLE_WORDS,
)

PREFIX_CHARS = sorted({char for prefix, _, _ in TOKEN_PREFIXES for char in prefix})

MAX_URL_USER = 24
MAX_URL_PASSWORD = 40  # a longer password is masked without looking for its "@"
MAX_IDENTIFIER = 32
MAX_CLOSERS = 4  # a longer run of closing punctuation is treated as part of the value

# Each quoted state has a twin meaning "the previous character was a backslash".
QUOTES = {"dq": '"', "sq": "'", "bt": "`"}
MASKS = ["mask.value", "mask.url", "mask.token",
         *(f"mask.{q}" for q in QUOTES), *(f"mask.{q}.esc" for q in QUOTES)]

# Tagged copies that look the same as the character they stand for.
VALUE_TAGS = {"=": "equal.name", ":": "colon.name", " ": "blank.name"}  # any value is a secret
CODE_TAGS = {"=": "equal.code", ":": "colon.code", " ": "blank.code"}  # only a quoted value is
URL_COLON = "colon.url"  # a password may follow
TAGGED = [*VALUE_TAGS.items(), *CODE_TAGS.items(), (":", URL_COLON)]

# A readable prefix is drawn with ".keep" copies of its letters. Inside a value the
# copy also remembers which kind of value it is in, as the mask glyphs do.
KEEP_STATES = ["value", *QUOTES]


def keep_name(glyph, state=None):
    return f"{glyph}.keep.{state}" if state else f"{glyph}.keep"


def lookup_name(target):
    return f"TO_{target.replace('.', '_')}"


class Rules:
    def __init__(self, cmap):
        self.cmap = cmap
        self.prefix_glyphs = [self.glyph(c) for c in PREFIX_CHARS]
        self.classes = self.build_classes()

    def build_classes(self):
        keep = {keep_name(g) for g in self.prefix_glyphs}
        blank = {self.cmap[c] for c in (0x20, 0xA0) if c in self.cmap}
        spaces = blank | {keep_name(g) for g in blank if g in self.prefix_glyphs} | {
            VALUE_TAGS[" "], CODE_TAGS[" "]}
        quotes = {self.glyph(q) for q in QUOTES.values()}
        closers = {self.glyph(c) for c in CLOSERS}
        every = set(self.cmap.values()) | keep | {tag for _, tag in TAGGED if tag != URL_COLON}
        alnum = self.ascii(str.isalnum)
        joiners = {self.glyph("_"), self.glyph("-")}
        value = every - spaces - quotes
        identifier = alnum | {self.glyph("_"), self.glyph("$")}
        snake = self.ascii(str.islower) | {self.glyph("_")}
        variable = self.ascii(lambda c: c.isupper() or c.isdigit()) | {self.glyph("_")}
        colons = {self.glyph(":"), VALUE_TAGS[":"], CODE_TAGS[":"]}
        slash, at = self.glyph("/"), self.glyph("@")
        return {
            "ANY": every | {URL_COLON},
            "ASCII_NONSPACE": {self.cmap[c] for c in range(33, 127)},
            "V": value,
            "V_OPEN": value - closers,
            "CLOSER": closers,
            "AFTER_CLOSER": every - closers,
            "SYMBOL": value - alnum - keep,
            # What may not directly follow a whole-word keyword such as "null".
            "GLUE": value - closers - {self.glyph(c) for c in "|[<(?&>"},
            "ALNUM": alnum,
            "DIGIT": self.ascii(str.isdigit),
            "ALPHA": self.ascii(str.isalpha) | {self.glyph("_")},
            "LOWER": self.ascii(str.islower) | {self.glyph("_"), self.glyph(".")},
            "VARIABLE": variable,
            "NOT_AFTER_VARIABLE": value - closers - variable - {self.glyph(c) for c in "/.:-"},
            "SNAKE": snake,
            "NOT_AFTER_SNAKE": value - closers - snake - {self.glyph(c) for c in "/.:-"},
            "UPNUM": self.ascii(lambda c: c.isupper() or c.isdigit()),
            "IDENT": identifier,
            "PATH": alnum | {self.glyph(c) for c in "_$.?"},
            "OPENER": {self.glyph(c) for c in "({!"},
            "INDEX": quotes | self.ascii(str.isdigit),
            "T0": alnum | joiners,
            "T0_OR_KEEP": alnum | joiners | (keep - spaces),
            "T0_JOIN": {self.glyph(c) for c in ".+/"},
            "KEEP": keep,
            "USER": value - colons - {slash, at},
            "PASS": (value | {URL_COLON}) - {slash, at},
            "SPACE": blank,
            "SEPARATOR": {VALUE_TAGS["="], VALUE_TAGS[":"]},
            "VALUE_START": {*VALUE_TAGS.values()},
            "QUOTE_START": {*VALUE_TAGS.values(), *CODE_TAGS.values()},
            **{f"IN_{q}": every - closers - {self.glyph(c), self.glyph("\\")} for q, c in QUOTES.items()},
            **{f"KEEP_{state}": {keep_name(g, state) for g in self.prefix_glyphs} for state in KEEP_STATES},
        }

    def ascii(self, test):
        return {self.cmap[c] for c in range(33, 127) if test(chr(c))}

    def glyph(self, char):
        return self.cmap[ord(char)]

    def literal(self, text):
        return " ".join(self.glyph(c) for c in text)

    def any_case(self, text):
        return " ".join(
            f"[{self.glyph(c.lower())} {self.glyph(c.upper())}]" if c.isalpha() else self.glyph(c)
            for c in text
        )

    def editing_context(self):
        """Keep partially typed keys together when a browser reuses shaped text.

        Until a prefix has enough characters after it, the masking rules don't match.
        Chrome can then reuse the prefix and shape just the last two letters on the
        next keystroke. A matching no-op context marks the boundary unsafe to break
        in HarfBuzz, without changing the glyphs, advances, or cursor positions.
        """
        yield "ignore sub @ASCII_NONSPACE @ASCII_NONSPACE';"

        # Keep context across spaces only where an unfinished pattern needs it.
        quotes = f"[{self.literal(''.join(QUOTES.values()))}]"
        yield "ignore sub @SPACE @SPACE';"
        yield f"ignore sub @SPACE {quotes}';"
        for name in map(self.any_case, SECRET_NAMES):
            yield f"ignore sub {name} @SPACE';"
            yield f"ignore sub {name} {quotes} @SPACE';"

        # "Bearer " and "const " need the first character of the next word.
        starts = [(prefix, kind) for prefix, kind, _ in TOKEN_PREFIXES]
        starts.extend((word, "IDENT") for word in DECLARATIONS)
        for prefix, kind in starts:
            if prefix.endswith(" "):
                yield f"ignore sub {self.literal(prefix[:-1])} @SPACE';"
                yield f"ignore sub {self.literal(prefix)} @{kind}';"

    # --- Which "=" and ":" may introduce a secret ---

    def separator_rules(self):
        """Tag the = or : after a secret's name, so later lookups need not test every name."""
        equal, colon, greater = (self.glyph(c) for c in "=:>")
        # Operators, not assignments: "token == x", "token === x", "token => x", "Token::new"
        yield f"ignore sub {equal}' [{equal} {greater}] @SPACE;"
        yield f"ignore sub {equal}' {equal} {equal} @SPACE;"
        yield f"ignore sub {colon}' {colon};"
        yield f"ignore sub {colon}' {equal} @SPACE;"
        for name in map(self.any_case, SECRET_NAMES):
            for close in ("", f"[{self.glyph(QUOTES['dq'])} {self.glyph(QUOTES['sq'])}]"):
                for spaces in ("", "@SPACE", "@SPACE @SPACE", "@SPACE @SPACE @SPACE"):
                    for char in "=:":
                        yield f"sub {name} {close} {spaces} {self.glyph(char)}' lookup {lookup_name(VALUE_TAGS[char])};"
            for space in ("", "@SPACE"):  # Go's "token := x"
                yield f"sub {name} {space} {colon} {equal}' lookup {lookup_name(VALUE_TAGS['='])};"

    def code_rules(self):
        """Look ahead from each tagged = or : and clear or narrow the tag if code follows."""
        for space in ("", "@SPACE"):
            yield from self.message_rules(space)
        yield from self.declaration_rules()
        for space in ("", "@SPACE"):
            yield from self.reference_rules(space)
            yield from self.call_rules(space)
            yield from self.keyword_rules(space)
            yield from self.same_name_rules(space)
        yield from self.statement_rules()
        for space in ("", "@SPACE"):
            # A lone symbol: "secret: {", "token: |"
            yield f"ignore sub @SEPARATOR' {space} @SYMBOL @V;"
            yield f"sub @SEPARATOR' lookup TO_CODE {space} @SYMBOL;"

    def message_rules(self, space):
        """The quote after the separator ends a string: log("token: " + x), input("Password: ")"""
        clear = f"sub @SEPARATOR' lookup TO_PLAIN {space}"
        for name, char in QUOTES.items():
            quote = self.glyph(char)
            for operator in "+%":
                yield f"{clear} {quote} @SPACE {self.glyph(operator)};"
            yield f"{clear} {quote} {self.glyph(',')} @SPACE;"
            if name in EXPANDING_QUOTES:
                for reference in QUOTED_REFERENCES:
                    yield f"{clear} {quote} {self.literal(reference)};"
                yield from self.variable_rules("TO_PLAIN", f"{space} {quote}", "VARIABLE")
            for closers in ("", "@CLOSER", "@CLOSER @CLOSER"):
                yield f"ignore sub @SEPARATOR' {space} {quote} {self.glyph(')')} {closers} @V_OPEN;"
            yield f"{clear} {quote} {self.glyph(')')};"

    def declaration_rules(self):
        for keyword in DECLARATIONS:
            for length in range(3, MAX_IDENTIFIER + 1):
                for space in ("", "@SPACE"):
                    yield (f"sub {self.literal(keyword)} {'@IDENT ' * length} {space} "
                           f"@SEPARATOR' lookup TO_CODE;")

    def variable_rules(self, target, before, kind):
        """$NAME, unless a character that cannot follow a variable shows it is a password."""
        dollar = self.glyph("$")
        for length in range(1, MAX_IDENTIFIER + 1):
            yield f"ignore sub @SEPARATOR' {before} {dollar} {f'@{kind} ' * length} @NOT_AFTER_{kind};"
        yield f"sub @SEPARATOR' lookup {target} {before} {dollar} @{kind} @{kind};"

    def reference_rules(self, space):
        narrow = f"sub @SEPARATOR' lookup TO_CODE {space}"
        for reference in REFERENCES:
            yield f"{narrow} {self.literal(reference)};"
        for placeholder in map(self.literal, PLACEHOLDERS):
            yield f"ignore sub @SEPARATOR' {space} {placeholder} @V_OPEN;"
            yield f"{narrow} {placeholder};"
        for length in range(1, MAX_IDENTIFIER + 1):  # token={token}
            template = f"{self.glyph('{')} @ALPHA {'@PATH ' * (length - 1)} {self.glyph('}')}"
            yield f"ignore sub @SEPARATOR' {space} {template} @ALNUM;"
            yield f"{narrow} {template};"
        yield from self.variable_rules("TO_CODE", space, "VARIABLE")
        if space:
            yield from self.variable_rules("TO_CODE", space, "SNAKE")
            for length in range(1, MAX_IDENTIFIER + 1):  # PHP's "$token = $request->token"
                yield f"{narrow} {self.glyph('$')} {'@IDENT ' * length} {self.literal('->')};"

    def call_rules(self, space):
        """getToken(, os.getenv(, data["token"]"""
        any_name = "@ALPHA @LOWER @LOWER @LOWER"
        for rest in range(MAX_IDENTIFIER - 3):
            for opener in ("", "@OPENER"):
                name = f"sub @SEPARATOR' lookup TO_CODE {space} {opener} {any_name} {'@PATH ' * rest}"
                yield f"{name} {self.glyph('(')};"
                yield f"{name} {self.glyph('[')} @INDEX;"
            for start in map(self.literal, SHORT_CALL_STARTS):
                yield f"sub @SEPARATOR' lookup TO_CODE {space} {start} {'@PATH ' * rest} {self.glyph('(')};"

    def keyword_rules(self, space):
        for opener in ("", "@OPENER"):
            narrow = f"sub @SEPARATOR' lookup TO_CODE {space} {opener}"
            for word in LEADING_KEYWORDS:
                yield f"{narrow} {self.literal(word)} @SPACE;"
            for word in OBJECTS:
                yield f"{narrow} {self.literal(word)} {self.glyph('.')} @ALPHA;"
                yield f"{narrow} {self.literal(word)} {self.glyph('?')} {self.glyph('.')};"
        # Longest first: an "ignore" ends the search, and "str" must not hide "string".
        for word in sorted(WHOLE_WORDS, key=len, reverse=True):
            yield f"ignore sub @SEPARATOR' {space} {self.literal(word)} @GLUE;"
            yield f"sub @SEPARATOR' lookup TO_CODE {space} {self.literal(word)};"

    def same_name_rules(self, space):
        """login(password=password, token=user_token)"""
        for name in map(self.any_case, SAME_NAMES):
            for before in range(MAX_IDENTIFIER // 2):
                for closer in ",)":
                    yield (f"sub @SEPARATOR' lookup TO_CODE {space} {'@PATH ' * before} {name} "
                           f"{self.glyph(closer)};")

    def statement_rules(self):
        """Values that are only code when there is a space after the separator."""
        code = "sub @SEPARATOR' lookup TO_CODE @SPACE"
        for digits in ("@DIGIT", "@DIGIT @DIGIT"):  # key = 0
            yield f"ignore sub @SEPARATOR' @SPACE {digits} @V_OPEN;"
            for closers in ("@CLOSER", "@CLOSER @CLOSER"):
                yield f"ignore sub @SEPARATOR' @SPACE {digits} {closers} @V_OPEN;"
            yield f"{code} {digits};"
        for length in range(1, MAX_IDENTIFIER + 1):
            name = f"@ALPHA {'@PATH ' * (length - 1)}"
            for operator in OPERATORS:  # key = last + 1
                yield f"{code} {name} @SPACE {self.literal(operator)} @SPACE;"
            yield f"{code} {self.glyph('(')} {name} {self.glyph(',')} @SPACE;"  # key = (a, b)
            # token = other;    with nothing after it
            value = f"@SPACE {name} {self.glyph(';')}"
            yield f"ignore sub @SEPARATOR' {value} @ANY;"
            yield f"sub @SEPARATOR' lookup TO_CODE {value};"

    def spacing_rules(self):
        """Carry the tag across any number of spaces."""
        for tags in (VALUE_TAGS, CODE_TAGS):
            tagged = " ".join(tags.values())
            yield f"sub [{tagged}] @SPACE' lookup {lookup_name(tags[' '])};"

    # --- What to mask ---

    def prefix_rules(self):
        for prefix, kind, count in TOKEN_PREFIXES:
            glyphs = [self.glyph(c) for c in prefix]
            yield f"ignore sub @T0_OR_KEEP {' '.join(f'{g}{chr(39)}' for g in glyphs)};"
            marked = " ".join(f"{g}' lookup TO_keep" for g in glyphs)
            yield f"sub {marked} {f'@{kind} ' * count};"

    def closer_rules(self, before, mask, after):
        """Mask closing punctuation only if more of the value follows it."""
        for more in range(MAX_CLOSERS):
            yield f"sub {before} @CLOSER' lookup {mask} {'@CLOSER ' * more} {after};"
        yield f"sub {before} @CLOSER' lookup {mask} {'@CLOSER ' * MAX_CLOSERS};"

    def value_rules(self):
        backslash = self.glyph("\\")
        for q, char in QUOTES.items():
            opening = f"@QUOTE_START {self.glyph(char)}"
            for before in (opening, f"@KEEP_{q}"):
                yield f"sub {before} @KEEP' lookup TO_keep_{q};"
            for before in (f"mask.{q}", f"@KEEP_{q}", opening):
                yield f"sub {before} @IN_{q}' lookup TO_mask_{q};"
                yield f"sub {before} {backslash}' lookup TO_mask_{q}_esc;"
                # At the end of the line there is no closing quote left to come.
                yield from self.closer_rules(before, f"TO_mask_{q}", "@AFTER_CLOSER")
            yield f"sub mask.{q}.esc @ANY' lookup TO_mask_{q};"
        for before in ("@VALUE_START", "@KEEP_value"):
            yield f"sub {before} @KEEP' lookup TO_keep_value;"
        for before in ("mask.value", "@KEEP_value", "@VALUE_START"):
            yield f"sub {before} @V_OPEN' lookup TO_mask_value;"
            yield from self.closer_rules(before, "TO_mask_value", "@V_OPEN")

    def url_colon_rules(self):
        """Tag the colon in ://user: so URLS need not repeat every username length."""
        colon = self.glyph(":")
        for user in range(MAX_URL_USER + 1):
            yield (f"sub [{colon} {URL_COLON}] {self.literal('//')} {'@USER ' * user}"
                   f"{colon}' lookup {lookup_name(URL_COLON)};")

    def url_rules(self):
        yield "sub mask.url @PASS' lookup TO_mask_url;"
        # A password that is a known token keeps its prefix; TOKENS masks the rest.
        yield f"ignore sub {URL_COLON} @KEEP';"
        # A brace is not valid in a URL, so this is a template: ://{user}:{password}@
        yield f"ignore sub {URL_COLON} {self.glyph('{')}';"
        yield f"ignore sub {URL_COLON} {self.glyph('$')}' {self.glyph('{')};"
        for rest in range(MAX_URL_PASSWORD):
            yield f"sub {URL_COLON} @PASS' lookup TO_mask_url {'@PASS ' * rest}{self.glyph('@')};"
        yield f"sub {URL_COLON} @PASS' lookup TO_mask_url {'@PASS ' * MAX_URL_PASSWORD};"

    def token_rules(self):
        yield "sub mask.token @T0_OR_KEEP' lookup TO_mask_token;"
        yield "sub mask.token @T0_JOIN' lookup TO_mask_token @T0_OR_KEEP;"
        yield f"sub mask.token {self.glyph('=')}' lookup TO_mask_token;"  # base64 padding
        yield "sub @KEEP @T0' lookup TO_mask_token;"

    def untag_rules(self):
        """Give readable characters their normal glyphs back, so ligatures still work."""
        for char, tag in TAGGED:
            yield f"sub {tag} by {self.glyph(char)};"
        for glyph in self.prefix_glyphs:
            for state in (None, *KEEP_STATES):
                yield f"sub {keep_name(glyph, state)} by {glyph};"

    # --- Output ---

    def swaps(self):
        """The one-for-one replacements that the contextual rules call."""
        def swap(name, before, after):
            return f"lookup {name} {{ sub [{' '.join(before)}] by [{' '.join(after)}]; }} {name};"

        def kept(state=None):
            return [keep_name(g, state) for g in self.prefix_glyphs]

        for mask in MASKS:
            yield f"lookup {lookup_name(mask)} {{ sub @ANY by {mask}; }} {lookup_name(mask)};"
        for char, tag in TAGGED:
            source = "@SPACE" if char == " " else self.glyph(char)
            yield f"lookup {lookup_name(tag)} {{ sub {source} by {tag}; }} {lookup_name(tag)};"
        yield swap("TO_CODE", [VALUE_TAGS[c] for c in "=:"], [CODE_TAGS[c] for c in "=:"])
        yield swap("TO_PLAIN", [VALUE_TAGS[c] for c in "=:"], [self.glyph(c) for c in "=:"])
        yield swap("TO_keep", self.prefix_glyphs, kept())
        for state in KEEP_STATES:
            yield swap(f"TO_keep_{state}", kept(), kept(state))

    def feature_code(self):
        steps = {
            "EDITING_CONTEXT": self.editing_context(),
            "SEPARATORS": self.separator_rules(),
            "CODE": self.code_rules(),
            "SPACING": self.spacing_rules(),
            "PREFIXES": self.prefix_rules(),
            "VALUES": self.value_rules(),
            "URL_COLONS": self.url_colon_rules(),
            "URLS": self.url_rules(),
            "TOKENS": self.token_rules(),
            "UNTAG": self.untag_rules(),
        }
        return "\n".join([
            "languagesystem DFLT dflt;", "languagesystem latn dflt;",
            *(f"@{name} = [{' '.join(sorted(glyphs))}];" for name, glyphs in self.classes.items()),
            *self.swaps(),
            # useExtension: these tables are bigger than 16-bit offsets can reach.
            *(f"lookup {name} useExtension {{\n{chr(10).join(rules)}\n}} {name};" for name, rules in steps.items()),
            # ccmp, because letter-spacing and font-variant-ligatures can turn calt off.
            f"feature ccmp {{ {' '.join(f'lookup {name};' for name in steps)} }} ccmp;",
        ])
