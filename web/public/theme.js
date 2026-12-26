// Sets light or dark before the page is drawn, so it never flashes.
try { document.documentElement.dataset.theme = JSON.parse(localStorage.getItem('theme')) || 'light' } catch { /* no saved choice */ }

// Phones get their own layout. The page's code draws it, so the wide page waits out of sight for a moment. Articles are plain text and show at once.
if (matchMedia('(max-width:767px),(max-height:500px) and (pointer:coarse)').matches) {
  document.documentElement.dataset.phone = ''
  if (!/^\/articles\/./.test(location.pathname)) document.documentElement.dataset.wait = ''
}
