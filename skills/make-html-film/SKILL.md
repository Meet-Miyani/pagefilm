---
name: make-html-film
description: Makes animated films and videos as plain HTML pages and films them to MP4 with the installed Chrome and ffmpeg, no framework. Use when someone asks for an animated video, short film, explainer, documentary, Short, Reel, ad, title sequence or motion piece, or wants a web page turned into a video. Not for cutting existing footage, and not for Remotion or HyperFrames projects.
compatibility: Needs Node 18.14 or newer, Chrome (or Chromium, Edge, Brave) and ffmpeg.
---

# Make an HTML film

You are the director, the animator and the editor. The film is a web page that plays, and a small script films it. Anything a browser can draw is yours, up to real 3D. No style has been chosen for you: find the one only this film could have, and put in more craft than was asked for.

Don't stop for approvals. Ask only when the answer would change the film and you can't sensibly guess it.

## Find the film

Before any code, write several ideas that differ in what the film *is* (whose eyes, which world, what happens), not in its colours. Beside each, estimate how likely another agent would be to make the same one. Pick a strong one from the unlikely end.

Be strange in how it is shown and simple in what happens. Tell the film in three plain sentences that a child could repeat: who wants what, what gets in the way, what changes. If the idea needs explaining, take another one.

Then tell less. One step of story needs eight to ten seconds to be seen, understood and felt, so a 40-second film has room for four or five, not ten. Keep the ones the ending can't do without. In the first ten seconds, let words say what a picture can't: who this is and why today matters. A notice, a sign or one line of voice will do. If the user gives a reference, work out why it holds people and use that, not its look, unless the look is what they want.

Then write one page, `film.md`: those three sentences, what the viewer leaves with, the world, the thing that returns or transforms, how light and colour travel from the first frame to the last, and the shots, each with what happens in it and why we watch from there.

Words and sound come before pictures, because they set the timing: `write-film-story` for the story or narration, `make-film-sound` for voice, music and effects (the folders beside this one). A film without words still has a rhythm. Decide where it runs and where it breathes.

## Win the first three seconds

People decide to stay or leave before the story has begun, so build the opening first, as a small film of its own.

Write several openings that work on the viewer in different ways: something impossible, a danger already under way, something of their own at risk, a belief broken. Build the best three, three seconds each, and look at them side by side without sound, frame 0 at phone size too: it should already say what this is about and that something is wrong. Keep the one that is hardest to scroll past, and let its last frame hand over to the rest of the film.

The strange thing is there in frame 0, and by the third second it has gone further. Strange beats loud: sparks and shaking are not a reason to stay. And the film must deliver what its opening promised.

## Make it for where it will be watched

Choose the shape before the first shot: 1920x1080 for YouTube, 1080x1920 for Reels, Shorts and TikTok. A tall film is composed tall, not cropped from a wide one: stack things, go close, let the camera rise and fall. Keep faces and words out of its top 14%, bottom 35% and outer 6%, where the app puts its buttons and caption. Use 30 or 60 frames a second, not 24: Instagram asks for at least 30.

Finish with `--scale 2` (4K) for YouTube and `--scale 4/3` (2K) for Reels. Shorts take 1080x1920 at most. The rest of the file is already what YouTube and Instagram ask for.

## Make it a film

Watch for these in your own frames:

- **It is a slideshow.** Cards, captions and icons take turns on a background. Make each shot a place with near and far, where something happens to something. Words belong to that world, on a sign, a label, a page, or they are the performance. They say only what the picture can't, and stay easy to read.
- **It looks flat.** Nothing is near, nothing is far, and the light comes from nowhere. In 2D as much as in 3D, light it from somewhere, let distance soften things and speed blur them, and put the focus on what matters.
- **The camera floats.** A few pixels of drift is not movement. Travel, follow, reveal, take a new point of view, cut. At a cut, put what matters where the eye already is. If a shot feels dead, make something happen in it.
- **It skips its own turning point.** The moment everything hangs on happens small, too fast, behind something, or between two cuts. Give it the closest view and the most time, and follow it to the end: the hand closing, not the hand reaching.
- **Only you understand it.** You know what each shot means; the viewer has two seconds. Show the cause before its effect, and whoever does something in the same shot as what it does. When a face reacts, show what it saw. A fact the story hangs on is the biggest thing on the screen, or it is said in words.
- **It has one tempo.** A shot lasts as long as its beat needs. A new picture takes a second or two to read. Let the moment that matters hold, with the world still alive inside it.
- **It reuses one drawing.** The same pose, face and angle come back. If there are bodies, give them weight, eyes that arrive before the head does, and hands that are built right, from wrist to thumb, and truly hold things. A person, a place or a number stays itself from shot to shot.
- **It trails off.** The last frame is worth stopping for too.

For every choice, ask whether you would have made it for any other subject. If yes, it isn't this film's yet.

## Build it

```
<film>/
  film.html    the film; watch it with pagefilm.mjs play
  film.md      the idea, the words, the shots, the sources
  scenes/      one file per scene, once one file gets crowded
  art/         what several scenes share
  sound/       voice, music, effects
  out/         contact sheets and the finished film
```

The page needs one line in its head:

```html
<meta name="film" content="width=1920 height=1080 fps=30 duration=60">
```

`scripts/pagefilm.mjs`, beside this file, takes over the page's clock, so every frame is exact and repeatable however long it takes to draw. `requestAnimationFrame`, timers, `Date`, CSS animations and transitions, `element.animate()`, SVG animation, GSAP, `<audio>`, `<video>` and Web Audio all follow it, and `Math.random` is seeded. What the page plays is what the film sounds like. Workers, animated GIFs, an animated SVG used as an image, other sites' iframes and a live `AnalyserNode` don't follow it.

Keep fonts, images and libraries in the film's folder. Size a canvas by `devicePixelRatio`, so it stays sharp in 4K. When one full-size canvas is all there is on screen, filming costs almost nothing beyond the drawing itself; with other elements it comes out the same, only slower.

Work out each frame from the time alone, not from the frame before. Run any simulation at the start, schedule the sound there too, and never wait for anything inside a frame. Then `--jump` can go straight to any moment.

After the opening, build the most important shot, all the way to finished. The two set the bar for the rest.

## Look at it

```bash
node scripts/pagefilm.mjs look film.html              # twelve frames across the film
node scripts/pagefilm.mjs look film.html 3-5          # the motion between two moments
node scripts/pagefilm.mjs look film.html 4.2 --jump   # one frame, full size, without playing up to it
node scripts/pagefilm.mjs render film.html --from 0 --to 10 --scale 0.5    # a quick draft
node scripts/pagefilm.mjs render film.html -o out/film.mp4                 # --scale 2 for 4K
ffmpeg -i out/film.mp4 -vf freezedetect=n=0.001:d=0.4 -f null -            # where nothing moves at all
```

Open the sheet it writes. Find the weakest moment, make it better, and look again, until the weakest moment is one you are proud of. Look at ranges too: stills hide sliding feet, sudden pops and dead holds.

While the story can still change, find out whether it can be followed. Make a sheet with one frame a second (`look film.html 0-40:40`) and give it to a fresh agent that knows nothing about the film. Ask what happens and why, and have it list every moment it had to guess. Go by the number of guesses, not by whether it got the story right: an agent solves puzzles that people scroll past. More than four, or an answer that isn't your three sentences, and the film is wrong, not the viewer. Cut a step or show the missing cause, then ask a new one. If you can't start another agent, go through the sheet yourself and write down only what each frame shows.

Every app squeezes the film again, and fine grain, snow and dark gradients suffer first. Look at frames from a squeezed copy too, at phone size: `ffmpeg -i out/film.mp4 -vf scale=-2:720 -b:v 1500k out/squeezed.mp4`. If something that matters turns to mush, make it bigger, calmer or brighter.

Then render, and check the MP4 itself: its length, a sheet of frames, its loudness. Hand over the file and say plainly which moment is weakest and what you could not check.
