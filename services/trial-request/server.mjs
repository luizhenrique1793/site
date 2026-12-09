import { createServer } from 'node:http';

const webhookUrl = URL.parse(process.env.CRM_WEBHOOK_URL ?? '');
if (!webhookUrl || webhookUrl.protocol !== 'https:' || webhookUrl.username || webhookUrl.password) {
  throw new Error('CRM_WEBHOOK_URL must be an HTTPS webhook URL without user credentials.');
}

const allowedOrigins = new Set(['https://automaleads.com', 'https://www.automaleads.com']);
const brazilianNumber = /^55(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(?:9\d{8}|[2-5]\d{7})$/;
const maxBodySize = 4096;
const pending = new Map();

function send(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  response.end(JSON.stringify(body));
}

async function forwardLead(lead) {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      body: new URLSearchParams(lead),
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok || response.status === 202) return false;

    const result = await response.json();
    // HubLabel also returns ok in draft mode, when it only records a mapping example.
    return result?.ok === true && result.modo !== 'teste';
  } catch {
    return false;
  }
}

const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (request, response) => {
  if (request.url === '/healthz' && request.method === 'GET') {
    return send(response, 200, { ok: true });
  }
  if (request.url !== '/solicitacao-teste') {
    return send(response, 404, { error: 'Route not found' });
  }

  const origin = request.headers.origin;
  if (!allowedOrigins.has(origin)) {
    return send(response, 403, { error: 'Origin not allowed' });
  }
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return response.end();
  }
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, OPTIONS');
    return send(response, 405, { error: 'Method not allowed' });
  }
  if (request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return send(response, 415, { error: 'Expected form data' });
  }

  let body = '';
  request.setEncoding('utf8');
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      body += chunk;
      if (Buffer.byteLength(body) > maxBodySize) {
        response.setHeader('Connection', 'close');
        return send(response, 413, { error: 'Form data is too large' });
      }
    }
  } catch {
    return send(response, 400, { error: 'Form data could not be read' });
  }

  const fields = new URLSearchParams(body);
  const nome = fields.get('nome')?.trim() ?? '';
  const telefone = fields.get('telefone') ?? '';
  const empresa = fields.get('empresa')?.trim() ?? '';
  const requestId = fields.get('solicitacao_id') ?? '';
  const validPhone = /^[1-9]\d{9,14}$/.test(telefone) && (!telefone.startsWith('55') || brazilianNumber.test(telefone));
  if (!nome || nome.length > 120 || empresa.length > 120 || !validPhone
      || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) {
    return send(response, 400, { error: 'Invalid contact fields' });
  }

  const lead = { nome, telefone, ...(empresa && { empresa }), origem: 'site', solicitacao_id: requestId };
  const serialized = JSON.stringify(lead);
  let submission = pending.get(requestId);
  if (submission && submission.serialized !== serialized) {
    return send(response, 409, { error: 'Request ID already used' });
  }
  if (!submission) {
    submission = { serialized, result: forwardLead(lead) };
    pending.set(requestId, submission);
    submission.result.then((saved) => {
      if (!saved) {
        pending.delete(requestId);
        return;
      }
      // Keep a short window for retries if the browser missed the response.
      setTimeout(() => pending.delete(requestId), 120000).unref();
    });
  }

  if (!(await submission.result)) {
    return send(response, 502, { saved: false });
  }
  return send(response, 200, { saved: true });
});

server.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
