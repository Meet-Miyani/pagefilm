<div align="center">

# Pagefilm

**Make animated films with your coding agent. It writes the story, the animation and the sound as one HTML page,<br>and Pagefilm turns that HTML into an MP4 video.**

Agent skills for Claude Code, Codex, Antigravity and other AI coding agents.<br>
No Remotion, no video framework, no AI video generator, nothing to install with npm.

[![Release](https://img.shields.io/github/v/release/Meet-Miyani/pagefilm?label=release&color=e07a1f)](https://github.com/Meet-Miyani/pagefilm/releases)
[![Tests](https://github.com/Meet-Miyani/pagefilm/actions/workflows/tests.yml/badge.svg)](https://github.com/Meet-Miyani/pagefilm/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/github/license/Meet-Miyani/pagefilm?color=52514e)](LICENSE)

<a href="https://github.com/Meet-Miyani/pagefilm/releases/latest"><img src="https://raw.githubusercontent.com/Meet-Miyani/pagefilm/media/orange.webp" width="800" alt="Giant scissors cut the last cable of a lift. Inside, a woman's orange stays hanging in the air. Every frame is drawn by code in an HTML page."></a>

*Seven seconds of a 40-second film. Every frame is drawn by code in a web page: just under 1,000 lines, no footage, no 3D software.<br>[Watch the whole film, with sound](https://github.com/Meet-Miyani/pagefilm/releases/latest).*

</div>

## Install

You need Node 18 or newer, Google Chrome (or Chromium, Edge, Brave) and ffmpeg.

**Claude Code**

```bash
claude plugin marketplace add Meet-Miyani/pagefilm
claude plugin install pagefilm@pagefilm
```

**Codex**

```bash
codex plugin marketplace add Meet-Miyani/pagefilm
codex plugin add pagefilm@pagefilm
```

**Antigravity**

```bash
git clone https://github.com/Meet-Miyani/pagefilm
agy plugin install ./pagefilm
```

**Cursor, Copilot, OpenCode, Gemini CLI and others**

```bash
npx skills add Meet-Miyani/pagefilm -g
```

No installer? Clone this repository and tell your agent: "read `skills/make-html-film/SKILL.md` and follow it".

## Use it

Open your agent in any folder and ask:

> Make a 60-second film about why the sea is salty.

It finds an idea, writes the words, builds the film, looks at its own frames, fixes what is weak and hands you an MP4. If it doesn't pick the kit up by itself, name the skill: `/pagefilm:make-html-film` in Claude Code.

Each film is one folder you can open, read and change:

```
sea-is-salty/
  film.html    the film itself
  film.md      the idea, the words, the shots, the sources
  scenes/  art/  sound/
  out/         the finished film
```

## What's inside

| | |
|---|---|
| [`make-html-film`](skills/make-html-film/SKILL.md) | The whole film: the idea, the first three seconds, the shots, building it, looking at it, the finished MP4 |
| [`write-film-story`](skills/write-film-story/SKILL.md) | The story, the hook and the words, written for the ear and checked against sources |
| [`make-film-sound`](skills/make-film-sound/SKILL.md) | Voice, word timing, music, effects and balance |
| [`pagefilm.mjs`](skills/make-html-film/scripts/pagefilm.mjs) | One script with no dependencies that films any web page, frame by frame |

That is all of it: about 2,350 words of guidance and one script. There is no list of styles to pick from, because each film should find its own look.

## Results

Two briefs, each given to the same model (Claude Opus 5.6) once with Pagefilm and once without. The agents worked alone: no feedback, one attempt, and the same short notes about the maker's taste. Two AI judges then scored the films without knowing how they were made.

| Brief, 40 seconds each | With Pagefilm | Without |
|---|:-:|:-:|
| Why a lift doesn't fall when its cable snaps | **8.6** / 10 | 7.9 / 10 |
| The last night bus of the year | **8.7** / 10 | 7.7 / 10 |

<p align="center"><img src="https://raw.githubusercontent.com/Meet-Miyani/pagefilm/media/results.jpg" width="900" alt="Frames from the four test films. Top row: the lift film made with Pagefilm and the one made without. Bottom row: the night bus film made with Pagefilm and the one made without."></p>

Read these numbers with care:

- **It is a small test** of an early version. Two briefs, one film each, two judges. Both judges put the Pagefilm version first both times.
- **People may disagree with the judges.** The maker of this kit preferred the Pagefilm film for the lift, and the other one for the bus: beautiful, but the story was harder to follow. The skill now asks for a film someone can follow in one viewing.
- **The model matters more than the kit.** A smaller model (Claude Sonnet 5.6) with the same kit and the lift brief scored 5.4.
- **Good films took time.** The four Opus films took between 1 h 25 and 2 h 25 each, made at the same time on one computer. The smaller model stopped after 10 minutes.

The judges saw frames, motion and sound measurements. They could not listen. The film at the top is the lift film with an opening added later; it was not part of this test.

## How fast it renders

Measured on an Apple M4, 1920x1080 at 30 frames a second, picture and sound:

| Film | Length | Time to render |
|---|:-:|:-:|
| A 2D canvas test film with 400 moving shapes | 5 min | 1 min 6 s |
| A flat 2D explainer | 40 s | 11 s |
| A 3D story in WebGL (*Look Up*, bottom left above) | 40 s | 29 s |
| The film at the top: 3D, soft shadows, depth of field, motion blur | 40 s | 2 min 44 s |

- **Exact.** The script takes over the page's clock, so no frame is dropped or doubled, however slow the drawing is. A film that works out each frame from the time alone gives the same picture every time you render it.
- **Fast for canvas and WebGL.** A film drawn on one full-size canvas is encoded inside Chrome. Pages with other elements on top are filmed from screenshots by several browsers side by side, which is slower.

## Turn any web page into a video

The script works without an agent too:

```bash
node pagefilm.mjs look film.html          # a sheet of twelve frames
node pagefilm.mjs look film.html 3-5      # the motion between two moments
node pagefilm.mjs render film.html        # the MP4, with sound; --scale 2 for 4K
node pagefilm.mjs play film.html          # watch it in a window
```

The page needs one line that says how big and how long it is:

```html
<meta name="film" content="width=1920 height=1080 fps=30 duration=60">
```

CSS animations, `requestAnimationFrame`, `element.animate()`, SVG, GSAP, Three.js, Canvas, WebGL, `<video>`, `<audio>` and Web Audio all follow the film's clock.

## Questions

**Is this an AI video generator?** No. No model draws the frames. Your agent writes code, and the code draws the film, so you can change one word or one colour and render again.

**How is it different from Remotion or HyperFrames?** Those are full video frameworks with their own components, players and studios. Pagefilm is three short skills and one script around a plain HTML page. Choose a framework for templates, a visual editor or rendering in the cloud.

**Can it make vertical videos for Shorts, Reels and TikTok?** Yes. Set the size to `width=1080 height=1920`.

**Can it speak?** The sound skill explains how to add a free voice that runs on your own computer. Your agent asks first, because the download is about 350 MB. The test films have music and effects but no voice.

**Can it edit footage I filmed?** No, use a video editor for that. A page can play a video clip inside a film.

## Known limits

- PLATFORMS
- Animated GIFs, web workers and other sites' iframes don't follow the film's clock.
- Agents can't hear. They check sound by measuring it, so listen before you publish.

## Contributing

Found a page that films wrongly? [Open an issue](https://github.com/Meet-Miyani/pagefilm/issues) with the page or a small copy of it. After changing the script, run `node --test test/pagefilm.test.mjs`.

## License

[MIT](LICENSE)
