# Tunebox - a Spotify-style music player (CMPT 365 Project 2)

A Spotify-style music player built with plain HTML, CSS and JavaScript (no build step, no libraries).
The first AI-generated version is kept untouched as the first git commit ("v1: initial AI-generated version"); `PROMPT.md` holds the prompt that produced it. Later commits contain my debugging fixes and the extension. Run `git log` to see the history. 

## Features in scope
1. **App shell**: library sidebar (left), main view (middle), Now Playing panel (right), player bar (bottom).
2. **Player bar**: play/pause, next/prev, shuffle, repeat (off → all → one), seek bar with times, volume. The current track is highlighted green in lists.
3. **Album / playlist page**: header with cover, title, song count; big green play button; track list with #, title, artist, duration. Click a track to play it.
4. **Home (simplified)**: quick-access grid, a "Recents" row (saved in localStorage), and a grid of your albums/playlists.
5. **Now Playing panel**: cover, title, artist, a small lyrics card, and "About the artist".
6. **Synced lyrics page** (`#/lyrics`, or the ♫ button in the player bar): full-screen lyrics from `.lrc` files; the current line is highlighted and scrolls with the song.

## Run it
The app loads `data/library.json` and `.lrc` files with `fetch`, so it must be served over HTTP (opening `index.html` directly with `file://` will not work).

Use a server that supports HTTP Range requests, otherwise seeking in long MP3s jumps back to 0:00 (see the report, debugging log). `python3 -m http.server` does not support them; RangeHTTPServer does:

```bash
cd spotify-v1
python3 -m pip install rangehttpserver
python3 -m RangeHTTPServer 8000
```
Then open http://localhost:8000 in Chrome. Click anywhere once so the browser allows audio processing (needed for the equalizer).


## Project layout
```
index.html          page structure (shell, panels, player bar)
css/style.css       dark theme and layout
js/lrc.js           .lrc parser + "which line is current" lookup
js/player.js        audio element, queue, shuffle/repeat, recents
js/views.js         HTML for Home, Album and Lyrics views
js/app.js           startup, hash routing, wiring UI to the player
data/library.json   albums and playlists
media/audio/        audio files (MP3 songs and the Study Mix test tones)
media/covers/       cover images
media/lyrics/       .lrc lyric files
```

## Adding your own music
The app ships with 10 real songs and 8 short test tones (Study Mix).

1. Copy your files in:
   - MP3s → `media/audio/` (e.g. `media/audio/my-song.mp3`)
   - Cover art (jpg/png/svg) → `media/covers/`
   - Lyrics → `media/lyrics/my-song.lrc`
2. Add an entry to `data/library.json` under `"albums"` (or `"playlists"`):

```json
{
  "id": "my-album",
  "title": "My Album",
  "artist": "Artist Name",
  "year": 2020,
  "type": "Album",
  "color": "#6b0f1a",
  "cover": "media/covers/my-album.jpg",
  "about": "A short bio of the artist.",
  "tracks": [
    {
      "title": "My Song",
      "artist": "Artist Name",
      "audio": "media/audio/my-song.mp3",
      "lrc": "media/lyrics/my-song.lrc",
      "duration": 214
    }
  ]
}
```
- `id` must be unique (it's used in the URL, `#/album/my-album`).
- `color` tints the album header, lyrics card and lyrics page.
- `duration` is in seconds (shown in the track list).
- `lrc` is optional; leave it out if you don't have lyrics.

### .lrc format
One line per lyric, each starting with a `[mm:ss.xx]` timestamp:
```
[ti:My Song]
[ar:Artist Name]
[00:12.50]First line of the song
[00:16.80]Second line
[00:21.10]Third line
```
You can find .lrc files online (e.g. LRCLIB) or make them with an LRC editor.
