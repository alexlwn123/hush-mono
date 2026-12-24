export interface Example {
  readonly id: string;
  readonly label: string;
  readonly note: string;
  readonly text: string;
}

const SECRETS: Example = {
  id: "secrets",
  label: "Secrets",
  note: "Edit the sample or type a fake key.",
  text: `PORT=3000
API_KEY=sk-1a2b3c4d5e6f7g8h
DB_PASSWORD="hunter2"
TOKEN=ghp_1234abcdefgh5678
DB=postgres://dev:demo@db`,
};

export const WIDE_SECRETS: Example = {
  ...SECRETS,
  text: `PORT=3000
OPENAI_API_KEY=sk-proj-EXAMPLEabc123def456
DB_PASSWORD="correct horse battery"
GITHUB_TOKEN=ghp_EXAMPLEabcdefghij0123456789
DATABASE_URL=postgres://admin:hunter2@localhost:5432/app`,
};

const LOGS: Example = {
  id: "logs",
  label: "Logs",
  note: "Keys keep their prefixes. In URLs, only the password disappears.",
  text: `connected to postgres://admin:hunter2@localhost:5432/app
pushed with ghp_EXAMPLEabcdefghij0123456789
signed in as AKIAIOSFODNN7EXAMPLE
{"clientSecret": "it is here", "retries": 3}
deploy complete`,
};

const READABLE: Example = {
  id: "readable",
  label: "Code",
  note: "Variable names and function calls stay readable.",
  text: `const token = await getToken()
let apiKey = config.apiKey;
if (token === null) return;
api_key = os.environ["API_KEY"]`,
};

const MISSES: Example = {
  id: "misses",
  label: "Misses",
  note: "Unfamiliar names, short keys, and split lines can slip through.",
  text: `db_pass=hunter2
PIN: 4821
sk-abc123
password:
hunter2`,
};

export const WIDE_VIEW = "(min-width: 1000px)";
const MORE_EXAMPLES = [READABLE, LOGS, MISSES];
export const EXAMPLES = [SECRETS, ...MORE_EXAMPLES] as const;
export const WIDE_EXAMPLES = [WIDE_SECRETS, ...MORE_EXAMPLES] as const;

export function findExample(text: string): Example | undefined {
  if (text === WIDE_SECRETS.text) return WIDE_SECRETS;
  return EXAMPLES.find((example) => example.text === text);
}
