// functions/api/webhook.js
// Cloudflare Pages Function — Make.com / Airtable webhook handler
// Converts the legacy Express webhook (api/webhook.js + scripts/make-com-webhook.js)
// to the Cloudflare Pages Functions format.

const SENSITIVE_KEY_PATTERN = /routing|account|iban|swift|bank|wire/i;
const SENSITIVE_VALUE_PATTERNS = [
  /\b(?:routing|account)\s*(?:number|no\.?|#)\s*[:=#-]?\s*[A-Z0-9][A-Z0-9 -]{3,}/i,
  /\bIBAN\s*[:= -]?\s*[A-Z]{2}\d{2}[A-Z0-9 ]{8,}/i,
  /\b(?:SWIFT|BIC)\s*(?:code)?\s*[:= -]\s*[A-Z0-9]{8,11}\b/i,
];

function containsBankingPii(value) {
  if (Array.isArray(value)) {
    return value.some(containsBankingPii);
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([key, child]) =>
      SENSITIVE_KEY_PATTERN.test(key) || containsBankingPii(child)
    );
  }
  return typeof value === 'string' && SENSITIVE_VALUE_PATTERNS.some((p) => p.test(value));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

function isAuthorized(request) {
  const configuredSecret = (typeof process !== 'undefined' && process.env && process.env.MAKE_COM_WEBHOOK_SECRET) || undefined;
  const authorization = request.headers.get('authorization') || '';
  if (!configuredSecret || !authorization.startsWith('Bearer ')) return false;
  const providedSecret = authorization.slice('Bearer '.length);
  return timingSafeEqual(configuredSecret, providedSecret);
}

function getDeal(payload) {
  const deal = payload.deal || payload.record?.fields || payload.fields || payload;
  if (!deal || typeof deal !== 'object' || Array.isArray(deal)) {
    throw new TypeError('Payload must contain a deal object.');
  }
  return deal;
}

function calculateViabilityScore(deal) {
  if (!deal.arv || !deal.price) return 50;
  const margin = deal.arv - deal.price;
  const marginPercent = (margin / deal.arv) * 100;
  if (marginPercent > 30) return 90;
  if (marginPercent > 20) return 75;
  if (marginPercent > 10) return 60;
  return 40;
}

function determineOfferType(deal) {
  const score = calculateViabilityScore(deal);
  if (score >= 75) return 'Premium Cash';
  if (score >= 60) return 'Balloon Payment';
  return 'Standard Cash';
}

export async function onRequestPost(context) {
  try {
    if (!isAuthorized(context.request)) {
      return new Response(JSON.stringify({ error: 'Unauthorized webhook request.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let payload;
    try {
      payload = await context.request.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Request body must be valid JSON.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (containsBankingPii(payload)) {
      return new Response(JSON.stringify({ error: 'Payload contains prohibited banking information.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let deal;
    try {
      deal = getDeal(payload);
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const underwrittenDeal = {
      ...deal,
      stage: 'Underwritten',
      viabilityScore: calculateViabilityScore(deal),
      offerType: determineOfferType(deal),
      source: 'Airtable',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Deal processed successfully',
        dealId: underwrittenDeal.id || Date.now().toString(),
        underwriting: underwrittenDeal,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Internal server error', message: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

export async function onRequestGet(context) {
  return new Response(
    JSON.stringify({
      status: 'ok',
      timestamp: new Date().toISOString(),
      endpoint: '/api/webhook',
      service: 'DealRoom Make.com Webhook (Cloudflare Pages Functions)',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
