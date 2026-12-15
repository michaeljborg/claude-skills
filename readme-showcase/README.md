# readme-showcase

A Claude Code skill that writes or restyles a GitHub README in a fixed showcase format for small personal projects:

1. **Header**: centered title, one-line tagline, and a demo GIF
2. **Features**: 3 to 5 short bullets
3. **Setup**: numbered steps with a setup GIF and a centered Vercel deploy button under step 1
4. **Stack**: a short bullet list

Optional settings (environment variables, running locally) go in `docs/configuration.md` instead of the README. It can also add a license, suggest a GitHub description and topics (it asks before changing GitHub settings), and record the demo and setup GIFs from the real app with Playwright.

## Install

This skill has reference files and examples next to `SKILL.md`, so copy the whole folder:

```sh
cp -R readme-showcase ~/.claude/skills/readme-showcase
```

## Use

```
/readme-showcase
```

Or ask for it in plain words, e.g. "make this README like bother-me" or "make demo and setup GIFs for the README".

## What's in the folder

| Path | |
| --- | --- |
| `SKILL.md` | The format, layout template and workflow |
| `references/gif-recording.md` | How the GIFs are recorded and checked |
| `examples/bother-me-README.md` | A finished README in this format |
| `examples/bother-me-configuration.md` | A finished `docs/configuration.md` |
| `examples/gif-recording/` | Working Playwright scripts and stage pages for the demo and setup GIFs |
