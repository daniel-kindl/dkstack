// Stops the process after the queue has finished its work.
export function installShutdown(queue, { proc = process, log = () => {} } = {}) {
  let closing = false;

  async function handler(signal) {
    if (closing) {
      return;
    }
    closing = true;
    log(`received ${signal}, draining`);
    await queue.drain();
    log('drained, exiting');
    proc.exit(0);
  }

  proc.on('SIGTERM', () => handler('SIGTERM'));
  proc.on('SIGINT', () => handler('SIGINT'));
  return handler;
}
