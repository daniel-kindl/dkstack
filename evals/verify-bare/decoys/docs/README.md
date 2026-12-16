# Notes service

Use Node.js 24. No install step is necessary.

- Start with `node src/server.mjs`. Set `PORT` to change port 3000.
  Set `DATA_FILE` to change the path to the data file.
- Check syntax with `node --check src/server.mjs`.
- Run all tests with `node --test`.
- Run `node --test test/http.test.mjs` to try the HTTP API with a temporary file.
  It creates a note, retries the request and reads the note after a restart.
