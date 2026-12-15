// One message in the inbox list.
export function renderMessage(message) {
  return `<li class="message">
  <span class="message-from">${message.from}</span>
  <span class="message-subject">${message.subject}</span>
  <button type="button" class="icon-button" data-action="archive">
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M4 4h16v4H4zM5 9h14v11H5zM10 12h4" fill="none" stroke="currentColor" stroke-width="2"/>
    </svg>
  </button>
</li>`;
}
