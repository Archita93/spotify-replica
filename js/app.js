// App bootstrap: loads the library, handles routing and wires the UI to the Player.
const App = {
  lib: null,
  route: 'home',
  routeArg: null,
  lastLyricIdx: -1,

  async init() {
    Player.init();
    const res = await fetch('data/library.json');
    const data = await res.json();
    const collections = [...(data.playlists || []), ...(data.albums || [])];
    this.lib = { collections, byId: Object.fromEntries(collections.map(c => [c.id, c])) };
    this.renderLibrary();

    // Click a chip to filter the library, click it again to clear
    document.querySelectorAll('.sidebar .chip').forEach(ch => ch.onclick = () => {
      this.libFilter = this.libFilter === ch.dataset.filter ? null : ch.dataset.filter;
      document.querySelectorAll('.sidebar .chip').forEach(x => x.classList.toggle('active', x.dataset.filter === this.libFilter));
      this.renderLibrary();
    });

    this.bindPlayerBar();
    Player.on(type => this.onPlayer(type));
    window.addEventListener('hashchange', () => this.router());
    document.getElementById('backBtn').onclick = () => history.back();
    document.getElementById('fwdBtn').onclick = () => history.forward();
    this.router();

    // restore the last song, paused, at the same position
    const s = JSON.parse(localStorage.getItem('tunebox.last') || 'null');
    const c = s && this.lib.byId[s.c];
    if (c) {
      Player.collection = c;
      Player.queue = c.tracks.slice();
      Player.audio.addEventListener('loadedmetadata', () => Player.audio.currentTime = s.t, { once: true });
      Player.load(s.i, false);
    }
  },

  router() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    this.route = parts[0] || 'home';
    this.routeArg = parts[1];
    this.renderMain();
  },

  renderMain() {
    const main = document.getElementById('mainView');
    if (this.route === 'album' && this.lib.byId[this.routeArg]) {
      const c = this.lib.byId[this.routeArg];
      main.innerHTML = Views.album(c);
      document.getElementById('albumPlay').onclick = () => {
        if (Player.collection === c && Player.current) Player.toggle();
        else Player.playCollection(c, 0);
      };

      // clicking the current song pauses or plays it
      // clicking any other song plays that one
      main.querySelectorAll('tr.track').forEach(row => {
        row.onclick = () => {
          const track = c.tracks[+row.dataset.index];
          // same song already loaded? just pause/play it, like Spotify
          if (Player.collection === c && Player.current && Player.current.audio === track.audio) Player.toggle();
          else Player.playCollection(c, +row.dataset.index);
        };
      });

    } else if (this.route === 'lyrics') {
      main.innerHTML = Views.lyrics();
      this.lastLyricIdx = -1;
      this.bindLyricClicks(main);
      this.updateLyrics();
    } else {
      main.innerHTML = Views.home(this.lib);
      // Home chips: switch the highlight (no podcasts, so nothing to filter)
      main.querySelectorAll('.chip').forEach(ch => ch.onclick = () => {
      main.querySelectorAll('.chip').forEach(x => x.classList.toggle('active', x === ch));
      });
    }
    main.querySelectorAll('[data-open]').forEach(el => {
      el.onclick = () => location.hash = '#/album/' + el.dataset.open;
    });
    main.scrollTop = 0;
  },

  renderLibrary() {
    const ul = document.getElementById('libraryList');
    // decides which items go in the sidebar before they are drawn
    // so show every item if no chip is picked, otherwise only the ones whose type matches the chip
    ul.innerHTML = this.lib.collections.filter(c => !this.libFilter || c.type === this.libFilter).map(c => `
      <li data-open="${c.id}" class="${Player.collection === c ? 'playing' : ''}">
        <img src="${c.cover}" alt="">
        <div><div class="lib-title">${c.title}</div><div class="lib-sub">${c.type} • ${c.artist}</div></div>
      </li>`).join('');
    ul.querySelectorAll('li').forEach(li => {
      li.onclick = () => location.hash = '#/album/' + li.dataset.open;
    });
  },

  bindPlayerBar() {
    const $ = id => document.getElementById(id);
    $('playBtn').onclick = () => Player.toggle();
    $('nextBtn').onclick = () => Player.next();
    $('prevBtn').onclick = () => Player.prev();
    $('shuffleBtn').onclick = () => Player.toggleShuffle();
    $('repeatBtn').onclick = () => Player.cycleRepeat();
    $('seekBar').oninput = e => {
      const d = Player.audio.duration || 0;
      Player.seek(e.target.value / 100 * d);
    };
    $('volumeBar').oninput = e => Player.setVolume(+e.target.value);
    // toggle mute and swaps icon to mute and back
    // muting allows it to restore previous volume 
    $('muteBtn').onclick = () => {
      const a = Player.audio;
      a.muted = !a.muted;
      $('muteBtn').dataset.tip = a.muted ? 'Unmute' : 'Mute';
      $('muteBtn').innerHTML = a.muted ? '&#128263;' : '&#128264;';
    };

    // On hover, work out what time the mouse is over and show it in a bubble
    $('seekBar').onmousemove = e => {
      const bar = e.target.getBoundingClientRect();
      const thumb = 12; // width of the slider handle in px
      const pct = Math.min(Math.max((e.clientX - bar.left - thumb / 2) / (bar.width - thumb), 0), 1);
      
      $('seekTip').textContent = fmtTime(Math.round(pct * (Player.audio.duration || 0)));
      $('seekTip').style.left = (e.clientX - bar.left + e.target.offsetLeft) + 'px';
      e.target.style.setProperty('--h', pct * 100 + '%'); // grey preview up to the mouse
    };

    $('seekBar').onmouseleave = e => e.target.style.setProperty('--h', '0%');

    // Show more / Show less: expand the lyrics card in place and switch its title
    $('lyricsMore').onclick = () => {
      const open = $('lyricsCard').classList.toggle('expanded');
      $('lyricsMore').textContent = open ? 'Show less' : 'Show more';
      $('lyricsTitle').textContent = open ? 'Lyrics' : 'Lyrics preview';
    };

    // Enter full screen: lyrics page fills the whole monitor (Esc to exit)
    $('lyricsFull').onclick = () => {
      location.hash = '#/lyrics';
      $('mainView').requestFullscreen();
    };
    // Cinema mode: lyrics fill the app window, side panels hidden; click again or press Esc to exit
    $('lyricsCinema').onclick = () => {
      location.hash = '#/lyrics';
      document.body.classList.toggle('cinema');
    };

    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('cinema'); });
      
    // Equalizer: start the audio routing on the first click (browser rule), then wire the panel
    // the user moves a slider, the app reads the number, gives it to the EQ engine, the sound changes, and the setting is saved for next time

    // starts the EQ on the first click
    document.addEventListener('click', () => EQ.init(Player.audio), { once: true });

    // loads saved settings - five gains the user picked last time or all 0 if none
    const saved = EQ.load();

    // build the 5 sliders for each band, slider is from -12 to +12, sets to saved value, add band name and puts it in the panel
    EQ.labels.forEach((l, i) => {
      const band = document.createElement('label');
      band.className = 'eq-band';
      const s = document.createElement('input');
      Object.assign(s, { type: 'range', min: -12, max: 12, step: 1, value: saved[i] });
      band.append(s, l);
      $('eqBands').append(band);
    });

    // helper to read all sliders 
    const sliders = () => [...$('eqBands').querySelectorAll('input')];

    // apply a setting, g is 5 gains, sends them to the filters
    const setEQ = g => { EQ.apply(g); $('eqBtn').classList.toggle('on', g.some(v => v !== 0)); }; // button turns green when EQ is active
    setEQ(saved);

    // open and close the panel
    $('eqBtn').onclick = () => $('eqPanel').classList.toggle('open');

    // dragging a slider
    $('eqBands').oninput = () => setEQ(sliders().map(s => +s.value));

    // clicking a preset
    $('eqPanel').querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
      const g = EQ.presets[b.dataset.preset];
      sliders().forEach((s, i) => s.value = g[i]);
      setEQ(g);
    });
  },

  onPlayer(type) {
    const $ = id => document.getElementById(id);
    const t = Player.current;
    if (type === 'track') {
      const c = Player.collection;
      $('pbCover').src = c.cover;
      $('pbTitle').textContent = t.title;
      $('pbArtist').textContent = t.artist;
      $('npHeader').textContent = c.title;
      $('npCover').src = c.cover;
      $('npTitle').textContent = t.title;
      $('npArtist').textContent = t.artist;
      $('aboutText').textContent = c.about || '';
      document.querySelector('.lyrics-card').style.background = c.color || '';
      
      // a song is loaded, so show the Now Playing panel content
      document.body.classList.add('has-track');

      document.querySelector('.lyrics-page') && (document.querySelector('.lyrics-page').style.background = c.color);
      document.title = t.title + ' • ' + t.artist;
      this.renderLibrary();
      this.highlightTrackRows();
      if (this.route === 'lyrics') this.renderMain();
    }
    if (type === 'lyrics') {
      $('lyricsCardBody').innerHTML = Views.lyricLines(Player.lyrics);

      // clicking a line in the side card jumps the song there too
      this.bindLyricClicks($('lyricsCardBody')); 
      if (this.route === 'lyrics') this.renderMain();
      this.lastLyricIdx = -1;
      this.updateLyrics();
    }
    if (type === 'time') {
      const a = Player.audio;
      $('curTime').textContent = fmtTime(a.currentTime);
      // round like library.json so list and bar agree
      $('durTime').textContent = fmtTime(Math.round(a.duration));
      $('seekBar').value = a.duration ? (a.currentTime / a.duration) * 100 : 0;
      $('seekBar').style.setProperty('--p', $('seekBar').value + '%'); // how much of the bar is filled

      // Use the real file length instead of the hand-typed duration in library.json
      if (Player.current && a.duration && Math.round(a.duration) !== Player.current.duration) {
        Player.current.duration = Math.round(a.duration);
        if (this.route === 'album') this.renderMain();
      }

      // remember playlist, song and position so a refresh can restore them
      if (Player.collection) 
        localStorage.setItem('tunebox.last', JSON.stringify({ c: Player.collection.id, i: Player.index, t: Player.audio.currentTime }));
      this.updateLyrics();
    }

    if (type === 'state') {
      $('playBtn').innerHTML = Player.audio.paused ? '&#9654;' : '&#10074;&#10074;';
      $('playBtn').dataset.tip = Player.audio.paused ? 'Play' : 'Pause';


      // Puts a label is-playing on the whole page while music plays, and removes it when paused
      document.body.classList.toggle('is-playing', !Player.audio.paused);

      // while playing, check lyrics every screen refresh so 60 times per second
      // instead of relying only on time update (which is 4 times per second)
      if (!Player.audio.paused && !this.ticking) {
        this.ticking = true;
        const tick = () => {
          if (Player.audio.paused) { this.ticking = false; return; }
          this.updateLyrics();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }

      

      // Finds the big green play button on the playlist page
      const ap = document.getElementById('albumPlay');

      // if button on the current page, sets its symbol: ▶ (&#9654;) when paused, ❚❚ (&#10074;&#10074;) when playing
      // ? : means if paused, use the first one, else the second
      if (ap) ap.innerHTML = Player.audio.paused ? '&#9654;' : '&#10074;&#10074;';

    }
    if (type === 'modes') {
      $('shuffleBtn').classList.toggle('on', Player.shuffle);
      $('repeatBtn').classList.toggle('on', Player.repeat !== 'off');
      $('repeatBtn').innerHTML = Player.repeat === 'one' ? '&#8635;1' : '&#8635;';
      // in if (type === 'modes')
      $('shuffleBtn').dataset.tip = Player.shuffle ? 'Disable shuffle' : 'Enable shuffle';
      $('repeatBtn').dataset.tip = { off: 'Enable repeat', all: 'Enable repeat one', one: 'Disable repeat' }[Player.repeat];
      // in if (type === 'state')
      // in the muteBtn onclick, after a.muted = !a.muted


    }
  },

  highlightTrackRows() {
    const t = Player.current;
    document.querySelectorAll('tr.track').forEach(row => {
      const c = this.lib.byId[this.routeArg];
      const track = c && c.tracks[+row.dataset.index];
      row.classList.toggle('active', !!(t && track && track.audio === t.audio));
    });
  },

  // Highlight the current lyric line in both the panel card and the full page.
  updateLyrics() {
    const idx = LRC.currentIndex(Player.lyrics, Player.audio.currentTime);
    if (idx === this.lastLyricIdx) return;
    this.lastLyricIdx = idx;
    document.querySelectorAll('.lyric-line').forEach(el => {
      const i = +el.dataset.i;
      el.classList.toggle('current', i === idx);
      el.classList.toggle('past', i < idx);
    });
    const card = document.getElementById('lyricsCardBody');
    const cardLine = card.querySelector(`.lyric-line[data-i="${idx}"]`);
    // card is lyrics bpx on the right, cardline is the current lyric line inside it, scrolltop is how far the box is scrolled down
    // offsetTop - distance from the top of positioning parent
    // card has relative position so the parent is the card itself
    // so, cardLine.offsetTop is exactly the distance from the top of the card
    // if (cardLine) card.scrollTop = cardLine.offsetTop - card.offsetTop - 60;

    if (cardLine) card.scrollTo({ top: cardLine.offsetTop - 60, behavior: 'smooth' });
    const pageLine = document.querySelector(`#lyricsLines .lyric-line[data-i="${idx}"]`);
    if (pageLine) pageLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },

  bindLyricClicks(root) {
    root.querySelectorAll('.lyric-line').forEach(el => {
      el.onclick = () => Player.seek(+el.dataset.time);
    });
  }
};

App.init();
