// Hash routing (#/course, #/bite/1.4 …) so the app works from any folder on
// GitHub Pages with no server rewrites.
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name = '', ...args] = h.split('/').map(decodeURIComponent);
  return { name, args };
}

export const route = $state(parse());

window.addEventListener('hashchange', () => {
  Object.assign(route, parse());
  window.scrollTo(0, 0);
});

export function go(path) {
  location.hash = '#/' + path;
}

export function back(fallback = '') {
  if (history.length > 1) history.back();
  else go(fallback);
}
