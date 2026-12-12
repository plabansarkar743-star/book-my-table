import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Navigation, Search, Star, Clock, Users, ArrowRight, UtensilsCrossed, RefreshCw,
} from 'lucide-react';
import { useApp, ACTIONS } from '../context/appState';
import { WB_DISTRICTS } from '../data/initialData';
import { calculateDistanceKm, findNearestCity } from '../utils/helpers';
import { fetchNearbyOsmRestaurants } from '../utils/nearbyLookup';
import './RestaurantsPage.css';

const QUICK_DISTRICTS = [
  'All',
  'Kolkata',
  'North 24 Parganas',
  'South 24 Parganas',
  'Howrah',
  'Hooghly',
  'Darjeeling',
  'Paschim Bardhaman',
];

export default function RestaurantsPage() {
  const { state, dispatch, addToast } = useApp();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState(state.userCoords ? 'distance' : 'rating');
  const [locating, setLocating] = useState(false);
  const [loadingDistrict, setLoadingDistrict] = useState(false);
  const [fetchedDistricts, setFetchedDistricts] = useState(() => new Set());

  const districtNames = useMemo(() => {
    return Array.from(new Set([...WB_DISTRICTS.map((d) => d.name), ...state.restaurants.map((r) => r.city)]));
  }, [state.restaurants]);

  const availableAreas = useMemo(() => {
    if (state.selectedLocation === 'All' || state.selectedLocation === 'Near Me') return [];
    const districtDef = WB_DISTRICTS.find((d) => d.name === state.selectedLocation);
    const matching = state.restaurants.filter((r) => r.city === state.selectedLocation);
    const combined = [...(districtDef?.areas || []), ...matching.map((r) => r.area)];
    return ['All', ...Array.from(new Set(combined))];
  }, [state.restaurants, state.selectedLocation]);

  const cuisines = useMemo(() => {
    return ['All', ...Array.from(new Set(state.restaurants.map((r) => r.cuisine)))];
  }, [state.restaurants]);

  const loadLiveForDistrict = async (districtName, force = false) => {
    if (districtName === 'All' || districtName === 'Near Me') return;
    if (!force && fetchedDistricts.has(districtName)) return;
    const districtObj = WB_DISTRICTS.find((d) => d.name === districtName);
    if (!districtObj) return;

    setLoadingDistrict(true);
    try {
      const { restaurants: liveOnes } = await fetchNearbyOsmRestaurants(
        districtObj.lat,
        districtObj.lng,
        districtObj.areas[0] || districtObj.name,
        districtObj.name,
        { districtName: districtObj.name, radiusMeters: 8000, skipGeocode: true }
      );
      setFetchedDistricts((prev) => new Set(prev).add(districtName));
      if (liveOnes.length > 0) {
        dispatch({ type: ACTIONS.MERGE_LIVE_RESTAURANTS, payload: liveOnes });
        addToast(`Loaded ${liveOnes.length} live restaurants in ${districtName}.`, 'success');
      }
    } catch {
      // Curated district restaurants remain visible
    } finally {
      setLoadingDistrict(false);
    }
  };

  const handleDistrictSelect = (district) => {
    dispatch({ type: ACTIONS.SET_LOCATION, payload: district });
    setAreaFilter('All');
    if (district === 'Near Me') {
      setSortBy('distance');
      return;
    }
    loadLiveForDistrict(district);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation is not supported by your browser. Please pick a district manually.', 'warning');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        dispatch({ type: ACTIONS.SET_USER_COORDS, payload: coords });
        const nearest = findNearestCity(coords.lat, coords.lng, WB_DISTRICTS);

        try {
          const { placeInfo, restaurants: liveOnes } = await fetchNearbyOsmRestaurants(
            coords.lat,
            coords.lng,
            'Nearby',
            nearest.city.name
          );
          if (liveOnes.length > 0) {
            dispatch({ type: ACTIONS.MERGE_LIVE_RESTAURANTS, payload: liveOnes });
          }
          dispatch({ type: ACTIONS.SET_DETECTED_LOCALITY, payload: placeInfo.displayName });
          dispatch({ type: ACTIONS.SET_LOCATION, payload: 'Near Me' });
          setAreaFilter('All');
          setSortBy('distance');
          addToast(
            liveOnes.length > 0
              ? `Found ${liveOnes.length} real nearby restaurants in ${placeInfo.displayName}!`
              : `Location set to ${placeInfo.displayName}. Showing nearest West Bengal restaurants.`,
            'success'
          );
        } catch {
          dispatch({ type: ACTIONS.SET_LOCATION, payload: 'Near Me' });
          setAreaFilter('All');
          setSortBy('distance');
          addToast(`Location detected near ${nearest.city.name} (${nearest.distanceKm} km away).`, 'success');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        addToast('Location access denied. Select any West Bengal district below.', 'info');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const enrichedRestaurants = useMemo(() => {
    return state.restaurants.map((r) => {
      const rTables = state.tables.filter((t) => t.restaurantId === r.id);
      const freeTables = rTables.filter((t) => t.status === 'available').length;
      const totalSeats = rTables.reduce((sum, t) => sum + t.capacity, 0);
      const distanceKm = state.userCoords
        ? calculateDistanceKm(state.userCoords.lat, state.userCoords.lng, r.lat, r.lng)
        : null;
      return { ...r, freeTables, totalTables: rTables.length, totalSeats, distanceKm };
    });
  }, [state.restaurants, state.tables, state.userCoords]);

  const filtered = useMemo(() => {
    let list = enrichedRestaurants;

    if (state.selectedLocation !== 'All' && state.selectedLocation !== 'Near Me') {
      list = list.filter((r) => r.city === state.selectedLocation);
    }

    if (areaFilter !== 'All') {
      list = list.filter((r) => r.area.toLowerCase().includes(areaFilter.toLowerCase()));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.area.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q)
      );
    }

    if (cuisineFilter !== 'All') {
      list = list.filter((r) => r.cuisine === cuisineFilter);
    }

    if (vegOnly) {
      list = list.filter((r) => r.vegFriendly);
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'price-asc') return a.priceForTwo - b.priceForTwo;
      return b.rating - a.rating;
    });
  }, [enrichedRestaurants, state.selectedLocation, areaFilter, searchQuery, cuisineFilter, vegOnly, sortBy]);

  const openBooking = (restaurantId) => {
    dispatch({ type: ACTIONS.SELECT_RESTAURANT, payload: restaurantId });
    navigate('/reservations');
  };

  const openMenu = (restaurantId) => {
    dispatch({ type: ACTIONS.SELECT_RESTAURANT, payload: restaurantId });
    navigate('/menu');
  };

  return (
    <div className="page restaurants-page">
      <div className="container">
        {/* Header */}
        <div className="restaurants-header">
          <span className="section-eyebrow">West Bengal — All 23 Districts</span>
          <h1>Find Restaurants Near You</h1>
          <p className="text-muted">
            Use live GPS anywhere or choose any of the 23 districts of West Bengal to browse curated &amp; local restaurants.
          </p>
        </div>

        {/* Location + Search Bar */}
        <div className="glass-card restaurants-controls">
          <div className="location-bar-row">
            <button
              type="button"
              className={`btn ${state.selectedLocation === 'Near Me' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={handleUseMyLocation}
              disabled={locating}
            >
              <Navigation size={16} />
              {locating ? 'Searching Nearby...' : 'Use My Location'}
            </button>

            <select
              className="form-select district-select"
              value={state.selectedLocation}
              onChange={(e) => handleDistrictSelect(e.target.value)}
              aria-label="Select West Bengal district"
            >
              {state.userCoords && (
                <option value="Near Me">
                  Near Me {state.detectedLocality ? `(${state.detectedLocality})` : ''}
                </option>
              )}
              <option value="All">All 23 West Bengal Districts</option>
              {districtNames.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            {state.selectedLocation !== 'All' && state.selectedLocation !== 'Near Me' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => loadLiveForDistrict(state.selectedLocation, true)}
                disabled={loadingDistrict}
              >
                <RefreshCw size={14} className={loadingDistrict ? 'spin-icon' : ''} />
                {loadingDistrict ? 'Fetching Live...' : 'Refresh Live Places'}
              </button>
            )}
          </div>

          {/* Quick District Pills */}
          <div className="tab-bar location-tabs">
            {state.userCoords && (
              <button
                type="button"
                className={`tab-btn ${state.selectedLocation === 'Near Me' ? 'active' : ''}`}
                onClick={() => handleDistrictSelect('Near Me')}
              >
                Near Me
              </button>
            )}
            {QUICK_DISTRICTS.map((district) => (
              <button
                type="button"
                key={district}
                className={`tab-btn ${state.selectedLocation === district ? 'active' : ''}`}
                onClick={() => handleDistrictSelect(district)}
              >
                {district === 'All' ? 'All Districts' : district}
              </button>
            ))}
          </div>

          {/* Locality / Area Filter Chips */}
          {availableAreas.length > 1 && (
            <div className="area-filter-row">
              <span className="area-filter-label"><MapPin size={13} /> Locality:</span>
              <div className="area-pills">
                {availableAreas.map((area) => (
                  <button
                    type="button"
                    key={area}
                    className={`area-pill ${areaFilter === area ? 'active' : ''}`}
                    onClick={() => setAreaFilter(area)}
                  >
                    {area === 'All' ? `All ${state.selectedLocation}` : area}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="restaurants-filter-row">
            <div className="restaurants-search-wrap">
              <Search size={16} className="restaurants-search-icon" />
              <input
                type="text"
                className="form-input restaurants-search-input"
                placeholder="Search by restaurant, district, or town (e.g. Siliguri, Durgapur, Barasat, Salt Lake)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-select restaurants-select"
              value={cuisineFilter}
              onChange={(e) => setCuisineFilter(e.target.value)}
            >
              {cuisines.map((c) => (
                <option key={c} value={c}>{c === 'All' ? 'All Cuisines' : c}</option>
              ))}
            </select>

            <select
              className="form-select restaurants-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              {state.userCoords && <option value="distance">Nearest First</option>}
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
            </select>

            <label className="veg-toggle">
              <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
              <span className="veg-toggle-track" />
              <span className="veg-label">🌱 Veg Friendly</span>
            </label>
          </div>
        </div>

        {/* Count */}
        <div className="restaurants-results-meta">
          <span>
            Showing <strong>{filtered.length}</strong> restaurant{filtered.length !== 1 ? 's' : ''}
            {areaFilter !== 'All'
              ? ` in ${areaFilter}, ${state.selectedLocation}`
              : state.selectedLocation === 'Near Me' && state.detectedLocality
              ? ` near ${state.detectedLocality}`
              : state.selectedLocation !== 'All'
              ? ` in ${state.selectedLocation} district`
              : ' across all 23 districts of West Bengal'}
            {loadingDistrict ? ' · Loading live local places...' : ''}
          </span>
          {(searchQuery || cuisineFilter !== 'All' || vegOnly || areaFilter !== 'All' || state.selectedLocation !== 'All') && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearchQuery('');
                setAreaFilter('All');
                setCuisineFilter('All');
                setVegOnly(false);
                dispatch({ type: ACTIONS.SET_LOCATION, payload: 'All' });
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="empty-state glass-card">
            <div className="empty-state-icon">🍽️</div>
            <h3>No Restaurants Match Your Filters</h3>
            <p>Try clearing your locality/search filter or clicking Refresh Live Places.</p>
          </div>
        ) : (
          <div className="restaurants-grid">
            {filtered.map((r) => (
              <article key={r.id} className="restaurant-card">
                <div
                  className="restaurant-card-cover"
                  style={{ '--card-accent': r.accent || '#ef4b3f' }}
                >
                  <span className="restaurant-badge">{r.badge}</span>
                  <span className="restaurant-emoji">{r.emoji}</span>
                  <span className="restaurant-rating">
                    <Star size={13} fill="currentColor" /> {r.rating} ({r.reviewCount})
                  </span>
                </div>

                <div className="restaurant-card-body">
                  <div className="restaurant-card-top">
                    <h3>{r.name}</h3>
                    {r.distanceKm !== null && (
                      <span className="restaurant-distance">{r.distanceKm} km away</span>
                    )}
                  </div>
                  <p className="restaurant-tagline">{r.tagline}</p>

                  <div className="restaurant-meta-list">
                    <span><MapPin size={13} /> {r.area}, {r.city}</span>
                    <span><UtensilsCrossed size={13} /> {r.cuisine} · ₹{r.priceForTwo.toLocaleString('en-IN')} for two</span>
                    <span><Clock size={13} /> {r.openingTime} – {r.closingTime}</span>
                    <span className="restaurant-availability">
                      <Users size={13} /> {r.freeTables} of {r.totalTables} tables available now ({r.totalSeats} seats)
                    </span>
                  </div>

                  <div className="restaurant-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => openBooking(r.id)}
                    >
                      Book Table <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openMenu(r.id)}
                    >
                      Menu
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
