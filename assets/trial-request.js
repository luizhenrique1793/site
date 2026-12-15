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
  const title = document.getElementById('trial-request-title');
  const formTitle = title.textContent;
  const intro = dialog.querySelector('[data-trial-intro]');
  const success = dialog.querySelector('[data-trial-success]');
  const signup = success.querySelector('[data-trial-signup]');
  const trialLink = document.getElementById('solicitar-teste');
  const brazilianNumber = /^55(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(?:9\d{8}|[2-5]\d{7})$/;
  const phoneCharacters = /^\+?[0-9().\s-]*$/;
  const phoneError = 'Informe um número válido com DDD ou com + e o código do país.';
  let previousSubmission;
  let requestId;

  function normalizePhone(value) {
    const enteredPhone = value.trim();
    if (!phoneCharacters.test(enteredPhone)) return '';

    const digits = enteredPhone.replace(/\D/g, '');
    const phone = !enteredPhone.startsWith('+') && digits.length <= 11 ? '55' + digits : digits;
    if (digits.length < 10 || !/^[1-9]\d{9,14}$/.test(phone)) return '';
    if (phone.startsWith('55') && !brazilianNumber.test(phone)) return '';
    return phone;
  }

  function formatDomesticPhone(digits) {
    if (!digits) return '';
    if (digits.length <= 2) return '(' + digits;

    const area = digits.slice(0, 2);
    const subscriber = digits.slice(2);
    const prefixLength = subscriber.startsWith('9') || subscriber.length > 8 ? 5 : 4;
    const prefix = subscriber.slice(0, prefixLength);
    const suffix = subscriber.slice(prefixLength);
    return '(' + area + ') ' + prefix + (suffix ? '-' + suffix : '');
  }

  function formatPhone(value, digits) {
    const hasCountryCode = value.trimStart().startsWith('+');
    if (digits.startsWith('55') && (hasCountryCode || digits.length > 11)) {
      const national = digits.slice(2);
      return national ? '+55 ' + formatDomesticPhone(national) : '+55';
    }
    if (hasCountryCode) return '+' + digits;
    return digits.length <= 11 ? formatDomesticPhone(digits) : digits;
  }

  function openTrial(link) {
    signup.href = link.href;
    title.textContent = formTitle;
    intro.hidden = false;
    form.hidden = false;
    success.hidden = true;
    dialog.showModal();
  }

  if (trialLink && window.location.hash === '#' + trialLink.id) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    openTrial(trialLink);
  }

  document.addEventListener('click', (event) => {
    if (dialog.open || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.origin !== 'https://app.automaleads.com' || link.pathname !== '/criar-cadastro') return;

    event.preventDefault();
    openTrial(link);
  });

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', (event) => {
    if (submit.disabled) event.preventDefault();
  });
  nameField.addEventListener('input', () => nameField.setCustomValidity(''));
  phoneField.addEventListener('input', (event) => {
    if (event.isComposing) return;
    const value = phoneField.value;
    if (!phoneCharacters.test(value.trim())) {
      phoneField.setCustomValidity(phoneError);
      return;
    }

    const digits = value.replace(/\D/g, '');
    const formatted = formatPhone(value, digits);
    phoneField.setCustomValidity(digits.length >= 10 && !normalizePhone(formatted) ? phoneError : '');
    if (formatted === value) return;

    const caret = phoneField.selectionStart ?? value.length;
    phoneField.value = formatted;
    if (caret === value.length) return;

    // Reposition by digit count so adding or removing punctuation does not move the edit.
    const digitsBeforeCaret = value.slice(0, caret).replace(/\D/g, '').length;
    const positions = [...formatted.matchAll(/\d/g)];
    const previousDigit = positions[digitsBeforeCaret - 1];
    const nextDigit = positions[digitsBeforeCaret];
    const position = event.inputType === 'deleteContentForward'
      ? nextDigit?.index ?? formatted.length
      : (previousDigit?.index ?? -1) + 1;
    phoneField.setSelectionRange(position, position);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;

    const nome = nameField.value.trim();
    const telefone = normalizePhone(phoneField.value);
    const empresa = companyField.value.trim();
    nameField.setCustomValidity(nome ? '' : 'Informe seu nome.');
    phoneField.setCustomValidity(telefone ? '' : phoneError);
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

    form.reset();
    status.textContent = '';
    submit.disabled = false;
    close.disabled = false;
    form.hidden = true;
    intro.hidden = true;
    success.hidden = false;
    title.textContent = 'Solicitação recebida';
    title.focus();

    document.dispatchEvent(new Event('trial:saved'));
    if (sendTo && typeof window.gtag === 'function') {
      window.gtag('event', 'conversion', { send_to: sendTo, transaction_id: requestId });
    }
  });
})();
