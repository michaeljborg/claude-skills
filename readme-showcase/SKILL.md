---
name: readme-showcase
description: Write or restyle a GitHub README in Michael's showcase format (centered title, one-line tagline, demo GIF, short Features, a numbered Setup with a setup GIF and a centered deploy button, a Stack list), with optional settings moved to docs/configuration.md, plus the repo polish around it (license, GitHub description and topics) and recording the demo and setup GIFs. Use when asked to make a README "like bother-me", "in my README format", to make a personal project ready to show on GitHub, or to make demo/setup GIFs for a README.
---

# README showcase format

The format comes from the bother-me project. It is meant for small personal projects that people should be able to understand in five seconds and set up in a few steps.

## What the user cares about

- **It must not read as AI-generated.** Only necessary text. No marketing voice, no "Why X?", no "Contributing", no wall of badges, no emoji per bullet, no closing summary. Short plain sentences.
- **The intro and the GIF carry the README.** Everything after them stays minimal.
- **Simple setup.** As few steps as possible, each one a single action. Anything optional (environment variables, running locally) goes in `docs/configuration.md`, not the README.
- Their own names and pictures may appear in demo GIFs.

The wording to aim for, from the bother-me README:

```markdown
<p align="center"><i>One big red button. Press it to get their attention.</i></p>

## Features

- Each press sends a push notification to the other phone
- Works both ways: one link for both people, each phone picks who it is
- Leaderboard of who has bothered who more

1. Click **Deploy**. It copies the repo and creates the storage the app needs.
2. Open your site in Safari and choose a passcode. Both phones will use it.
4. Add it to your Home Screen. Do this after setting the names, because your app is named after the other person.
```

## Layout

Follow this order exactly. Placeholders are in `{braces}`.

```markdown
<h1 align="center">{Project name} {one emoji}</h1>

<p align="center"><i>{One-line tagline: what it is, in plain words. One or two short sentences.}</i></p>

<p align="center">
  <img src="docs/demo.gif" alt="{Demo: what the GIF shows}" width="560">
</p>

## Features

- {3 to 5 bullets, each a short fragment, no trailing period}

{One plain sentence with any hard requirement, e.g. platform or OS version. Leave out if none.}

## Setup

<p align="center">
  <img src="docs/setup.gif" alt="{Setting up: the steps the GIF shows}" width="400">
</p>

1. Click **Deploy**. {What it does for them, in one sentence.}

<p align="center">
  <a href="{deploy URL}"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a>
</p>

2. {Next action.}
3. {...}

{One line: "Nothing needs to be set in {host}. For optional settings and running it locally, see [docs/configuration.md](docs/configuration.md)."}

## Stack

- {4 to 6 bullets: language/framework, notable libraries with links, hosting and storage}
```

Notes:
- The deploy button sits **centered under step 1**, which ends the list; starting the next item with `2.` makes GitHub resume the numbering (renders as `<ol start="2">`). Check it with `gh api markdown -F text=@README.md -f mode=gfm`.
- No deploy button (not on Vercel)? Step 1 is "Fork the repo and deploy it on {host}" and the centered block is dropped.
- Setup steps should match the setup GIF one to one, in the same order.
- Steps tell the reader what to do and only add a reason when the order matters ("Do this after setting the names, because...").
- No variables table, no `npm install` in the README.

## Vercel deploy button

```
https://vercel.com/new/clone?repository-url={url-encoded repo URL}&stores={url-encoded JSON}
```

`stores` creates and connects storage during the deploy, e.g. `[{"type":"blob","access":"public"}]` (Blob defaults to private if `access` is left out). Build it with `encodeURIComponent(JSON.stringify([...]))`. If the app needs environment variables, prefer making them optional (generated or chosen on first use) so the button is the whole setup.

## docs/configuration.md

````markdown
# Configuration

Nothing needs to be set in {host}: {what the app sets up by itself on first use}. If you'd rather set them yourself, these environment variables take priority:

| Variable | |
|---|---|
| `{NAME}` | {What it does. What happens if it isn't set} |

## Running locally

```
{install and run commands}
```

{Any gotcha, e.g. "`vercel dev` uses the same Blob store as your deployed app, so anything you change locally changes there too."}
````

## Repo polish (ask before changing GitHub settings)

- `LICENSE`: MIT with the year and the user's name, unless they want another.
- GitHub description: the tagline or a shorter version of it. Set with `gh repo edit --description "..."`.
- Topics: 4 to 6 lowercase topics (`gh repo edit --add-topic ...`).
- Remove leftovers that only mattered to the author (old compatibility pages, personal fallbacks) before publicizing.
- Check that no commit on the default branch has AI co-author lines; never add them.

## The GIFs

Two GIFs, both recorded from the real app, never mocked-up screenshots:
- `docs/demo.gif` (560 px wide): the core interaction. For a two-device app, two phones side by side, one acting and one receiving.
- `docs/setup.gif` (400 px wide): one phone, a step caption above it ("STEP 2" / "Choose a passcode"), the steps of the README's Setup in order. Draw any OS UI the step depends on (e.g. Safari's Share sheet) as a simple overlay in the stage page.

How to record them: see `references/gif-recording.md`, with working scripts in `examples/gif-recording/`.

## Workflow

1. Read the project: what it does, how it's set up, what's required.
2. Draft the README in the layout above; move optional config to `docs/configuration.md`.
3. Record the GIFs if the user wants them (they usually do), and check the frames before using them.
4. Show the user, take their edits (they will trim text; keep their wording), then commit and push only when they say so.
