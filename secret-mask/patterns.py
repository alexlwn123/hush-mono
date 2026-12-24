"""What counts as a secret, and what only looks like one. Edit these lists to tune the font."""

# Names whose value is masked, whatever it looks like. Matched as suffixes, any case.
SECRET_NAMES = [
    "_key", "-key", "apikey", "secretkey", "accesskey", "privatekey",
    "secret", "token", "password", "passwd",
]

# (prefix, characters that must follow, how many of them). The prefix stays readable.
TOKEN_PREFIXES = [
    *((p, "T0", 16) for p in ("sk-ant-api03-", "sk-ant-", "sk-proj-", "sk-svcacct-", "sk-or-v1-", "sk-",
                              "xoxb-", "xoxp-", "xoxa-", "glpat-", "AIza", "eyJ", "Bearer ")),
    *((p, "ALNUM", 16) for p in ("sk_live_", "sk_test_", "rk_live_", "ghp_", "gho_", "ghu_", "ghs_",
                                 "github_pat_", "npm_", "hf_")),
    *((p, "UPNUM", 16) for p in ("AKIA", "ASIA")),
]

# Punctuation that may close a statement or call. It stays readable at the end of a value.
CLOSERS = ",;)]}"

# --- Unquoted values that are code, not secrets. Quoted values are still masked. ---

# "const token = x", "self.token = x": these in front mean an unquoted value is code.
DECLARATIONS = ["const ", "let ", "var ", "val ", "self.", "this."]

# Code when a space follows: "token = await getToken()"
LEADING_KEYWORDS = [
    "await", "async", "new", "typeof", "yield", "function", "func", "lambda", "not", "if", "match",
    "try", "throw", "delete", "void", "mut",
]

# Code when they are the whole value: "token = null", "password: string"
WHOLE_WORDS = [
    "null", "undefined", "true", "false", "None", "True", "False", "nil", "NULL", "nullptr",
    "string", "String", "str", "number", "boolean", "bool", "int", "any", "unknown", "never", "void",
    "bytes", "Optional", "Option", "Promise", "Record", "Array", "Vec", "Partial", "Buffer",
]

# Code when a "." and a letter follow: "token = req.headers.token"
OBJECTS = [
    "self", "this", "cls", "process", "os", "env", "req", "request", "res", "response", "props", "config",
    "settings", "ctx", "context", "args", "opts", "options", "params", "data", "user", "session",
    "state", "event", "body", "result", "import.meta", "input", "secrets", "vars",
]

# Function names normally need four lowercase letters at the start, which tells them from
# random passwords. These shorter ones count too: "token = getToken()"
SHORT_CALL_STARTS = ["get", "use", "jwt", "api", "int", "str", "len", "max", "min", "db."]

# Code when one follows a name: "token = previous or None", "key = last + 1"
OPERATORS = ["+", "?", "||", "&&", "??", "or", "and", "if", "is"]

# Code wherever they start a value: "TOKEN=${OTHER}", "token: {{ .Values.token }}"
REFERENCES = ["${", "$(", "{{"]

# Code if they are the whole value: "token=%s", "keys = []"
PLACEHOLDERS = ["{}", "[]", "()", "%s", "%r", "%v"]

# "login(password=password)": a value that ends like this and is followed by , or )
SAME_NAMES = ["_key", "apikey", "secret", "token", "password"]

# The same, just inside an opening quote that expands them: TOKEN="${OTHER}"
QUOTED_REFERENCES = ["${", "$("]
EXPANDING_QUOTES = ["dq", "bt"]
