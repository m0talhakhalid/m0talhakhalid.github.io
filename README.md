# Muhammad Talha Khalid, portfolio

A static site: no build step and no external requests. Fonts, scripts and images are all in this folder.

## Publish

Copy everything in this folder to the root of the `m0talhakhalid.github.io` repository and push. GitHub Pages serves `index.html` as it is. The same folder works on Vercel as a static project.

## Where things live

| Path | What it is |
|---|---|
| `index.html` | All of the page content. Edit text here. |
| `css/site.css` | Colours, type and layout. The colour tokens for light and dark are at the top. |
| `js/site.js` | Navigation, theme switch, image viewer, contact helpers. |
| `js/sheets.js` | The cards and the pop-up detail sheets: opening, closing, the back button, stepping between sheets. |
| `js/hall.js` | The data-hall drawing in the hero. |
| `js/figures.js` | The interactive figures (cooling loops, cold plates, flags, cell sorter, bearing texture, stress-strain). |
| `js/motion.js`, `css/motion.css` | The thermal camera on the portrait, the manuscripts track and the look of the circular reveals (see "Motion layer" below). |
| `404.html` | The page shown for an address that does not exist. |
| `assets/` | Photos, logos, the CV and the cooling-twins infographic. |
| `fonts/` | Archivo, IBM Plex Sans and IBM Plex Mono (SIL Open Font Licence). |

## Cards and detail sheets

Each section shows short cards. The full text, figures and photos for a card sit in an `<article class="sheet-src" id="s-…">` in the `sheet-store` at the end of the same section of `index.html`. Edit the long text there and the short text on the card itself.

- A card opens its sheet through its link, `href="#s-…"`. Any link on the page with that kind of address opens the sheet, so a sheet can be linked from anywhere, including from another sheet.
- `data-group` on a sheet sets which other sheets the arrows step through.
- A link straight to a sheet, such as `…/#s-twins`, opens that sheet when the page loads. The browser's back button closes it.
- With scripts off, the sheets show in place under their cards.

## Skills cards and the flow behind Current studies (original notes)

- Each unit in the skills rack opens to list where that tool shows up on the site. The list is kept as plain HTML in `index.html`: edit the links in each `unit-more` block.
- The flow behind Current studies is drawn in `js/figures.js` (search for "flow past a cylinder"). It is a point-vortex sketch, not CFD, and the note under its controls says so.

## Theme

The page opens in the day theme for every visitor, whatever their phone, computer or browser is set to. The sun and moon button in the top bar switches to the night theme, and the choice is remembered on that device.

## Things to update by hand

- `assets/Muhammad-Talha-Khalid-CV.pdf` still says "top 5%" and "Dean's Honours List in each of the last three semesters". The page now says "top 10%" and "Dean's Merit List".
- The canonical and social-preview addresses in the `<head>` of `index.html` point at `muhammadtalhakhalid-iota.vercel.app`. Change them if the site moves.

## Doodle version

The pictures are hand-drawn SVG doodles, written straight into `index.html`. The doodle layer lives in three files:

- `css/doodle.css`: handwriting font (Caveat, self-hosted in `fonts/`), doodle styles, the few animations, and the night-mode colours.
- `js/doodle.js`: draws each doodle in as it scrolls into view, the single-phase / two-phase switches, the label notes on the cooling drawings, the place notes on the map, the skill flip cards and the postcard.
- `js/kv.js`: the live von Kármán street under Current studies (flow-speed slider, dye, nudge the cylinder).

The cooling-twins infographic gets its doodles from `assets/ig-doodle.css` and a small script at the end of `assets/cooling-twins-infographic.html`.

Everything moving stops for visitors who ask their device to reduce motion, and pauses while it is off screen.

## Motion layer (Dec 2026)

Four additions on top of the doodles, kept in their own files where possible so they are easy to change or remove: `css/motion.css` and `js/motion.js` (both linked at the ends of the `<head>` and the scripts in `index.html`), plus the theme switch and the circular reveals in `js/site.js` and `js/sheets.js`. Each is built from what is already on the page, so with scripts off the page reads exactly as before. With reduced motion each one still works but appears instantly, and nothing runs while it is off screen.

- **Thermal camera on the portrait.** Hover the hero portrait, or press the small IR lens on its corner (that is the way in on phones and with a keyboard). A scan line sweeps down and leaves a false-colour heat image; a spot meter follows the pointer and reads the temperature under it, and the warmest point is marked. The heat is estimated from the photo itself (dark backdrop = room, lit areas = body, skin tones warmest), so it is an illustration, not a measurement. The first time someone visits, the camera looks at the portrait once by itself after about three seconds so the idea is found; it remembers this in `localStorage` (`ir-seen`). It needs the page to be served (GitHub Pages, Vercel, or a local server): opened straight from disk, the browser will not let the script read the photo's pixels, and the IR lens simply does not appear.
- **Where the manuscripts stand.** A hand-inked track above the list of manuscripts, with stops for in preparation, final revision, submitted, under review and published. Each paper's marker is placed from the status line on its card (`<span class="status">…</span>`), so when a paper moves on, change that text and the marker moves with it. Words it recognises: "final revision", "submitted", "under review" / "in review", "accepted" / "in press" / "published". A marker opens the same sheet as its card, and hovering one lights up the other.
- **Theme switch.** A disc of the new colour, with a warm rim, grows out of the sun and moon button; the theme changes underneath it and it fades away. The two colours are the page backgrounds of the day and night themes (`.theme-wash` in `css/motion.css`); change them there if the theme colours change.
- **Circular reveals.** Whatever opens grows as a circle out of the spot that was pressed and shrinks back into it when closed. A detail sheet opens from the exact point that was clicked or tapped (from the middle of the card when opened from the keyboard), with a thin ring in the accent colour riding the edge of the circle, and closes back into its card; pulling a sheet down on a phone still slides it away. The image viewer's dark backdrop spreads from the thumbnail while the picture flies out of it. The phone menu opens from its button and runs back if the button is pressed again half-way, and the email card opens from the email button. The sheet code is in `js/sheets.js` (search for "circle"), the viewer and menu in `js/site.js`, and the ring and the email card's look in `css/motion.css` (`.reveal-ring`, `mail-open`). The ring needs a browser that can animate CSS custom properties (any current one); older browsers get the circle without the ring.

## Page not found

`404.html` is served by GitHub Pages for any address that does not exist. It is a beaker on a hot plate: the slider sets the heater's excess temperature, and the water goes through the regimes of the pool-boiling curve for water at one atmosphere (natural convection below 5 K, isolated bubbles to 10 K, jets and columns to 30 K, transition boiling to 120 K, film boiling beyond). It is self-contained and uses root paths (`/fonts/…`), because it can be served at any depth. It follows the visitor's day or night choice.

## Contact postcard

The postcard posts straight to talhakhalidraja692@gmail.com through FormSubmit (`data-endpoint` on `<form id="letter">` in `index.html`). Visitors do not need an email app, and the reply address is optional.

One-time step: after the site is live, send yourself a test postcard. FormSubmit emails you an "Activate Form" link; click it once and every postcard after that arrives in your inbox.

To use your own Google Apps Script instead (`Code.gs`), deploy it as a web app and paste its `/exec` URL into `data-endpoint`. The page detects which one it is talking to.
