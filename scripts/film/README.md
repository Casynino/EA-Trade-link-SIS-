# The EA Trade Link film set

The moving university on the sign-in pages and the home banner is our own 3D model (`scene.js`), filmed frame by frame in
headless Chrome (`studio.js`, `render.mjs`; the same tools as the JOVA and Grand Villa films). The site only plays the
finished files in `public/film/`.

```bash
# three is already in the app (node_modules/three); needs Google Chrome and ffmpeg
bash scripts/film/all.sh
```

| Shot | Files in `public/film` | Where |
|---|---|---|
| `gate`, portrait (720x1440) | `hall-p` | Phones: the home banner and the sign-in pages |
| `gate`, landscape (1600x900) | `gate-l` | Sign-in pages on a computer; the home banner on in-between windows |
| `home`, landscape (1600x900) | `home-l` | The home banner on a wide screen (hall to the right, words on the left) |

Each is a 16 s loop. Rule for every video: the first frame is the cover (never a fade from black), the cover is embedded in
the MP4 as `attached_pic`, and the cover is kept beside the film as `.jpg` and `.webp`.

The page's words must stay readable: `LAY` in `scene.js` places the Canton Tower and the twin towers for each shot so they
never stand behind the words (see `.hero` in `app/globals.css` for where the words are).
