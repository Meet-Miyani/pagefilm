<div align="center">

# Pagefilm: animated videos made by your coding agent

**Your agent writes the story, the animation and the sound as one HTML page,<br>and Pagefilm turns that HTML into an MP4 video.**

Agent skills for Claude Code, Codex, Cursor, Copilot, Gemini CLI, Antigravity and other AI coding agents.<br>
For explainers, short films, motion graphics, Shorts and title sequences.<br>
No Remotion, no video framework, no AI video generator, no npm packages in your project.

[![Release](https://img.shields.io/github/v/release/Meet-Miyani/pagefilm?label=release&color=e07a1f)](https://github.com/Meet-Miyani/pagefilm/releases)
[![Tests](https://github.com/Meet-Miyani/pagefilm/actions/workflows/tests.yml/badge.svg)](https://github.com/Meet-Miyani/pagefilm/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-52514e)](LICENSE)

<a href="https://github.com/Meet-Miyani/pagefilm/releases/latest"><img src="https://raw.githubusercontent.com/Meet-Miyani/pagefilm/pictures/orange.webp" width="800" alt="Giant scissors cut the last cable of a lift (elevator). Inside, a woman's orange stays hanging in the air. Every frame is drawn by code in an HTML page."></a>

*Seven seconds of a 40-second film. Every frame is drawn by code in a web page: just under 1,000 lines, no footage, no 3D software.<br>[Watch the whole film, with sound](https://github.com/Meet-Miyani/pagefilm/releases/latest).*

</div>

## Install

You need **Node** 18.14 or newer, **ffmpeg**, and **Google Chrome** (Chromium, Edge or Brave should work too). If one is missing, Pagefilm stops and says which. It never downloads anything by itself.

| | Node and ffmpeg | Chrome |
|---|---|---|
| macOS | `brew install node ffmpeg` | `brew install --cask google-chrome` |
| Windows | `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg` | [google.com/chrome](https://www.google.com/chrome/) |
| Linux | [nodejs.org](https://nodejs.org/en/download) and `sudo apt install ffmpeg` | [google.com/chrome](https://www.google.com/chrome/) |

**Any agent** (Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Antigravity, Claude Code and more; needs Node 22.20 or newer)

```bash
npx skills add Meet-Miyani/pagefilm
```

Or install it as a plugin:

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

No installer? Clone this repository and tell your agent: "read `skills/make-html-film/SKILL.md` and follow it".

## Use it

Open your agent in any folder and ask:

> Make a 60-second film about why the sea is salty.

It finds an idea, writes the words, builds the film, looks at its own frames, fixes what is weak and hands you an MP4.

**Give it time.** Our 40-second test films took from 20 minutes to a little over two hours each, with a large model. Ask for a quick draft if you only want to see the idea.

If it doesn't pick the kit up by itself, name the skill: `/pagefilm:make-html-film` in Claude Code.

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
| [`pagefilm.mjs`](skills/make-html-film/scripts/pagefilm.mjs) | One script with no dependencies that films an HTML page, frame by frame, with its sound |

That is all of it: about 2,800 words of guidance and one script. There is no list of styles to pick from, because each film should find its own look.

## Films made with Pagefilm

<p align="center"><img src="https://raw.githubusercontent.com/Meet-Miyani/pagefilm/pictures/films.jpg" width="900" alt="Frames from four animated films made with Pagefilm: a bus stop sign with a face in the snow, a lighthouse walking on iron legs, a raindrop dissolving rock, and shadows of bus passengers on snow."></p>

A bus stop that wants to catch the last bus, a lighthouse that follows its keeper home, a raindrop eating a mountain, and a night bus seen only from above. Each is 40 seconds of plain HTML, with sound. Nobody chose a style for them.

**Watch, with sound:** [the bus stop](https://github.com/Meet-Miyani/pagefilm/releases/download/v0.4.0/the-last-night-bus.mp4) (its blurred snow was corrected in a second round) and [the lift film at the top](https://github.com/Meet-Miyani/pagefilm/releases/download/v0.4.0/keep-your-eye-on-the-orange.mp4), 25 MB each.

## Results: does it help?

We gave the same model (Claude Opus 5.6) the same brief twice, once with Pagefilm and once without, each time in an empty folder, with the same practical rules (length, size, no downloads) and no feedback. Three AI judges scored the films without knowing which was which. Then one person, the maker of Pagefilm, watched them blind.

| 40-second film | | Judges | First 3 seconds | Easy to follow | The person |
|---|---|:-:|:-:|:-:|---|
| Why the sea is salty | **With** | **7.1** | **8.3** | 6.5 | Clear, and could wow, thanks to the 3D and the camera |
| | Without | 6.5 | 5.3 | **9.0** | Clear, but looks like a normal one |
| A lighthouse keeper's last night | **With** | **7.8** | **9.0** | 7.5 | Good depth and shadow, but the story was unclear |
| | Without | 5.6 | 3.3 | **8.5** | A clear story |

<p align="center"><img src="https://raw.githubusercontent.com/Meet-Miyani/pagefilm/pictures/results.jpg" width="900" alt="The four test films side by side. Left, made with Pagefilm: a city buried in salt, and a giant shadow hand in the fog. Right, made without: a flat drawing of a river, and a drawn lighthouse keeper beside his lamp."></p>

*Scores are out of 10. "Judges" is the mean of seven marks from three judges.*

**What it did better, both times:** the first three seconds, and original ideas. The person also praised its pictures.

**What it cost:** time. With Pagefilm the films took 58 and 21 minutes, without it 12 and 15.

**What it is not good at yet: short stories without a voice.** Pagefilm pushes your agent towards unusual ideas, and an unusual idea can be hard to follow. After this test we told it to keep the story simple and to show its frames to a fresh viewer. Then we put two more silent stories beside two made with another kit. The person liked the other kit's lighthouse story better, found neither night bus story clear, and called the pictures in ours extraordinary. So we asked for fewer story steps and a stricter check. **That last change has not been tested yet.** If the story matters most, give your film a voice or words on screen, and read the script before the film is built.

Also worth knowing:

- **This is a small test.** Four films, and the only person makes Pagefilm. Two judges were the same model that made the films (Claude); the third (GPT) slightly preferred the sea film made without Pagefilm. Judges can't hear, so they scored the sound from measurements.
- **An earlier, less fair test** also ended with one brief each for the person: Pagefilm's film on why a lift doesn't fall, and the night bus film made without it.
- **The model matters.** In an earlier test, a smaller model finished in four minutes and made the weakest film of all.

## How fast it renders

Measured on an Apple M4, 1920x1080 at 30 frames a second, picture and sound:

| Film | Length | Time to render |
|---|:-:|:-:|
| A 2D canvas test film with 400 moving shapes | 5 min | 1 min 6 s |
| A flat 2D explainer | 40 s | 11 s |
| A 3D story in WebGL (the night bus from above) | 40 s | 29 s |
| The film at the top: 3D, soft shadows, depth of field, motion blur | 40 s | 2 min 44 s |

- **Exact.** The script takes over the page's clock, so no frame is dropped or doubled, however slow the drawing is. A film that works out each frame from the time alone gives the same picture every time you render it.
- **Fast for canvas and WebGL.** A film drawn on one full-size canvas is encoded inside Chrome. Pages with other elements on top are filmed from screenshots by several browsers side by side, which is slower.

## Videos for YouTube, Instagram Reels, Shorts and Reddit

| For | Page size | Add | Why |
|---|---|---|---|
| YouTube | 1920x1080 | `--scale 2` | A 4K upload. In [one published test](https://www.365i.co.uk/news/2026/10/31/youtube-video-playing-in-240p-upload-fix/), a larger upload (1440p) got YouTube's better codec at every size, though that is not a rule |
| Instagram Reels | 1080x1920 | `--scale 4/3` | Instagram [recommends 2K](https://creators.instagram.com/blog/best-camera-settings-instagram-reels) |
| YouTube Shorts | 1080x1920 | | YouTube [lists 1080p as the most](https://support.google.com/youtube/answer/10059070), up to 3 minutes |
| Reddit, X | 1920x1080 | | X [lists 1920x1200 as the most](https://help.x.com/en/using-x/x-videos) on the web, and 140 seconds without Premium. We found no official limit for Reddit posts except 15 minutes |

The file follows [YouTube's upload advice](https://support.google.com/youtube/answer/1722171) and [Instagram's rules for the picture](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media): H.264 High, 4:2:0, BT.709 colour, 48 kHz AAC sound, ready to stream and with no edit list, at 25 Mbit/s up to 2K and 50 in 4K. We tested more: doubling the bitrate gained 0.2 of 100 points (VMAF) once the clip was squeezed the way a platform would.

For the sharpest Reel, also turn on *Upload at highest quality* in the Instagram app: Profile, Menu, Media quality.

## Turn an HTML page into an MP4 yourself

The script works without an agent too. Download [`pagefilm.mjs`](skills/make-html-film/scripts/pagefilm.mjs), one file, and put it next to your page. It films a page on your computer, not a web address. Save this as `film.html` to try it:

```html
<!doctype html>
<head>
  <meta name="film" content="width=1920 height=1080 fps=30 duration=4">
  <style>
    body { margin: 0; background: #10131a }
    div { width: 200px; height: 200px; margin: 440px 0; border-radius: 50%; background: #ff8a1f; animation: roll 4s ease-in-out }
    @keyframes roll { to { transform: translateX(1720px) } }
  </style>
</head>
<div></div>
```

```bash
node pagefilm.mjs render film.html        # film.mp4, with sound if the page makes any; --scale 2 for 4K
node pagefilm.mjs look film.html          # a sheet of twelve frames
node pagefilm.mjs look film.html 1-3      # the motion between two moments
node pagefilm.mjs play film.html          # watch it in a window
```

Run it with no arguments to see every option. The `meta` line sets the size, the speed and the length. Sound is turned up or down to about -14 LUFS.

CSS animations, `requestAnimationFrame`, `element.animate()`, SVG, GSAP, Three.js, Canvas, WebGL, `<video>`, `<audio>` and Web Audio all follow the film's clock.

## Questions

**Is this an AI video generator?** No. No model draws the frames. Your agent writes code, and the code draws the film, so you can change one word or one colour and render again.

**How is it different from Remotion or HyperFrames?** Those are full video frameworks with their own components, players and studios. Pagefilm is three short skills and one script around a plain HTML page. Choose a framework for templates, a visual editor or rendering in the cloud.

**Can it speak?** The sound skill explains how to add a free voice that runs on your own computer. It needs Python, and your agent asks first, because the download is about 350 MB. None of our test films has a voice yet, so expect a rough edge there.

**Can it edit footage I filmed?** No, use a video editor for that. A page can play a video clip inside a film.

## Known limits

- Our films were made on macOS with Google Chrome. The script's tests also pass on Linux and Windows, but nobody has told us about a whole film made there yet.
- Animated GIFs, an animated SVG used as an image, web workers, a live `AnalyserNode` and other sites' iframes don't follow the film's clock.
- Agents can't hear. They check sound by measuring it, so listen before you publish.

## Contributing

Found a page that films wrongly? [Open an issue](https://github.com/Meet-Miyani/pagefilm/issues) with the page or a small copy of it. After changing the script, run `node --test test/pagefilm.test.mjs`.

## License

[MIT](LICENSE)
