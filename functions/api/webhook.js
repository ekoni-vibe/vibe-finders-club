const TARGET_ZIPS = ['38118', '44105', '63116', '64130'];
const REVERSE_API_BASE_URL = 'https://api.reverseapi.dev/v1/real-estate/search';
const SENSITIVE_TERM_PATTERN = /routing|account|iban|swift/i;

function timingSafeEqual(left, right) {
  if (left.length !== right.length) return false;

  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function isAuthorized(request, secret) {
  if (!secret) return false;

  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return false;

  return timingSafeEqual(authorization.slice(7), secret);
}

function containsSensitiveTerms(body) {
  return SENSITIVE_TERM_PATTERN.test(JSON.stringify(body));
}

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;

  const parsed = Number(value.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function extractListings(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  const candidates = [
    payload.listings,
    payload.properties,
    payload.results,
    payload.data,
    payload.items,
  ];
  return candidates.find(Array.isArray) || [];
}

function normalizeListing(listing, zip) {
  if (!listing || typeof listing !== 'object') return null;

  const address = listing.address
    || listing.streetAddress
    || listing.formattedAddress
    || listing.location?.address
    || null;
  const listPrice = toNumber(
    listing.listPrice ?? listing.list_price ?? listing.price ?? listing.askingPrice
  );
  const estimatedValue = toNumber(
    listing.estimatedValue
      ?? listing.estimated_value
      ?? listing.avm
      ?? listing.estimate
      ?? listing.value
  );

  if (!address || listPrice === null || estimatedValue === null) return null;

  return {
    address,
    zip: String(listing.zip ?? listing.postalCode ?? zip),
    listPrice,
    estimatedValue,
    sourceUrl: listing.sourceUrl ?? listing.url ?? null,
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default async function onRequest(request, env, ctx) {
  if (!isAuthorized(request, env.MAKE_COM_WEBHOOK_SECRET)) {
    return jsonResponse({ error: 'Unauthorized webhook request.' }, 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Request body must be valid JSON.' }, 400);
  }

  if (containsSensitiveTerms(body)) {
    return jsonResponse({ error: 'Payload contains prohibited banking information.' }, 400);
  }

  const results = await Promise.all(
    TARGET_ZIPS.map(async (zip) => {
      const response = await fetch(`${REVERSE_API_BASE_URL}?zip=${zip}`, {
        headers: { Accept: 'application/json' },
        cf: { cacheTtl: 300, cacheEverything: true },
      });

      if (!response.ok) {
        throw new Error(`ReverseAPI request failed for ZIP ${zip}: ${response.status}`);
      }

      const payload = await response.json();
      return extractListings(payload)
        .map((listing) => normalizeListing(listing, zip))
        .filter(Boolean)
        .filter(({ listPrice, estimatedValue }) => estimatedValue >= listPrice * 1.2);
    })
  );

  const candidates = results.flat();
  return jsonResponse({
    ok: true,
    count: candidates.length,
    candidates,
  });
}
