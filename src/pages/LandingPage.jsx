import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed, Star, Clock, MapPin, ArrowRight, Award, ChefHat,
  Sparkles, Play, Plus, Minus, ChevronLeft,
} from 'lucide-react';
import { useApp } from '../context/appState';
import { restaurantInfo, menuItems } from '../data/initialData';
import { calculateOrderTotals } from '../utils/helpers';
import './LandingPage.css';

const features = [
  { icon: <Clock size={24} />, title: 'Instant Booking', desc: 'Reserve your table in seconds, any time of day.' },
  { icon: <Star size={24} />, title: 'Interactive Floor Plan', desc: 'Pick your exact spot—window, center hall, or private dining.' },
  { icon: <ChefHat size={24} />, title: 'Table Pre-Ordering', desc: 'Add dishes to your cart ahead of arrival for faster service.' },
  { icon: <Award size={24} />, title: 'Live Admin Console', desc: 'Manage tables, live occupancy, and guest lifecycle effortlessly.' },
];

const DEMO_SIDE_TABLES = [1, 2, 3, 4];
const DEMO_CENTER_TABLES = [5, 6, 7];

export default function LandingPage() {
  const { state } = useApp();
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

  return (
    <div className="landing-page">
      {/* Floating DEMO Pill (matching reference layout) */}
      <Link to="/reservations" className="floating-demo-pill" title="Try Live Reservation Demo">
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
          <div className="hero-eyebrow">
            <Sparkles size={14} />
            <span>Smart Restaurant Table Reservation System</span>
          </div>
          <h1 className="hero-title">
            Where Every Meal Becomes
            <br />
            <span className="gradient-text">a Cherished Memory</span>
          </h1>
          <p className="hero-subtitle">
            Let guests pick their favorite table on a live 2D floor plan, pre-order dishes from your menu, and confirm reservations in seconds.
          </p>
          <div className="hero-actions">
            <Link to="/reservations" className="btn btn-primary btn-lg">
              Reserve a Table <ArrowRight size={18} />
            </Link>
            <Link to="/menu" className="btn btn-secondary btn-lg">
              Explore Menu &amp; Cart
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-value">{state.tables.length}</div>
              <div className="hero-stat-label">Tables</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">{totalCapacity}</div>
              <div className="hero-stat-label">Seats</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">{availableTables}</div>
              <div className="hero-stat-label">Available Now</div>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <div className="hero-stat-value">4.9★</div>
              <div className="hero-stat-label">Guest Rating</div>
            </div>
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
                Our table reservation software makes booking a table quick and effortless for your guests. With an interactive 2D dining floor plan, diners can inspect available seats, select their exact table, and book at any time of the day.
              </p>
              <p>
                Guests can also browse the menu, build a cart linked directly to their selected table, and pre-order dishes with automatic GST calculation—reducing wait times, preventing double-bookings, and streamlining service for your restaurant team.
              </p>
              <div className="showcase-actions">
                <Link to="/reservations" className="btn btn-primary">
                  Try Interactive Floor Plan <ArrowRight size={16} />
                </Link>
                <Link to="/menu" className="btn btn-secondary">
                  Open Menu &amp; Cart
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
            <h2 className="section-title">Built for Diners &amp; Restaurant Teams</h2>
            <p className="section-subtitle">
              From visual table selection and menu pre-ordering to live admin floor control.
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
              <h2 className="cta-title">Reserve Your Table Tonight</h2>
              <p className="cta-subtitle">
                Pick your table on our live floor map, customize your order, and enjoy seamless hospitality.
              </p>
              <Link to="/reservations" className="btn btn-primary btn-lg">
                Book Now <ArrowRight size={18} />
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
            <Link to="/reservations">Reserve</Link>
            <Link to="/menu">Menu</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
