document.addEventListener('click', (event) => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;

  const link = event.target.closest('a[href]');
  if (link?.origin !== 'https://wa.me' || link.pathname !== '/5544974006015') return;

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'conversion', {
      send_to: 'AW-18138072784/ZIvQCNGYkaccENCN9MhD'
    });
  }
});
