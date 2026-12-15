// Plain text from a page's HTML, and its first few sentences — for recaps.
export function plain(html) {
  return html
    .replace(/<(td|th)[^>]*>/g, ' ')
    .replace(/<\/(p|li|tr|h\d)>/g, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .replace(/(\.\s*){2,}/g, '. ')
    .trim();
}

export function firstSentences(html, n = 2) {
  // Headings aren't sentences — leave them out.
  const s = plain(html.replace(/<h\d[^>]*>[\s\S]*?<\/h\d>/g, '')).match(/[^.!?]+[.!?]+/g) ?? [];
  return s.slice(0, n).join(' ').trim();
}
