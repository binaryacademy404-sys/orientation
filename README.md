# HSC ICT Orientation deck

A short Bangla deck (14 slides) for the orientation class of the HSC 2027 and HSC 2028 batches. Plain HTML, CSS and JS: no build step, works offline. It uses the same engine, brand and whiteboard as `ict-ch3-number-system`.

Open `index.html` in Chrome or Edge.

## Slides

| # | Section | Slides |
|---|---|---|
| 1 | Cover | Today's four parts (click one to jump to it) |
| 2–4 | আমাদের ক্লাস | What ICT teaches, how a class runs, what to bring, get and follow |
| 5–7 | সিলেবাস ও নম্বর | Six chapters, 100-mark split, the four CQ parts |
| 8–10 | কোর্স রোডম্যাপ | Both batches compared, 2028 week by week, 2027 week by week |
| 11–14 | অ্যাক্টিভিটি | Six-question quiz, binary cards, name in ASCII, closing with contacts |

## Changing the roadmap

All weekly topics are in `js/roadmap-data.js`. Each line is one week:

- `ch`: chapter code
- `a`, `b`: first and second class of that week
- `test: true`: shows the অধ্যায় টেস্ট tag

The overview bars, month tabs and weekly tables are built from this file. Keep four weeks to a month. If the number of weeks or classes changes, also update the headings on the `roadmap`, `b28` and `b27` slides (the overview labels are in `W.gantt` in `js/orientation.js`).

## Controls

| Key | Action |
|---|---|
| → / Space / click | Next step, then next slide (next month on the roadmap, show answer in the quiz) |
| ← | Back one step |
| M | Contents |
| F | Full screen |
| W or ✎ | Whiteboard (writing stays until cleared; rub with the back of the hand to erase) |

## Graphics tablet and online class
Share the browser window (or the whole screen) in Zoom or Google Meet and teach with the pen.

| Pen | What students see |
|---|---|
| Held just above the tablet, whiteboard closed | A red dot that follows the pen |
| Whiteboard open | A ring in the pen colour around the tip, while pointing and while writing |
| Eraser selected, eraser end, or the side button held (if the driver sends it as right click) | A circle the size of the eraser |
| Pressing harder or softer | A thicker or thinner line (pen tool only) |

With the whiteboard closed, a pen tap works like a click (next step, buttons). Dragging the pen does not change the slide. A palm resting on a pen display is ignored while the pen is near.

**Tablet driver setting:** turn **Windows Ink** on in the tablet driver (Wacom, XP-Pen, Huion) and use Chrome or Edge. With it off, Windows reports the pen as a mouse: writing and the ring on the whiteboard still work, but there is no pressure, and with the whiteboard closed you see the normal arrow instead of the red dot.
