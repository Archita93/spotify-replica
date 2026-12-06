// Renders the middle "main view" for each route.
const Views = {
  home(lib) {
    const all = lib.collections;
    const recents = Recents.get().map(id => lib.byId[id]).filter(Boolean);
    return `
      <div class="home">
        <div class="chips"><span class="chip active">All</span><span class="chip">Music</span></div>
        <div class="quick-grid">
          ${all.map(c => `
            <div class="quick-item" data-open="${c.id}">
              <img src="${c.cover}" alt=""><span>${c.title}</span>
            </div>`).join('')}
        </div>

        <div class="section-head"><h2>Recents</h2><span>Show all</span></div>
        ${recents.length
          ? `<div class="card-row">${recents.map(Views.card).join('')}</div>`
          : `<p class="empty-note">Nothing played yet. Pick an album to get started.</p>`}

        <div class="section-head"><h2>Your playlists &amp; albums</h2><span>Show all</span></div>
        <div class="card-row">${all.map(Views.card).join('')}</div>
      </div>`;
  },

  card(c) {
    return `
      <div class="card" data-open="${c.id}">
        <img src="${c.cover}" alt="">
        <div class="card-title">${c.title}</div>
        <div class="card-sub">${c.type} • ${c.artist}</div>
      </div>`;
  },

  album(c) {
    const total = c.tracks.reduce((s, t) => s + (t.duration || 0), 0);
    const cur = Player.current;
    return `
      <div style="background: linear-gradient(${c.color || '#333'}, ${c.color || '#333'}99)">
        <div class="album-header">
          <img src="${c.cover}" alt="">
          <div>
            <div class="album-type">${c.type}</div>
            <div class="album-title">${c.title}</div>
            <div class="album-meta"><b>${c.artist}</b>${c.year ? ' • ' + c.year : ''} • ${c.tracks.length} songs, ${fmtTime(total)}</div>
          </div>
        </div>
      </div>
      <div class="album-body">
        <div class="album-actions">
          <button class="big-play" id="albumPlay">${Player.collection === c && !Player.audio.paused ? '&#10074;&#10074;' : '&#9654;'}</button>
        </div>
        <table class="track-table">
          <thead><tr><th>#</th><th>Title</th><th class="dur">&#9719;</th></tr></thead>
          <tbody>
            ${c.tracks.map((t, i) => `
              <tr class="track ${cur && cur.audio === t.audio ? 'active' : ''}" data-index="${i}">
                <td class="num"><span class="n">${i + 1}</span><span class="ic"><i></i><i></i><i></i></span></td>
                <td><div class="track-name">${t.title}</div><div class="track-artist">${t.artist}</div></td>
                <td class="dur">${fmtTime(t.duration)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  },

  lyrics() {
    const t = Player.current;
    if (!t) return `<div class="lyrics-page"><p class="no-lyrics">Play a song to see its lyrics.</p></div>`;
    // set the color in the page itself, so every redraw or reload keeps it
    return `
      <div class="lyrics-page" style="background:${(Player.collection && Player.collection.color) || 'var(--accent)'}">
        <div class="lyrics-lines" id="lyricsLines">${Views.lyricLines(Player.lyrics)}</div>
      </div>`;
  },

  lyricLines(lines) {
    if (!lines.length) return `<p class="no-lyrics">No lyrics for this song.</p>`;
    return lines.map((l, i) => `<div class="lyric-line" data-i="${i}" data-time="${l.time}">${l.text || '♪'}</div>`).join('');
  }
};
