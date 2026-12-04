// functions/api/webhook.js
// Cloudflare Pages Function: POST /api/webhook
// Handles Airtable/Make.com webhook deal submissions with 70% MAO underwriting.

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
  return typeof value === 'string' && SENSITIVE_VALUE_PATTERNS.some((pattern) => pattern.test(value));
}

function isAuthorized(request, configuredSecret) {
  if (!configuredSecret) return false;
  const authorization = request.headers.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) return false;
  const providedSecret = authorization.slice('Bearer '.length);
  const expectedBuffer = new TextEncoder().encode(configuredSecret);
  const providedBuffer = new TextEncoder().encode(providedSecret);
  if (expectedBuffer.length !== providedBuffer.length) return false;
  // Constant-time comparison
  let result = 0;
  for (let i = 0; i < expectedBuffer.length; i++) {
    result |= expectedBuffer[i] ^ providedBuffer[i];
  }
  return result === 0;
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
  const { request, env } = context;
  const configuredSecret = env.MAKE_COM_WEBHOOK_SECRET;

  if (!isAuthorized(request, configuredSecret)) {
    return new Response(JSON.stringify({ error: 'Unauthorized webhook request.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let payload;
  try {
    payload = await request.json();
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

  const normalizedDeal = {
    id: deal.id || Date.now().toString(),
    address: deal.fields?.Address || deal.address || 'Unknown',
    city: deal.fields?.City || deal.city || 'Unknown',
    zip: deal.fields?.ZIP || deal.zip || '00000',
    price: parseFloat(deal.fields?.Price || deal.price || 0),
    arv: parseFloat(deal.fields?.ARV || deal.arv || 0),
    repairCost: parseFloat(deal.fields?.Rehab || deal.repairCost || deal.rehab || 0),
    listingPrice: parseFloat(deal.fields?.Price || deal.listingPrice || deal.price || 0),
    source: 'Airtable',
    stage: 'Sourced',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!normalizedDeal.address || normalizedDeal.address === 'Unknown') {
    return new Response(JSON.stringify({ error: 'Missing required field: address' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const arv = normalizedDeal.arv;
  const repairCost = normalizedDeal.repairCost;
  const maximumAllowableOffer = arv > 0 ? Math.round(arv * 0.7 - repairCost) : 0;
  const assignmentFee = normalizedDeal.price > 0 ? Math.max(0, normalizedDeal.price - normalizedDeal.listingPrice) : 0;

  const underwriting = {
    dealId: normalizedDeal.id,
    maximumAllowableOffer,
    contractPrice: normalizedDeal.listingPrice,
    assignmentBuyerPrice: normalizedDeal.price,
    assignmentFee,
    viabilityScore: calculateViabilityScore(normalizedDeal),
    offerType: determineOfferType(normalizedDeal),
    cashOffer: Math.round(arv * 0.70 - repairCost),
  };

  return new Response(JSON.stringify({ ok: true, underwriting, deal: normalizedDeal }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
