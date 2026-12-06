// Player: owns the <audio> element, the queue, shuffle and repeat state.
const Player = {
  audio: null,
  queue: [],        // array of track objects
  index: -1,
  collection: null, // album/playlist the queue came from
  shuffle: false,
  repeat: 'off',    // 'off' | 'all' | 'one'
  lyrics: [],
  listeners: [],

  init() {
    this.audio = document.getElementById('audio');
    this.audio.volume = 0.8;

    // browswer indicates that the song's time changed
    // but chrome only says it about every 250ms
    // so instead of lighting up at 1:00.00
    // it lights up at 1:00.24
    // so app only glances at the clock 4 times a second
    // make the app glance at the clock 60 times a second while a song plays
    // so line lights up on time
    this.audio.addEventListener('timeupdate', () => this.emit('time'));
    this.audio.addEventListener('loadedmetadata', () => this.emit('time'));
    this.audio.addEventListener('play', () => this.emit('state'));
    this.audio.addEventListener('pause', () => this.emit('state'));
    this.audio.addEventListener('ended', () => this.onEnded());
  },

  on(fn) { this.listeners.push(fn); },
  emit(type) { this.listeners.forEach(fn => fn(type)); },

  get current() { return this.queue[this.index] || null; },

  async playCollection(collection, startIndex = 0) {
    this.collection = collection;
    this.queue = collection.tracks.slice();
    await this.load(startIndex, true);
  },

  async load(i, autoplay) {
    if (i < 0 || i >= this.queue.length) return;
    this.index = i;
    const t = this.current;
    this.audio.src = t.audio;
    this.lyrics = [];
    this.emit('track');
    Recents.add(this.collection);
    if (autoplay) this.audio.play();
    this.lyrics = await LRC.load(t.lrc);
    this.emit('lyrics');
  },

  toggle() {
    if (!this.current) return;
    if (this.audio.paused) this.audio.play(); else this.audio.pause();
  },

  next() {
    if (!this.queue.length) return;
    let i;
    if (this.shuffle) {
      // i = Math.floor(Math.random() * this.queue.length);
      // pick a random song that is not the current one unless playlist only has 1 song
      do { i = Math.floor(Math.random() * this.queue.length); }
      while (this.queue.length > 1 && i === this.index);

    } else {
      i = this.index + 1;
      if (i >= this.queue.length) {
        if (this.repeat === 'all') i = 0; else return;
      }
    }
    this.load(i, true);
  },

  prev() {
    if (!this.queue.length) return;
    if (this.audio.currentTime > 3) { this.audio.currentTime = 0; return; }
    this.load(Math.max(0, this.index - 1), true);
  },

  onEnded() {
    if (this.repeat === 'one') {
      this.audio.currentTime = 0;
      this.audio.play();
    } else {
      this.next();
    }
  },

  seek(seconds) { this.audio.currentTime = seconds; },
  setVolume(v) { this.audio.volume = v; },

  toggleShuffle() { this.shuffle = !this.shuffle; this.emit('modes'); },
  cycleRepeat() {
    this.repeat = { off: 'all', all: 'one', one: 'off' }[this.repeat];
    this.emit('modes');
  }
};

// Recently played collections, saved in localStorage.
const Recents = {
  key: 'tunebox-recents',
  get() {
    try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch { return []; }
  },
  add(collection) {
    if (!collection) return;
    const list = this.get().filter(id => id !== collection.id);
    list.unshift(collection.id);
    localStorage.setItem(this.key, JSON.stringify(list.slice(0, 8)));
  }
};

function fmtTime(s) {
  if (!isFinite(s)) return '0:00';
  s = Math.floor(s);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
