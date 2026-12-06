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
    this.bindPlayerBar();
    Player.on(type => this.onPlayer(type));
    window.addEventListener('hashchange', () => this.router());
    document.getElementById('backBtn').onclick = () => history.back();
    document.getElementById('fwdBtn').onclick = () => history.forward();
    this.router();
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
      main.querySelectorAll('tr.track').forEach(row => {
        row.onclick = () => Player.playCollection(c, +row.dataset.index);
      });
    } else if (this.route === 'lyrics') {
      main.innerHTML = Views.lyrics();
      this.lastLyricIdx = -1;
      this.bindLyricClicks(main);
      this.updateLyrics();
    } else {
      main.innerHTML = Views.home(this.lib);
    }
    main.querySelectorAll('[data-open]').forEach(el => {
      el.onclick = () => location.hash = '#/album/' + el.dataset.open;
    });
    main.scrollTop = 0;
  },

  renderLibrary() {
    const ul = document.getElementById('libraryList');
    ul.innerHTML = this.lib.collections.map(c => `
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
      $('muteBtn').innerHTML = a.muted ? '&#128263;' : '&#128264;';
    };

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
      document.querySelector('.lyrics-page') && (document.querySelector('.lyrics-page').style.background = c.color);
      document.title = t.title + ' • ' + t.artist;
      this.renderLibrary();
      this.highlightTrackRows();
      if (this.route === 'lyrics') this.renderMain();
    }
    if (type === 'lyrics') {
      $('lyricsCardBody').innerHTML = Views.lyricLines(Player.lyrics);
      if (this.route === 'lyrics') this.renderMain();
      this.lastLyricIdx = -1;
      this.updateLyrics();
    }
    if (type === 'time') {
      const a = Player.audio;
      $('curTime').textContent = fmtTime(a.currentTime);
      $('durTime').textContent = fmtTime(a.duration);
      $('seekBar').value = a.duration ? (a.currentTime / a.duration) * 100 : 0;
      this.updateLyrics();
    }
    if (type === 'state') {
      $('playBtn').innerHTML = Player.audio.paused ? '&#9654;' : '&#10074;&#10074;';

      // Puts a label is-playing on the whole page while music plays, and removes it when paused
      document.body.classList.toggle('is-playing', !Player.audio.paused);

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
