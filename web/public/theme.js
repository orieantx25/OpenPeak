// Sets light or dark before the page is drawn, so it never flashes.
try { document.documentElement.dataset.theme = JSON.parse(localStorage.getItem('theme')) || 'light' } catch { /* no saved choice */ }
