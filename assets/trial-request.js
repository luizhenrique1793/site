(() => {
  const dialog = document.getElementById('trial-request');
  const form = dialog.querySelector('form');
  const { endpoint, sendTo } = form.dataset;
  if (!endpoint || typeof dialog.showModal !== 'function') return;

  const nameField = form.elements.namedItem('nome');
  const phoneField = form.elements.namedItem('telefone');
  const companyField = form.elements.namedItem('empresa');
  const status = form.querySelector('[role="status"]');
  const submit = form.querySelector('[type="submit"]');
  const close = dialog.querySelector('[data-trial-close]');
  let signupUrl;
  let previousSubmission;
  let requestId;

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.origin !== 'https://app.automaleads.com' || link.pathname !== '/criar-cadastro') return;

    event.preventDefault();
    signupUrl = link.href;
    dialog.showModal();
  });

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', (event) => {
    if (submit.disabled) event.preventDefault();
  });
  for (const field of [nameField, phoneField]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;

    const nome = nameField.value.trim();
    const enteredPhone = phoneField.value.trim();
    const phoneDigits = enteredPhone.replace(/\D/g, '');
    const empresa = companyField.value.trim();
    nameField.setCustomValidity(nome ? '' : 'Informe seu nome.');
    const validPhone = /^\+?[0-9().\s-]+$/.test(enteredPhone) && /^\d{10,15}$/.test(phoneDigits);
    phoneField.setCustomValidity(validPhone ? '' : 'Informe um WhatsApp válido, com DDD.');
    if (!form.reportValidity()) return;

    const telefone = phoneDigits.length <= 11 && !enteredPhone.startsWith('+') ? '55' + phoneDigits : phoneDigits;
    const submission = JSON.stringify([nome, telefone, empresa]);
    if (submission !== previousSubmission) {
      requestId = crypto.randomUUID();
      previousSubmission = submission;
    }
    submit.disabled = true;
    close.disabled = true;
    status.textContent = 'Enviando sua solicitação…';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: new URLSearchParams({ nome, telefone, ...(empresa && { empresa }), origem: 'site', solicitacao_id: requestId }),
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok || response.status === 202 || (await response.json()).saved !== true) {
        throw new Error('CRM did not confirm the request');
      }
    } catch {
      status.textContent = 'Não foi possível confirmar o envio. Tente novamente.';
      submit.disabled = false;
      close.disabled = false;
      return;
    }

    status.textContent = 'Solicitação recebida. Abrindo o cadastro…';
    const nextUrl = signupUrl;
    let continued = false;
    const continueToSignup = () => {
      if (continued) return;
      continued = true;
      dialog.close();
      form.reset();
      submit.disabled = false;
      close.disabled = false;
      status.textContent = '';
      window.location.assign(nextUrl);
    };
    if (!sendTo || typeof window.gtag !== 'function') {
      continueToSignup();
      return;
    }

    window.setTimeout(continueToSignup, 1500);
    window.gtag('event', 'conversion', {
      send_to: sendTo,
      transaction_id: requestId,
      event_callback: continueToSignup,
      event_timeout: 1200
    });
  });
})();
