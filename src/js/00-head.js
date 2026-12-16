// Single-file stereo spectrum. The foreground is computed from the current bands and time.
// Drop local audio or use ?src=URL over HTTP. ?at=SECONDS chooses the time, ?play=1 starts playback.
// Round 7: songs carry their cover onto a spinning disc (or His own picture: drop or choose one), several songs make a playlist (L:
// in order or shuffled, repeat all or one, saved lists, .json export / import), N / Shift+N skip.
// Round 8: the keyboard's media keys and Windows' media overlay (Media Session), synced .lrc lyrics (in the view and in a video export),
// the playlist's crossfade (the next song prepared while one plays). ?lrc=URL (with ?src=, for renders), ?loff= its timing in seconds.
// ?t= phase (still), ?theme=light, ?guides=1, ?anim=1, ?img=URL (over http: a picture for the disc, for renders)
const W = 2560, H = 1440, LOOP = 12, TAU = Math.PI * 2, D45 = Math.PI / 4;
const q = new URLSearchParams(location.search);
