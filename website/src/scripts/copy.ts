/** Copies the command beside each Copy button. Selects it when the browser blocks the clipboard. */

const SHOWN_MS = 1500;

async function copy(button: HTMLButtonElement): Promise<void> {
  const command = button.parentElement?.querySelector('[data-command]');
  const word = button.querySelector('span');
  if (command === null || command === undefined || word === null) return;
  try {
    await navigator.clipboard.writeText(command.textContent);
    word.textContent = 'Copied';
  } catch {
    getSelection()?.selectAllChildren(command);
    word.textContent = 'Selected';
  }
  setTimeout(() => {
    word.textContent = 'Copy';
  }, SHOWN_MS);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  button.addEventListener('click', () => {
    void copy(button);
  });
}
