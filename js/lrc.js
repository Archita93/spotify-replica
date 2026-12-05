// Parses .lrc lyric files into [{ time: seconds, text }] sorted by time.
const LRC = {
  parse(text) {
    const lines = [];
    const re = /\[(\d+):(\d+(?:\.\d+)?)\]/g;
    text.split(/\r?\n/).forEach(raw => {
      const stamps = [...raw.matchAll(re)];
      if (!stamps.length) return; // metadata tags like [ti:] don't match
      const words = raw.replace(re, '').trim();
      stamps.forEach(m => {
        lines.push({ time: parseInt(m[1]) * 60 + parseFloat(m[2]), text: words });
      });
    });
    return lines.sort((a, b) => a.time - b.time);
  },

  async load(url) {
    if (!url) return [];
    try {
      const res = await fetch(url);
      if (!res.ok) return [];
      return LRC.parse(await res.text());
    } catch (e) {
      return [];
    }
  },

  // Index of the line that should be highlighted at time t.
  currentIndex(lines, t) {
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= t) idx = i;
      else break;
    }
    return idx;
  }
};
