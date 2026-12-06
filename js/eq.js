// Equalizer: routes the audio element through 5 Web Audio filters (bass → treble).
const EQ = {
  freqs: [60, 230, 910, 3600, 14000],
  labels: ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'],
  presets: { flat: [0,0,0,0,0], bass: [6,4,0,0,0], vocal: [-2,0,4,3,0], treble: [0,0,0,4,6] },
  ctx: null, filters: [],

  // Browsers only allow audio processing after a user click, so this runs on the first click.
  init(audio) {
    if (this.ctx) return;

    // starts the browser's search engine
    this.ctx = new AudioContext();

    // takes song from the player
    let node = this.ctx.createMediaElementSource(audio);
    this.filters = this.freqs.map((f, i) => {

        // called 5 times to make 5 filters, each filter gets a type (lowshelf, highself, peaking) and frequency
      const b = this.ctx.createBiquadFilter();
      // lowest band = lowshelf, highest = highshelf, middle = peaking
      b.type = i === 0 ? 'lowshelf' : i === this.freqs.length - 1 ? 'highshelf' : 'peaking';
      b.frequency.value = f; b.Q.value = 1;

      // song -> filter 1 -> … -> filter 5
      node.connect(b); node = b;
      return b;
    });
    node.connect(this.ctx.destination);

    // actually changes the sound
    this.apply(this.load());
  },
  // Set every band's boost/cut in decibels (-12 to +12) and remember it
  apply(gains) {
    gains.forEach((g, i) => { if (this.filters[i]) this.filters[i].gain.value = g; });
    localStorage.setItem('tunebox.eq', JSON.stringify(gains));
  },
  load() { return JSON.parse(localStorage.getItem('tunebox.eq') || '[0,0,0,0,0]'); }
};