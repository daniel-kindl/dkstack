// Example jobs that the service pushes to the queue.
export function writeReport(sink, name, rows) {
  return async () => {
    for (const row of rows) {
      await sink.append(name, row);
    }
  };
}

export function parsePayload(text) {
  const data = JSON.parse(text);
  return () => data;
}
