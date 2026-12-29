// MOCKUP data: becomes what the lastfm and funkwhale plugins publish.
const covers = ["loom", "clock", "canal", "stars", "typewriter", "hills"].map((name) => `/mock/${name}.jpg`);
const albums = [["The Loom", "Paper Moth"], ["Notation", "Ada & the Engines"], ["Lake Geneva, June", "Night Letters"], ["Seventh Variation", "Clara Vane"], ["Slow Mathematics", "The Bernoullis"], ["Ockham Garden", "Willow Choir"]];
const play = (minutes, track, album) => ({ track, album: albums[album][0], artist: albums[album][1], url: "https://music.example/", cover: covers[album], date: new Date(Date.UTC(2026, 11, 29, 15, 7) - minutes * 6e4) });
export default () => ({
	recent: [play(0, "Punched Card Waltz", 0), play(6, "Warp and Weft", 0), play(11, "A Table of Numbers", 1), play(18, "Note G", 1), play(310, "The Storm", 2), play(1180, "Prelude with Rain", 3), play(1186, "Variation in Grey", 3), play(1190, "Dividing by Two", 4), play(1500, "Lilac", 5), play(2700, "Punched Card Waltz", 0), play(2706, "The Storm", 2)],
	month: { plays: "718", artists: "106" },
	albums: albums.map(([title, artist], cover) => ({ title, artist, cover: covers[cover], plays: [74, 41, 38, 27, 19, 12][cover] })),
	artists: [["Paper Moth", 96], ["Ada & the Engines", 71], ["Night Letters", 52], ["Clara Vane", 40], ["The Bernoullis", 31]].map(([name, plays], i, all) => ({ name, plays, percent: Math.round((100 * plays) / all[0][1]) })),
});
