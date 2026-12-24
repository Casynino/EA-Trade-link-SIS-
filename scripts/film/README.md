# The EA Trade Link film set

The films on the sign-in pages (and the backdrops of the promo videos) are our own 3D model (`scene.js`), filmed frame by
frame in headless Chrome (`studio.js`, `render.mjs`; the same tools as the JOVA and Grand Villa films). The site only plays
the finished files in `public/film/`.

```bash
# three is already in the app (node_modules/three); needs Google Chrome, ffmpeg and cwebp
bash scripts/film/all.sh              # all six
bash scripts/film/all.sh fair-p       # only the ones named
```

One lot, three places, so the site shows every side of the business and not only the university. A shot is written
`camera@place`, e.g. `gate@fair`:

| Place | What stands on the lot | Goes with |
|---|---|---|
| `study` | The university: students arriving, a graduate having her picture taken | Study abroad |
| `trade` | EA's warehouse yard: the lorry backed in, the fork-lift, containers, a trader shaking hands with his supplier, port cranes behind | Do business, work |
| `fair` | The Canton Fair hall: stands inside, flags of Tanzania and China, EA's guide with two visitors | Canton Fair and trade events |

| Camera | Files in `public/film` | Where |
|---|---|---|
| `gate`, portrait (720x1440) | `study-p`, `trade-p`, `fair-p` | Sign-in pages on a phone |
| `gate`, landscape (1600x900) | `study-l`, `trade-l`, `fair-l` | Sign-in pages on a computer and tablet |
| `home`, landscape | not filmed for the site | The home banner never uses a film: on every screen it draws the live city (`components/scene/city.js`), a little closer on a phone |
| `door`, `tour`, portrait | not on the site | Closer, and walking in through the doors, for the promo videos (`Videos/`) |

On the sign-in pages the film moves to the next place every ten seconds (`components/public/film.tsx`).

Each is a 16 s loop. Rule for every video: the first frame is the cover (never a fade from black), the cover is embedded in
the MP4 as `attached_pic`, and the cover is kept beside the film as `.jpg` and `.webp`.

Keep in mind when changing the set:

- The three places share one outline (28 m wide, roof about 11 m), so the page's words sit above every roof without
  moving (`--roof` in `.hero`, `app/globals.css`). `LAY` in `scene.js` places the Canton Tower and the twin towers (the
  quay cranes for `trade`) so they never stand behind the words.
- Nothing large passes between the camera and the doors: a lorry on the near road once covered half the sign-in page.
  The shuttle only drives in the far `home` shot; EA's lorry is parked in the warehouse yard.
- Signs are in English.

## The live city on film (promo videos and the share picture)

`city.mjs` films the site's own live city (`components/scene/city.js`) from any camera, one frame at a time:

    THREE=$PWD/node_modules/three node scripts/film/city.mjs <wide|study|trade|fair|campus|share> <out> [--w 1080 --h 1920 --sec 8 --t0 0 --still k]

The flights are in `city-studio.js`. The picture shown when the site's link is shared, `public/share.jpg` (1200x630),
is the `share` shot (`--w 2400 --h 1260 --still 0`) with the name and the banner's words set over it.

Since 2026-12-24 the sign-in page draws the live city too (`components/public/gate-scene.tsx`), so the site itself
plays no film any more: the place films of `render.mjs` are only for promo work, and `public/film` keeps one
picture (`study-l.webp`, the strip in the WhatsApp card).
