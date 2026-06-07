# UT School — Hair Salon & Academy (Amritsar)

A premium, scroll-driven 3-page website for **UT School (Ujjawal Talwar School), Amritsar**.

- **Home** (`index.html`) — scroll-driven hero where the hair-dryer video plays frame-by-frame as you scroll, with animated sections, counters, and a marquee.
- **Services** (`services.html`) — salon services + academy courses, with a WhatsApp enquiry form.
- **About** (`about.html`) — founder story, stats, values, and map.

Built with vanilla HTML/CSS/JS + Lenis (smooth scroll) + GSAP/ScrollTrigger (animation) + canvas frame rendering. No build step.

---

## Run it locally

The frames load over HTTP, so you must serve the folder (opening `index.html` via `file://` will NOT show the video animation).

```powershell
# from this folder
npx serve .
# or
python -m http.server 8000
```

Then open the printed URL (e.g. http://localhost:8000).

---

## ⚠️ Replace the placeholders before launch

Everything shown in **gold** on the site is a placeholder. Search & replace these:

| Placeholder | Where | Replace with |
|---|---|---|
| `919800000000` | all `.html` + `js/app.js` (`WA_NUMBER`) | Real WhatsApp number, format `91XXXXXXXXXX` (country code, no `+`/spaces) |
| `+91 98XXX XXXXX` | all `.html` | Real phone number (display) |
| `hello@utschool.in` | all `.html` | Real email |
| `[Add Amritsar address]` | all `.html` | Full Amritsar street address |
| `₹XXX`, `₹XX,XXX`, `X weeks` | `services.html` | Real prices, fees, durations |
| `Mon–Sun · XX:XX – XX:XX` | `services.html`, `about.html` | Real business hours |
| Map `q=UT%20School%20Amritsar...` | `about.html` | Your exact address, or paste a Google Maps **Share → Embed a map** iframe |

The contact form uses **WhatsApp compose** — on submit it opens WhatsApp pre-filled with the visitor's details. Update `WA_NUMBER` in `js/app.js`.

### Swap the video / re-extract frames
If you replace the video, regenerate frames (FFmpeg required):

```bash
ffmpeg -y -i "YOUR_VIDEO.mp4" -vf "fps=24,scale=1280:-1" -c:v libwebp -quality 80 "frames/frame_%04d.webp"
```

Then set `FRAME_COUNT` in `js/app.js` to the new frame count (`ls frames` to count).

---

## Deploy (free static hosting)

**Netlify (drag & drop):** go to app.netlify.com → "Add new site" → "Deploy manually" → drag this whole folder. Done. (`netlify.toml` is included.)

**GitHub Pages:** push to a repo → Settings → Pages → deploy from branch (root).

**Vercel:** `vercel` in this folder, accept defaults (it's a static site).

> Note: the `frames/` folder (240 images) and the `.mp4` must be uploaded too — they're part of the site.
