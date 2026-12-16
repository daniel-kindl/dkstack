# Notes service

Use Node.js 24. No install step is necessary.

- Start with `npm start`. Set `PORT` to change port 3000.
  Set `DATA_FILE` to change the path to the data file.
- Check syntax with `npm run fast`.
- Run all tests with `npm test`.
- Run `npm run http` to try the HTTP API with a temporary file.
  It creates a note, retries the request and reads the note after a restart.
