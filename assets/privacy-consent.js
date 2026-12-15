(()=>{
  const key='automaleads_cookie_consent';
  function startMetaPixel(){
    if (!window.fbq) {
      const fbq = window.fbq = function(){
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
        else fbq.queue.push(arguments);
      };
      window._fbq = window._fbq || fbq;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    const pixel = '1558882342729150';
    window.fbq('set', 'autoConfig', false, pixel);
    window.fbq('init', pixel);
    window.fbq('track', 'PageView');

    const sent = new Set();
    function track(event, name){
      const id = event + ':' + name;
      if (sent.has(id)) return;
      sent.add(id);
      window.fbq('track', event, {content_name: name});
    }
    document.addEventListener('trial:saved', () => track('Lead', 'Solicitar teste gratuito'));
    // O formulário intercepta os links de teste no document antes de o clique chegar à janela.
    window.addEventListener('click', event => {
      if (event.defaultPrevented) return;
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      if (link.hostname === 'wa.me' || link.hostname === 'api.whatsapp.com') {
        track('Contact', link.innerText.trim().slice(0, 60) || 'WhatsApp');
      } else if (link.hostname === 'app.automaleads.com' && link.pathname === '/criar-cadastro'
                 && !link.hasAttribute('data-trial-signup')) {
        track('Lead', 'Começar teste gratuito');
      }
    });
  }
  const updateConsent=granted=>{
    if(typeof window.gtag==='function')window.gtag('consent','update',{
      ad_storage:granted?'granted':'denied',
      analytics_storage:granted?'granted':'denied',
      ad_user_data:granted?'granted':'denied',
      ad_personalization:granted?'granted':'denied'
    });
    if (granted) startMetaPixel();
  };
  let saved=null;
  try{saved=localStorage.getItem(key)}catch(error){}
  // Quem aceitou o aviso anterior ainda não viu a opção com o Meta Pixel.
  if(saved==='rejected' || saved==='accepted-v2'){updateConsent(saved==='accepted-v2');return}
  const banner=document.createElement('div');
  const privacyUrl=new URL('../politica-de-privacidade.html',document.currentScript.src).href;
  banner.className='privacy-consent visible';
  banner.setAttribute('role','dialog');
  banner.setAttribute('aria-label','Preferências de privacidade');
  banner.innerHTML=`<p>Com sua autorização, usamos cookies, Google Ads e Meta Pixel para medir visitas e resultados de campanhas. <a href="${privacyUrl}">Saiba mais</a>.</p><div class="privacy-actions"><button type="button" data-consent="rejected">Somente essenciais</button><button class="accept" type="button" data-consent="accepted">Aceitar</button></div>`;
  document.body.appendChild(banner);
  banner.querySelectorAll('[data-consent]').forEach(button=>button.addEventListener('click',()=>{
    const value=button.dataset.consent;
    try{localStorage.setItem(key,value==='accepted'?'accepted-v2':value)}catch(error){}
    updateConsent(value==='accepted');
    banner.remove();
  }));
})();
