// The footer of each page.
export function renderFooter(year = 2026) {
  return `<footer class="site-footer">
  <p>Linden Books, 14 Linden Street. Open Tuesday to Saturday.</p>
  <form class="newsletter" action="/newsletter" method="post">
    <label for="newsletter-email">Get our monthly book letter</label>
    <input id="newsletter-email" name="email" type="email" autocomplete="email" required>
    <button type="submit">Subscribe</button>
  </form>
  <p>&copy; ${year} Linden Books</p>
</footer>`;
}
