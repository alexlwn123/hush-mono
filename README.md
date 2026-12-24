# Hush Mono

A free monospaced font that draws dots over API keys, passwords, and tokens.
OpenType substitutions do the masking. Selecting and copying the text still gives
you the original value.

[Try the playground](https://hushmono.lwn.lol) · [Download regular and bold](https://hushmono.lwn.lol/download/hush-mono.zip)

## Use the font

Install both TTF files, choose Hush Mono in your editor or terminal, and turn
off word wrap. The ZIP also includes WOFF2 files for the web. Try a fake key
in your app before sharing your screen.

**Masking only changes what you see.** Anyone with the original text can read
it. Unfamiliar keys, wrapped lines, and apps that draw text in pieces can expose
secrets. Standalone keys may be visible while you type the first characters.
Remove credentials before sharing files or logs.

## Build from source

Use Python 3.9 or later, Node.js 22, pnpm 10, and zip. From the repository root, run

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r secret-mask/requirements-test.txt
python3 secret-mask/build.py
```

Open `secret-mask/dist/demo.html` to try the font offline. To run the full
playground with the fonts you just built, use

```sh
cd site
pnpm install --frozen-lockfile
pnpm fonts ../secret-mask/dist
pnpm dev
```

The [masking patterns](secret-mask/patterns.py) and [OpenType rules](secret-mask/rules.py)
live in `secret-mask/`. Run `pnpm fonts` in `site/` with the virtual environment
active to rebuild both weights and update the playground and ZIP.

## Check a change

From the repository root, test both TTFs with HarfBuzz, then run the site checks.

```sh
for font in secret-mask/dist/*.ttf; do
  HUSH_FONT="$font" python3 secret-mask/test/test_font.py || exit 1
done
cd site
pnpm check && pnpm typecheck && pnpm test
pnpm exec playwright install
pnpm test:e2e
```

The browser tests check the rendered pixels, including the difference between
typing a key and pasting it. [GitHub Actions](.github/workflows/check.yml) checks
both font weights, the download, and the playground in Chromium on pushes and
pull requests. See the [site guide](site/README.md) for deployment details.

## Credits and license

Hush Mono is based on [Geist Mono](https://vercel.com/font) by Vercel.
The fonts use the [SIL Open Font License 1.1](secret-mask/source/OFL.txt).
Keep the license with any copies you distribute.

Inspired by [Childsafe](https://childsafe.harpaljadeja.com) by Harpal Jadeja
and [Geist Mono Highlight](https://geist-mono-highlight.vercel.app) by Shu Ding.
