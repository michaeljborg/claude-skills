# Recording the README GIFs

Working examples are in `examples/gif-recording/` (from bother-me): `record2.js` + `stage.html` record the two-phone demo, `record3.js` + `setup-stage.html` record the captioned setup walkthrough. They are specific to that app (its element ids and API routes); copy and adapt them.

## Tools

- `playwright-core` driving the system Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), so no browser download.
- Chrome DevTools screencast (`Page.startScreencast`) for frames, `pngjs` to read them, `gifenc` to encode (128-colour palette, about 15 fps).
- Install them in the session's scratchpad, never in the project: `npm install playwright-core pngjs gifenc`.

## How it works

1. Serve the app locally (e.g. `python3 -m http.server 5173 --directory public` for a static app).
2. A **stage page** (served through `page.route('**/__stage.html', ...)`) draws the phone frame(s) and the caption, and loads the app in an `<iframe>` at a phone size (390x845, scaled .9 into a 351 px screen). It injects a tap-ripple style into the iframe and exposes `window.caption(n, text)`.
3. **Mock the API** with `ctx.route` so the recording is repeatable and touches no real data (no real pushes, no writes to production storage). Fake browser features the headless browser lacks (e.g. push permission) with `addInitScript`.
4. Drive the app with real mouse taps at element centres (`page.mouse.down/up`) so the ripple shows, and type with `pressSequentially` so typing is visible.
5. Stop the screencast, then resample frames to a fixed fps and encode the GIF.

## Checks before using a GIF

- Look at a few extracted frames (save PNGs at chosen seconds and Read them).
- Every frame has its caption (the script counts frames with no dark pixels in the caption row and should print 0).
- Captions fit on one line; a wrapped caption pushes the phone down mid-GIF. Shorten it.
- The phone content is centred in its frame and nothing is cut off.
- Write all output to the scratchpad, using `__dirname` paths, and copy only the final GIF into `docs/`.

## Adapting the examples

- `__dirname + '/../portrait.svg'` was the app's picture for the recording; point it at an image for the new project.
- Replace the `ctx.route` mocks, element ids and captions with the new app's.
- The first comment in `record2.js` describes an older version of the demo; read the script itself for what it records.
