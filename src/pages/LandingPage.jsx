import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed, Star, Clock, MapPin, ArrowRight, Award, ChefHat,
  Play, Plus, Minus, ChevronLeft, Navigation, Search,
} from 'lucide-react';
import { useApp, ACTIONS } from '../context/appState';
import { restaurantInfo, menuItems, CITIES } from '../data/initialData';
import { calculateOrderTotals, findNearestCity } from '../utils/helpers';
import { fetchNearbyOsmRestaurants } from '../utils/nearbyLookup';
import './LandingPage.css';

const features = [
  { icon: <MapPin size={24} />, title: 'Location Discovery', desc: 'Find restaurants by GPS proximity, city, neighborhood, or cuisine.' },
  { icon: <Star size={24} />, title: 'Interactive Floor Plan', desc: 'Pick your exact spot—window, center hall, or private dining.' },
  { icon: <ChefHat size={24} />, title: 'Table Pre-Ordering', desc: 'Add dishes to your cart ahead of arrival for faster service.' },
  { icon: <Award size={24} />, title: 'Multi-Restaurant Admin', desc: 'Manage tables, live occupancy, and bookings across every venue.' },
];

const DEMO_SIDE_TABLES = [1, 2, 3, 4];
const DEMO_CENTER_TABLES = [5, 6, 7];

export default function LandingPage() {
  const { state, dispatch, addToast } = useApp();
  const navigate = useNavigate();
  const [heroCity, setHeroCity] = useState(state.selectedLocation === 'Near Me' ? 'All' : state.selectedLocation);
  const [locating, setLocating] = useState(false);

  const totalCapacity = state.tables.reduce((s, t) => s + t.capacity, 0);
  const availableTables = state.tables.filter((t) => t.status === 'available').length;

  // Interactive states for the two phone mockups
  const [demoZone, setDemoZone] = useState('All Tables');
  const [demoSelectedTable, setDemoSelectedTable] = useState(6);
  const [demoCart, setDemoCart] = useState([
    { ...menuItems[0], quantity: 1 },
    { ...menuItems[6], quantity: 1 },
    { ...menuItems[10], quantity: 1 },
  ]);

  const updateDemoQty = (id, delta) => {
    setDemoCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const demoTotals = calculateOrderTotals(demoCart);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    dispatch({ type: ACTIONS.SET_LOCATION, payload: heroCity });
    navigate('/restaurants');
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation not supported. Choose a city from the dropdown.', 'warning');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        dispatch({ type: ACTIONS.SET_USER_COORDS, payload: coords });
        const nearest = findNearestCity(coords.lat, coords.lng, CITIES);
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
          addToast(
            liveOnes.length > 0
              ? `Found ${liveOnes.length} nearby restaurants in ${placeInfo.displayName}!`
              : `Showing restaurants near ${placeInfo.displayName}.`,
            'success'
          );
        } catch {
          dispatch({ type: ACTIONS.SET_LOCATION, payload: 'Near Me' });
          addToast(`Showing restaurants near you (closest city: ${nearest.city.name}).`, 'success');
        } finally {
          setLocating(false);
          navigate('/restaurants');
        }
      },
      () => {
        setLocating(false);
        addToast('Location access denied. Choose a city to explore restaurants.', 'info');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const previewRestaurants = (
    heroCity === 'All'
      ? state.restaurants
      : state.restaurants.filter((r) => r.city === heroCity)
  ).slice(0, 3);

  return (
    <div className="landing-page">
      {/* Floating DEMO Pill */}
      <Link to="/restaurants" className="floating-demo-pill" title="Explore Restaurants Near You">
        <Play size={11} fill="currentColor" />
        <span>DEMO</span>
      </Link>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
        </div>
        <div className="container hero-content">
          <h1 className="hero-title">
            Discover Top Restaurants Near You &amp;
            <br />
            <span className="gradient-text">Book Your Exact Table</span>
          </h1>
          <p className="hero-subtitle">
            Browse restaurants across your city, inspect live 2D floor plans, pre-order dishes from the menu, and confirm your reservation in seconds.
          </p>

          {/* Hero Location Picker */}
          <form className="hero-location-bar" onSubmit={handleHeroSearch}>
            <div className="hero-location-select-wrap">
              <MapPin size={17} />
              <select
                className="hero-location-select"
                value={heroCity}
                onChange={(e) => setHeroCity(e.target.value)}
                aria-label="Select city"
              >
                <option value="All">All 23 West Bengal Districts ({state.restaurants.length} Venues)</option>
                {CITIES.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleUseMyLocation}
              disabled={locating}
            >
              <Navigation size={15} />
              {locating ? 'Locating...' : 'Use My Location'}
            </button>
            <button type="submit" className="btn btn-primary">
              <Search size={16} /> Find Restaurants
            </button>
          </form>

          {/* Quick Stats */}
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-value">{state.restaurants.length}</div>
              <div className="hero-stat-label">Restaurants</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">{CITIES.length}</div>
              <div className="hero-stat-label">WB Districts</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">{availableTables}</div>
              <div className="hero-stat-label">Tables Free</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">{totalCapacity}</div>
              <div className="hero-stat-label">Total Seats</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Restaurants by Location ───────────────────── */}
      <section className="featured-locations-section">
        <div className="container">
          <div className="featured-locations-header">
            <div>
              <span className="section-eyebrow">Popular Near You</span>
              <h2>Restaurants by Location</h2>
            </div>
            <Link to="/restaurants" className="btn btn-secondary btn-sm">
              View All {state.restaurants.length} Restaurants <ArrowRight size={15} />
            </Link>
          </div>

          <div className="featured-locations-grid">
            {previewRestaurants.map((r) => (
              <div key={r.id} className="featured-rest-card">
                <div className="featured-rest-top">
                  <span className="featured-rest-emoji">{r.emoji}</span>
                  <div>
                    <h3>{r.name}</h3>
                    <p className="text-muted text-sm">{r.area}, {r.city} · {r.cuisine}</p>
                  </div>
                  <span className="featured-rest-rating">★ {r.rating}</span>
                </div>
                <div className="featured-rest-footer">
                  <span className="text-muted text-sm">₹{r.priceForTwo.toLocaleString('en-IN')} for two</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      dispatch({ type: ACTIONS.SELECT_RESTAURANT, payload: r.id });
                      navigate('/reservations');
                    }}
                  >
                    Book Table <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Foodiv-Style Two-Phone Product Showcase ────────────── */}
      <section className="showcase-section">
        <div className="container">
          <div className="showcase-header">
            <h2 className="showcase-title">Why Choose Our Restaurant Table Reservation Software</h2>
            <div className="showcase-underline" />
          </div>

          <div className="showcase-grid">
            {/* Left: Interactive Dual Phone Mockups */}
            <div className="phones-stage">
              {/* Phone 1: Interactive Floor Plan */}
              <div className="phone-frame">
                <div className="phone-notch" />
                <div className="phone-screen">
                  <div className="phone-topbar">
                    <ChevronLeft size={14} />
                    <span>Tables</span>
                    <span className="phone-dots">•••</span>
                  </div>

                  <div className="phone-pills">
                    {['All Tables', 'Indoor', 'Patio'].map((z) => (
                      <button
                        type="button"
                        key={z}
                        className={`phone-pill ${demoZone === z ? 'active' : ''}`}
                        onClick={() => setDemoZone(z)}
                      >
                        {z}
                      </button>
                    ))}
                  </div>

                  <div className="phone-floor-map">
                    <div className="phone-wing">
                      {DEMO_SIDE_TABLES.map((num) => (
                        <button
                          type="button"
                          key={num}
                          className={`phone-table-btn ${demoSelectedTable === num ? 'selected' : ''}`}
                          onClick={() => setDemoSelectedTable(num)}
                        >
                          T{num}
                        </button>
                      ))}
                    </div>

                    <div className="phone-center-wing">
                      {DEMO_CENTER_TABLES.map((num) => (
                        <button
                          type="button"
                          key={num}
                          className={`phone-table-btn phone-table-lg ${demoSelectedTable === num ? 'selected' : ''}`}
                          onClick={() => setDemoSelectedTable(num)}
                        >
                          T{num}
                        </button>
                      ))}
                    </div>

                    <div className="phone-wing">
                      {[8, 9, 10, 11].map((num) => (
                        <button
                          type="button"
                          key={num}
                          className={`phone-table-btn ${demoSelectedTable === num ? 'selected' : ''}`}
                          onClick={() => setDemoSelectedTable(num)}
                        >
                          T{num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Link to="/reservations" className="phone-cta-btn">
                    Book Table {demoSelectedTable}
                  </Link>
                </div>
              </div>

              {/* Phone 2: Interactive Pre-Order Cart */}
              <div className="phone-frame">
                <div className="phone-notch" />
                <div className="phone-screen">
                  <div className="phone-topbar">
                    <ChevronLeft size={14} />
                    <span>Cart</span>
                    <span className="phone-dots">•••</span>
                  </div>

                  <div className="phone-table-badge">
                    Table {demoSelectedTable} · {demoZone === 'All Tables' ? 'Main Hall' : demoZone}
                  </div>

                  <div className="phone-cart-list">
                    {demoCart.map((item) => (
                      <div key={item.id} className="phone-cart-item">
                        <span className="phone-cart-emoji">{item.image}</span>
                        <div className="phone-cart-meta">
                          <div className="phone-cart-name">{item.name}</div>
                          <div className="phone-cart-price">₹{item.price}</div>
                        </div>
                        <div className="phone-stepper">
                          <button type="button" aria-label="Decrease demo item" onClick={() => updateDemoQty(item.id, -1)}>
                            <Minus size={10} />
                          </button>
                          <span>{item.quantity}</span>
                          <button type="button" aria-label="Increase demo item" onClick={() => updateDemoQty(item.id, 1)}>
                            <Plus size={10} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="phone-cart-summary">
                    <div><span>Sub Total</span><span>₹{demoTotals.subtotal.toLocaleString('en-IN')}</span></div>
                    <div><span>Tax (18%)</span><span>₹{demoTotals.gst.toLocaleString('en-IN')}</span></div>
                    <div className="phone-cart-total"><span>Total</span><strong>₹{demoTotals.total.toLocaleString('en-IN')}</strong></div>
                  </div>

                  <Link to="/menu" className="phone-cta-btn">
                    Order Now
                  </Link>
                </div>
              </div>
            </div>

            {/* Right: Feature Copy */}
            <div className="showcase-copy">
              <p>
                Our location-based table reservation platform helps diners discover nearby restaurants across cities, view live table availability, and reserve their exact spot on a 2D floor plan.
              </p>
              <p>
                Once a restaurant is selected, guests can browse the menu, build a cart linked directly to their chosen table, and pre-order dishes with automatic GST calculation—streamlining service for every partner restaurant.
              </p>
              <div className="showcase-actions">
                <Link to="/restaurants" className="btn btn-primary">
                  Browse Restaurants <ArrowRight size={16} />
                </Link>
                <Link to="/reservations" className="btn btn-secondary">
                  Open Floor Plan
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Info Banner ─────────────────────────────────────────── */}
      <section className="info-banner">
        <div className="container info-banner-inner">
          <div className="info-item">
            <Clock size={16} />
            <span>Open {restaurantInfo.openingTime} – {restaurantInfo.closingTime}</span>
          </div>
          <div className="info-divider" />
          <div className="info-item">
            <MapPin size={16} />
            <span>{restaurantInfo.address}</span>
          </div>
          <div className="info-divider" />
          <div className="info-item">
            <UtensilsCrossed size={16} />
            <span>{restaurantInfo.phone}</span>
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">Why Choose Us</span>
            <h2 className="section-title">Built for Diners &amp; Partner Restaurants</h2>
            <p className="section-subtitle">
              Location discovery, visual table selection, menu pre-ordering, and multi-restaurant admin control.
            </p>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className="feature-card" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="feature-icon">{f.icon}</div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ─────────────────────────────────────────── */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-content">
              <span className="section-eyebrow">Ready to Dine?</span>
              <h2 className="cta-title">Find a Restaurant Near You Tonight</h2>
              <p className="cta-subtitle">
                Pick your location, choose your favorite restaurant and table on the floor map, and enjoy seamless hospitality.
              </p>
              <Link to="/restaurants" className="btn btn-primary btn-lg">
                Explore Restaurants <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <div className="navbar-logo-icon" style={{ width: 32, height: 32 }}>
              <UtensilsCrossed size={16} />
            </div>
            <span className="footer-brand-name">Book My Table</span>
          </div>
          <p className="footer-text">© 2026 Book My Table. All rights reserved.</p>
          <div className="footer-links">
            <Link to="/restaurants">Restaurants</Link>
            <Link to="/reservations">Reserve</Link>
            <Link to="/menu">Menu</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
