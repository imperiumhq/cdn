# Imperium CDN

Images and other static files for the Imperium website, docs and panel: the brand mark, game logos, art and panel screenshots.

## Using a file

Every file is served from jsDelivr, straight from this repo:

```
https://cdn.jsdelivr.net/gh/imperiumhq/cdn@main/games/rust.webp
```

For a file that must never change under you, pin a tag instead of `main`:

```
https://cdn.jsdelivr.net/gh/imperiumhq/cdn@v1.0.0/games/rust.webp
```

`manifest.json` lists every file with its size and a short SHA-256, so tools can check what is available.

| Folder | What's in it |
| --- | --- |
| `brand/` | The Imperium mark |
| `games/` | Logos and banners for games and frameworks |
| `art/` | Engraving art used on the website. Sources are in [art/SOURCES.md](art/SOURCES.md) |
| `shots/` | Panel screenshots, each in a light and a dark version |

## Caching

- `@main` files are cached by jsDelivr for up to 12 hours, and by browsers for up to 7 days. Every push to `main` refreshes jsDelivr's copy of the files it changed, but browsers that already have a file keep theirs.
- So the website and panel always pin a tag. To ship new files, push them, then tag a new version and point the site at it.
- Tagged files (`@v1.0.0`) are cached for a year and never change.

`cdn.imperiumpanel.com` will serve the same paths through the Cloudflare Worker in [worker/](worker), cached at the edge: `cdn.imperiumpanel.com/games/rust.webp` for `main`, and `cdn.imperiumpanel.com/@v1.0.0/games/rust.webp` for a tag.

## Adding a file

1. Put it in the right folder. Names are lowercase words joined by dashes, such as `games/garrysmod-banner.webp`.
2. Use WebP for pictures and SVG for logos where possible. Each file must be under 1 MiB. SVGs can't contain scripts.
3. Run `node scripts/build.mjs --write` to update `manifest.json`.
4. Open a pull request. The check runs the same script.

Changing a file under `main` changes it everywhere that uses it, so give a reworked image a new name if old pages should keep the old one.

## Licence

The Imperium mark and the panel screenshots are © Imperium. The art is public domain or CC0, as listed in `art/SOURCES.md`. Game logos belong to their owners and are only here to show which games Imperium supports.
