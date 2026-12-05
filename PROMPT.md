# v1 Prompt (verbatim)

This is the prompt given to the AI to generate the first version (v1) of the app. Five Spotify desktop screenshots were attached alongside it as visual reference.

## Message 1

Spotify


Landing Page (or Home): 

* Shows Recents, Top mixes, playlists on the side bar, current song, with lyrics and about the artist at the bottom
* Song playing - currently paused


 
Album page

* Shows Album, current song, playlist on the sidebar, with lyrics and about the artist at the bottom
* Song playing - currently paused



* Lyrics page 
* Current music playing - lyrics is synced 


* My spotify profile
* Current song playing, playlist on the sidebar, lyrics with about the artists, top tracks and artists this month



* My playlists (more focused on the profile)
* Song, about artist, album page, songs of the album   

using this, help em figure out the scope of the app for first iteration

## Message 2

yes, feel right 

1. App shell: library sidebar, a main view in the middle, the right “Now Playing” panel, and the bottom player bar as they all consistently appear in the 5 screenshots

1. Player bar: play/pause, next/prev, shuffle, repeat, a seek bar with times, and volume. The current track shows a green highlight in lists.
2. Album/playlist page: a header with cover, title and song count, a big green play button, and a track list with #, title, artist and duration. Clicking a track plays it.
3. Home page (simplified): a "Recents" row and a grid of your playlists or albums. Skipping the "Made for you" mixes, since that requires ML.
4. Now Playing panel: cover, title, artist, and a small lyrics card.
5. Synced lyrics page: full-screen lyrics where the current line is highlighted and scrolls with the song. For this, I intend to use .lrc files, as they have timestamps per line. 


these are my features of spotify under scope, use the screenshots to help em replocate the first version of this app
