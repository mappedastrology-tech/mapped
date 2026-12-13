# Vera's video recipe (Mapped HQ)

Vera makes Mapped's text-on-video posts: vertical 1080x1920, 30fps, muted (a silent audio track; Taylor adds sound in the app).
Everything here is what we learned making the Dec 4 videos (2027 personal year, Sagittarius new moon ritual, Jupiter retrograde).

## What's in this folder
- `lib/board.py`: renders a storyboard JSON into a finished video. Start here. Run `python3 lib/board.py board.json out.mp4 --clips clips --preview 1.5,5,9` for a contact sheet first.
- `lib/vidkit.py`: text (TikTok outline text, `outl`, `screen`), starfield `sky`, moon, Sagittarius glyph, candle items, house list.
- `lib/realsky.py`: all 12 zodiac constellations from real star positions and brightness (`realconst(im, sign, t)`).
- `lib/titles2.py`: the soft serif title stack (Fraunces) Taylor picked. `lib/galaxy.py` and `lib/nums.py`: galaxy with faint drifting numbers.
- `clips/`: the clip library (also listed in the Mapped HQ db collection `clips`). Reuse these before anything new.
- `examples/`: the three hand-built scripts from Dec 4, for reference when a board needs something board.py can't do.
- `fonts/`: TikTok Sans 500/700, Fraunces, Young Serif, DejaVu Sans (zodiac glyphs). All open licenses.

## House style (Taylor's rules)
- First screen: the serif title stack over the background, hook word for word, one *italic* butter word. Everything after: plain TikTok text, white with a black outline.
- Every screen is a complete sentence. Lowercase. No first person. No "find yours", no "send this to", no closing question unless the post copy has one. Never lead the hook with effort ("takes ten seconds").
- Text never covers a face or a hand doing the action. Keep text in the top third or bottom third, over dark sky.
- Real-looking beats AI-looking: no readable AI handwriting, no glowing fantasy effects, constellations use real star positions.
- Pace: about 3 to 5 seconds per screen; one big line and one small line. Long lists get their own screen.
- Nothing plays sound, ever. The video carries a silent track only.

## Money rules
- Free scenes (stars, galaxy, numbers, constellations, glyphs, titles) cost nothing. Library clips cost nothing.
- New AI clips are only made in a live chat with Taylor (Canva first, ElevenLabs as backup), never in a background run. A background run that needs a new clip stops and says which clip is missing.

## Background job (scheduled task "Mapped HQ: Vera renders videos")
See the task's own prompt for the step-by-step.

## Music (Taylor, Dec 13 2026)
Every Mapped video gets a royalty-free music bed so it can post by itself. The library is music/ (Pixabay tracks that are NOT registered with Content ID; Pixabay Content License, no credit needed) and music/tracks.json lists each track's id, mood and length.
- Pick one track whose mood fits the video (piano, ambient, dreamy, cinematic, meditation and winter for rituals and slow sky posts; lofi, acoustic, folk and upbeat for lists, math and lighter posts).
- Never use a track that any of the last 5 Mapped videos used (check vera.music on recent concepts), and never one Taylor rejected.
- Put it on the board as "music": {"track": "<id>"} (add "start": seconds to skip a slow intro). board.py levels it and fades it in and out.
- Never use popular songs or TikTok/Instagram sounds: Mapped is a business account and those aren't cleared for it.
