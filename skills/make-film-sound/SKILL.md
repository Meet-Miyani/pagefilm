---
name: make-film-sound
description: Makes the sound of a video, the voice-over and its word timings, music, ambience, effects and the balance between them, free and on the user's own machine by default. Use when a film needs narration, a text-to-speech voice, timed words or captions, a score or sound effects, or when its sound is missing, thin, harsh or out of time.
---

# Make a film's sound

## Write the sound

A film page is filmed with whatever it plays, so the simplest score is code. Put Web Audio in the page (`sound/score.js`), scheduled from the same list of times the pictures use. It lands on the exact frame, costs nothing and needs no licence. What separates a score from beeps:

- **Space.** Send the sounds through a shared reverb, a `ConvolverNode` fed a few seconds of decaying noise. Dry synthesis sounds like a phone.
- **Air.** Pink or brown noise through slow, uneven filters becomes wind, sea, rain, a room, a road. Layer two or three.
- **Touch.** Build a note from several partials, slightly stretched in pitch, each dying at its own speed, with a breath of noise at the attack. For a hit: a falling low tone, a burst of noise, a click.
- **Life.** Nothing repeats exactly. Vary pitch, time and level by small seeded amounts.
- **Shape.** Give the sound its own rise and fall. Silence can be the loudest thing in it.

Schedule every start, stop and fade ahead of time. Reading a value back in the middle of a film, or starting one sound from another's `onended`, goes wrong when it is filmed.

## Record the voice

Use the voice the user names. Otherwise use Kokoro, which is free, runs locally and may be used commercially: `pip install -U kokoro-onnx soundfile`, plus the model and voices files from its `model-files-v1.1` release. That is about 350 MB, so ask before downloading, and keep building on a rough voice while you wait. `af_heart` and `af_bella` are its strongest voices, and `create_timed()` returns the length of each speech sound with the audio; match them to the script's words in order. A paid voice needs the user's yes, and its key never goes into a file. The computer's own voice (`say` on a Mac) is good enough for rough timing, not for a finished film.

- Try the hardest passage in two or three voices before recording everything.
- Send whole paragraphs, so the tune of the sentence survives. Pause only where the script does.
- Keep word times in `sound/words.json`. For a recording without them, `whisper-cli -ml 1 -sow -oj` or WhisperX gives the times. Take only the times from it: the words are the script's.
- Give the voice one start time and work the pictures out from that plus its word times, so they keep moving before the first word and after the last.
- A picture change feels right about 0.3 seconds before the next sentence, and on the word itself at a reveal.

## Use found sound

Take only what the user supplies with the rights to it, or CC0 and CC BY recordings. Write each one's source, licence and credit line in `sound/credits.md`. If the rights are unclear, make the sound yourself.

## Balance it

The voice must be clear on a phone speaker. Start the music 12 to 20 dB below it, dip before the first word and return slowly. The render turns the whole film up or down to about -14 LUFS and catches the peaks; the balance inside it is yours.

You probably can't hear, so look, and say that you looked rather than listened:

```bash
node <make-html-film>/scripts/pagefilm.mjs render film.html -o out/sound.wav --jump     # only the sound, in seconds
ffmpeg -y -i out/sound.wav -lavfi showspectrumpic=s=1600x600 out/sound.png
ffmpeg -v error -i out/sound.wav -af "asetnsamples=48000,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-" -f null - | grep -o 'level=.*'
```

The last one prints the loudness of each second. In the picture, hits should stand where the film hits, beds should be soft clouds rather than hard lines, and gaps should be the ones you meant. In the numbers, the moment that matters should stand out. A flat row is a flat film. Then ask the user to listen.
