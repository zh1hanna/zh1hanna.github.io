# zh1hanna.github.io

Personal portfolio, served by GitHub Pages from the root of `main`. Plain HTML, CSS and JavaScript: no framework, no build step.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | All page content and structure (home view, scrapbook view, pop-ups) |
| `edit.html` | Redirects to `index.html#edit`, which turns on the page editor |
| `css/style.css` | All styles: colour tokens (light + dark), layout, components |
| `js/main.js` | Automaton animation, ASCII photos, home/scrapbook switching, pop-ups, editor loader |
| `js/editor.js` | Page editor; only loaded on `index.html#edit` |
| `js/vendor/page-flip.min.js` | StPageFlip 2.0.7 (MIT) for the scrapbook flip book |
| `images/` | Gem wordmark, automaton photos, project figures (`projects/`), scrapbook pages (`scrapbook/`) |
| `video/`, `*.pdf` | Automaton video, resume, literature review |

## Editing

1. Open `https://zh1hanna.github.io/edit.html` and press **Edit page**.
2. Change text, add or move projects, add photos, then press **Download updated page**.
3. Upload the downloaded `index.html` to the repository, replacing the old one. Only `index.html` changes; the other files stay as they are.

Photos added in the editor are embedded in `index.html`. For big photos, it's better to add the file to `images/` and point the `<img>` at it.

## ASCII photos

Any `<img data-ascii>` is redrawn as text characters in the page's pastel colours, and the real photo fades in on hover, focus, or the "view photo" button. The value picks the colour (`sky`, `matcha` or `pink`), and `data-ascii-cols` sets how many characters wide it is. The real image and its alt text stay in the page.
