export function playlist(commands) {
  let songs = [];
  const past = [];
  const future = [];
  const output = [];

  function edit(next) {
    past.push(songs);
    songs = next;
    future.length = 0;
  }

  for (const [action, title] of commands) {
    if (action === "add") edit([...songs, title]);
    if (action === "play" && songs.length) edit(songs.slice(1));
    if (action === "undo" && past.length) {
      future.push(songs);
      songs = past.pop();
    }
    if (action === "redo" && future.length) {
      past.push(songs);
      songs = future.pop();
    }
    if (action === "next") {
      const i = songs.indexOf(title);
      if (i >= 0) edit([title, ...songs.slice(0, i), ...songs.slice(i + 1)]);
    }
    if (action === "list") output.push(songs);
  }
  return output;
}
