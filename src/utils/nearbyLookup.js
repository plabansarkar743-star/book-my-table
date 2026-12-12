const CUISINE_EMOJIS = [
  { match: /indian|biryani|mughlai|tandoor|bengali/i, emoji: '🍛', accent: '#d97706' },
  { match: /chinese|asian|momos|thai|japanese|sushi/i, emoji: '🥢', accent: '#dc2626' },
  { match: /pizza|italian|pasta/i, emoji: '🍕', accent: '#e11d48' },
  { match: /cafe|coffee|bakery|dessert/i, emoji: '☕', accent: '#059669' },
  { match: /seafood|fish|coastal/i, emoji: '🦞', accent: '#0284c7' },
];

function formatCuisineLabel(rawCuisine) {
  if (!rawCuisine) return 'Multi-Cuisine';
  return rawCuisine
    .split(/[;,]/)
    .slice(0, 2)
    .map((part) => part.trim().replace(/_/g, ' '))
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' & ') || 'Multi-Cuisine';
}

function pickStyle(cuisine, amenity) {
  for (const entry of CUISINE_EMOJIS) {
    if (entry.match.test(cuisine) || entry.match.test(amenity)) {
      return { emoji: entry.emoji, accent: entry.accent };
    }
  }
  return amenity === 'cafe'
    ? { emoji: '☕', accent: '#059669' }
    : { emoji: '🍽️', accent: '#ef4b3f' };
}

/**
 * Reverse geocode coordinates via OpenStreetMap Nominatim
 */
export async function reverseGeocodeLocality(lat, lng, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14`;
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Geocoding unavailable');
  const data = await res.json();
  const addr = data.address || {};
  const area =
    addr.suburb ||
    addr.neighbourhood ||
    addr.town ||
    addr.city_district ||
    addr.village ||
    'Local Area';
  const city =
    addr.city ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    'West Bengal';
  return { area, city, displayName: `${area}, ${city}` };
}

/**
 * Fetch real nearby restaurants & cafes around (lat, lng) using OpenStreetMap Overpass API.
 * When districtName is passed, discovered venues are tagged under that district.
 */
export async function fetchNearbyOsmRestaurants(
  lat,
  lng,
  fallbackArea = 'Nearby',
  fallbackCity = 'West Bengal',
  options = {}
) {
  const { districtName = null, radiusMeters = 4500, skipGeocode = false } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const query = `
      [out:json][timeout:8];
      (
        node["amenity"~"restaurant|cafe"]["name"](around:${radiusMeters},${lat},${lng});
        way["amenity"~"restaurant|cafe"]["name"](around:${radiusMeters},${lat},${lng});
      );
      out center 25;
    `;

    const [geoResult, overpassRes] = await Promise.allSettled([
      skipGeocode
        ? Promise.resolve({
            area: fallbackArea,
            city: districtName || fallbackCity,
            displayName: districtName || fallbackCity,
          })
        : reverseGeocodeLocality(lat, lng, controller.signal),
      fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: controller.signal,
      }),
    ]);

    const placeInfo =
      geoResult.status === 'fulfilled'
        ? geoResult.value
        : {
            area: fallbackArea,
            city: districtName || fallbackCity,
            displayName: `${fallbackArea}, ${districtName || fallbackCity}`,
          };

    if (overpassRes.status !== 'fulfilled' || !overpassRes.value.ok) {
      return { placeInfo, restaurants: [] };
    }

    const json = await overpassRes.value.json();
    const seenNames = new Set();
    const mapped = [];

    for (const el of json.elements || []) {
      const tags = el.tags || {};
      const name = tags.name?.trim();
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (!name || elLat == null || elLng == null) continue;

      const dedupeKey = name.toLowerCase();
      if (seenNames.has(dedupeKey)) continue;
      seenNames.add(dedupeKey);

      const cuisine = formatCuisineLabel(tags.cuisine);
      const { emoji, accent } = pickStyle(cuisine, tags.amenity || '');
      const area = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:city'] || placeInfo.area;
      const city = districtName || tags['addr:state_district'] || tags['addr:city'] || placeInfo.city;
      const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
      const address = street ? `${street}, ${area}, ${city}` : `${area}, ${city}`;

      mapped.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        tagline: `${cuisine} dining in ${area}`,
        cuisine,
        city,
        area,
        address,
        phone: tags.phone || tags['contact:phone'] || '+91 98300 00000',
        lat: elLat,
        lng: elLng,
        rating: Number((4.3 + ((el.id % 6) * 0.1)).toFixed(1)),
        reviewCount: 45 + (el.id % 180),
        priceForTwo: tags.amenity === 'cafe' ? 750 : 1200 + ((el.id % 4) * 250),
        openingTime: '11:00',
        closingTime: '23:00',
        maxPartySize: 10,
        vegFriendly: tags['diet:vegetarian'] !== 'no',
        badge: 'Nearby Live',
        emoji,
        accent,
        isLiveOsm: true,
      });

      if (mapped.length >= 12) break;
    }

    return { placeInfo, restaurants: mapped };
  } finally {
    clearTimeout(timer);
  }
}
