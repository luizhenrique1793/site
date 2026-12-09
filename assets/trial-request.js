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
  const trialLink = document.getElementById('solicitar-teste');
  const brazilianNumber = /^55(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(?:9\d{8}|[2-5]\d{7})$/;
  let signupUrl;
  let previousSubmission;
  let requestId;

  function normalizePhone(value) {
    const enteredPhone = value.trim();
    if (!/^\+?[0-9().\s-]+$/.test(enteredPhone)) return '';

    const digits = enteredPhone.replace(/\D/g, '');
    const phone = !enteredPhone.startsWith('+') && digits.length <= 11 ? '55' + digits : digits;
    if (digits.length < 10 || !/^[1-9]\d{9,14}$/.test(phone)) return '';
    if (phone.startsWith('55') && !brazilianNumber.test(phone)) return '';
    return phone;
  }

  function openTrial(link) {
    signupUrl = link.href;
    dialog.showModal();
  }

  if (trialLink && window.location.hash === '#' + trialLink.id) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    openTrial(trialLink);
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.origin !== 'https://app.automaleads.com' || link.pathname !== '/criar-cadastro') return;

    event.preventDefault();
    openTrial(link);
  });

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', (event) => {
    if (submit.disabled) event.preventDefault();
  });
  for (const field of [nameField, phoneField]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }
  phoneField.addEventListener('blur', () => {
    const domestic = normalizePhone(phoneField.value).match(/^55(\d{2})(\d{4,5})(\d{4})$/);
    if (domestic) phoneField.value = '(' + domestic[1] + ') ' + domestic[2] + '-' + domestic[3];
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;

    const nome = nameField.value.trim();
    const telefone = normalizePhone(phoneField.value);
    const empresa = companyField.value.trim();
    nameField.setCustomValidity(nome ? '' : 'Informe seu nome.');
    phoneField.setCustomValidity(telefone ? '' : 'Informe um número válido com DDD ou com + e o código do país.');
    if (!form.reportValidity()) return;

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
