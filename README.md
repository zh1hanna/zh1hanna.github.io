# zh1hanna.github.io

Personal portfolio, served by GitHub Pages from the root of `main`. Plain HTML, CSS and JavaScript: no framework, no build step.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | All page content and structure (home view, scrapbook view, pop-ups) |
| `edit.html` | Redirects to `index.html#edit`, which turns on the page editor |
| `css/style.css` | All styles: colour tokens (light + dark), layout, components |
| `js/main.js` | Automaton animation, scroll story with parting clouds, home/scrapbook switching, pop-ups, editor loader |
| `js/editor.js` | Page editor; only loaded on `index.html#edit` |
| `js/vendor/page-flip.min.js` | StPageFlip 2.0.7 (MIT) for the scrapbook flip book |
| `images/` | Gem wordmark, automaton photos, project figures (`projects/`), scrapbook pages (`scrapbook/`) |
| `video/`, `*.pdf` | Automaton video, resume, literature review |

## Editing

1. Open `https://zh1hanna.github.io/edit.html` and press **Edit page**.
2. Change text, add or move projects, add photos, then press **Download updated page**.
3. Upload the downloaded `index.html` to the repository, replacing the old one. Only `index.html` changes; the other files stay as they are.

Photos added in the editor are embedded in `index.html`. For big photos, it's better to add the file to `images/` and point the `<img>` at it.


## Real-life images

`images/real/` holds the photo cutouts behind the opening name card. They are all decorative (no alt text).

| File | What it is | Source |
| --- | --- | --- |
| `sky.webp`, `clouds.webp` | Blue sky with clouds; `clouds.webp` is the clouds cut out so they can part as you scroll | Unsplash photo `photo-1601297183305-6df142704ea2` |

Unsplash photos are free to use under the [Unsplash License](https://unsplash.com/license). Each one was cropped, recoloured and saved as WebP here, so the site never loads anything from Unsplash.

## Research talk

`video/cs195-research-talk.mp4` is the CS195 final presentation shown in the Research section, with English captions in `video/cs195-research-talk.en.vtt` (from the recording's auto-generated captions, with names and terms corrected) and `images/cs195-poster.webp` as its still frame. The player loads nothing until play is pressed.
