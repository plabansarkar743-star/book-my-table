import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Calendar, Users, Clock, ChevronRight, CheckCircle,
  LayoutGrid, Map, Plus, Minus, ShoppingBag, MapPin, Star,
} from 'lucide-react';
import { useApp, ACTIONS } from '../context/appState';
import {
  getAvailableTables, isTableAvailable, generateTimeSlots,
  todayStr, formatDate, formatTime, calculateOrderTotals,
} from '../utils/helpers';
import { menuItems } from '../data/initialData';
import TableCard from '../components/TableCard';
import FloorPlan from '../components/FloorPlan';
import ReservationCard from '../components/ReservationCard';
import './ReservationsPage.css';
import '../components/ReservationCard.css';

const STEPS = ['Search', 'Select Table', 'Pre-Order', 'Your Details'];
const MENU_CATEGORIES = ['All', 'Starters', 'Mains', 'Desserts', 'Drinks'];

export default function ReservationsPage() {
  const { state, dispatch, addToast, selectedRestaurant } = useApp();
  const [activeTab, setActiveTab] = useState('book'); // 'book' | 'mybookings'
  const [step, setStep] = useState(0);
  const [tableViewMode, setTableViewMode] = useState('floor'); // 'floor' | 'grid'
  const [menuCategory, setMenuCategory] = useState('All');
  const [includePreOrder, setIncludePreOrder] = useState(true);
  const [lastBookingSummary, setLastBookingSummary] = useState(null);
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupResult, setLookupResult] = useState(null);

  // Search criteria
  const [criteria, setCriteria] = useState({
    date: todayStr(),
    time: '19:00',
    partySize: 2,
    duration: 90,
  });

  // Selected table
  const [selectedTable, setSelectedTable] = useState(null);

  // Customer form
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    specialRequests: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const restaurantTables = state.tables.filter((t) => t.restaurantId === selectedRestaurant?.id);
  const restaurantReservations = state.reservations.filter(
    (r) => r.restaurantId === selectedRestaurant?.id
  );

  const allTimeSlots = generateTimeSlots(
    selectedRestaurant?.openingTime || '11:00',
    selectedRestaurant?.closingTime || '23:00'
  );
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const timeSlots = criteria.date === todayStr()
    ? allTimeSlots.filter((slot) => {
        const [h, m] = slot.split(':').map(Number);
        return h * 60 + m > nowMins;
      })
    : allTimeSlots;
  const effectiveTime = timeSlots.includes(criteria.time) ? criteria.time : (timeSlots[0] || '');

  const availableTables = effectiveTime
    ? getAvailableTables(
        restaurantTables, restaurantReservations,
        criteria.date, effectiveTime, criteria.partySize, criteria.duration
      )
    : [];

  const cartTotals = calculateOrderTotals(state.cart);
  const cartCount = state.cart.reduce((s, item) => s + item.quantity, 0);

  const filteredMenu = menuCategory === 'All'
    ? menuItems
    : menuItems.filter((item) => item.category === menuCategory);

  const handleRestaurantSwitch = (nextId) => {
    dispatch({ type: ACTIONS.SELECT_RESTAURANT, payload: nextId });
    setSelectedTable(null);
    setStep(0);
  };

  const handleSearch = () => {
    if (!criteria.date) {
      addToast('Please select a date.', 'warning');
      return;
    }
    if (!effectiveTime) {
      addToast('No time slots remain for today. Please select a future date.', 'warning');
      return;
    }
    if (effectiveTime !== criteria.time) {
      setCriteria((p) => ({ ...p, time: effectiveTime }));
    }
    setStep(1);
  };

  const handleTableSelect = (table) => {
    setSelectedTable(table);
  };

  const handleConfirmTable = () => {
    if (!selectedTable) {
      addToast('Please select a table from the floor plan.', 'warning');
      return;
    }
    setIncludePreOrder(true);
    setStep(2);
  };

  const validate = () => {
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'Name is required';
    if (!form.customerEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) errs.customerEmail = 'Valid email required';
    if (!form.customerPhone.trim()) errs.customerPhone = 'Phone is required';
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    if (!isTableAvailable(selectedTable.id, criteria.date, effectiveTime, criteria.duration, restaurantReservations)) {
      addToast('That table is no longer available for this slot. Please choose another.', 'warning');
      setStep(1);
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    setTimeout(() => {
      const attachedPreOrder = includePreOrder && state.cart.length > 0
        ? {
            items: state.cart,
            notes: state.cartNotes,
            ...cartTotals,
          }
        : null;

      const payload = {
        ...form,
        ...criteria,
        time: effectiveTime,
        restaurantId: selectedRestaurant.id,
        tableId: selectedTable.id,
        ...(attachedPreOrder ? { preOrder: attachedPreOrder } : {}),
      };

      dispatch({ type: ACTIONS.ADD_RESERVATION, payload });
      if (attachedPreOrder) {
        dispatch({ type: ACTIONS.CLEAR_CART });
      }
      setLastBookingSummary({
        restaurantName: selectedRestaurant.name,
        restaurantLocation: `${selectedRestaurant.area}, ${selectedRestaurant.city}`,
        date: criteria.date,
        time: effectiveTime,
        partySize: criteria.partySize,
        tableNumber: selectedTable.number,
        preOrder: attachedPreOrder,
      });
      setStep(4);
      setIsSubmitting(false);
      addToast(`Reservation submitted for ${selectedRestaurant.name}!`, 'success');
    }, 600);
  };

  const runLookup = (email) => {
    const normalized = email.trim().toLowerCase();
    const results = state.reservations.filter(
      (r) => r.customerEmail.toLowerCase() === normalized
    );
    setLookupResult(results);
  };

  const handleLookup = (e) => {
    e.preventDefault();
    runLookup(lookupEmail);
  };

  const handleCancel = (id) => {
    dispatch({ type: ACTIONS.CANCEL_RESERVATION, payload: id });
    addToast('Reservation cancelled.', 'info');
    setLookupResult((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)));
  };

  const resetFlow = () => {
    setStep(0);
    setSelectedTable(null);
    setErrors({});
    setLastBookingSummary(null);
    setIncludePreOrder(true);
    setForm({ customerName: '', customerEmail: '', customerPhone: '', specialRequests: '' });
    setCriteria({ date: todayStr(), time: '19:00', partySize: 2, duration: 90 });
  };

  return (
    <div className="page res-page">
      <div className="container">
        <div className="res-page-header">
          <span className="section-eyebrow">Book Your Experience</span>
          <h1 className="res-page-title">Restaurant Reservations</h1>
          <p className="text-muted">
            Select your preferred restaurant, pick your exact table on the 2D floor plan, and optionally pre-order dishes.
          </p>
        </div>

        {/* Active Restaurant Banner */}
        {selectedRestaurant && activeTab === 'book' && (
          <div className="glass-card active-restaurant-banner">
            <div className="active-restaurant-info">
              <span className="active-restaurant-emoji">{selectedRestaurant.emoji}</span>
              <div>
                <div className="active-restaurant-title">
                  <h3>{selectedRestaurant.name}</h3>
                  <span className="active-restaurant-rating">
                    <Star size={12} fill="currentColor" /> {selectedRestaurant.rating}
                  </span>
                </div>
                <p className="text-muted text-sm">
                  <MapPin size={12} /> {selectedRestaurant.area}, {selectedRestaurant.city} · {selectedRestaurant.cuisine} · {restaurantTables.length} tables
                </p>
              </div>
            </div>
            <div className="active-restaurant-controls">
              <select
                className="form-select active-restaurant-select"
                value={selectedRestaurant.id}
                onChange={(e) => handleRestaurantSwitch(e.target.value)}
                aria-label="Switch restaurant"
              >
                {state.restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.area}, {r.city})
                  </option>
                ))}
              </select>
              <Link to="/restaurants" className="btn btn-secondary btn-sm">
                Browse Nearby
              </Link>
            </div>
          </div>
        )}

        {/* Tab Bar */}
        <div className="tab-bar-wrap">
          <div className="tab-bar">
            <button
              className={`tab-btn ${activeTab === 'book' ? 'active' : ''}`}
              onClick={() => { setActiveTab('book'); resetFlow(); }}
            >
              Make a Reservation
            </button>
            <button
              className={`tab-btn ${activeTab === 'mybookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('mybookings')}
            >
              My Bookings
            </button>
          </div>
        </div>

        {activeTab === 'book' && (
          <div className="res-flow">
            {/* Step Indicator */}
            {step < 4 && (
              <div className="step-indicator">
                {STEPS.map((s, i) => (
                  <div key={s} className={`step-item ${i <= step ? 'step-active' : ''} ${i < step ? 'step-done' : ''}`}>
                    <div className="step-circle">
                      {i < step ? <CheckCircle size={16} /> : <span>{i + 1}</span>}
                    </div>
                    <span className="step-label">{s}</span>
                    {i < STEPS.length - 1 && <div className="step-line" />}
                  </div>
                ))}
              </div>
            )}

            {/* Step 0: Search */}
            {step === 0 && (
              <div className="glass-card res-search animate-fade-in">
                <h2 className="res-search-title">Find Your Table at {selectedRestaurant?.name}</h2>
                <div className="res-search-grid">
                  <div className="form-group">
                    <label className="form-label"><Calendar size={13} /> Date</label>
                    <input
                      type="date"
                      className="form-input"
                      min={todayStr()}
                      value={criteria.date}
                      onChange={(e) => setCriteria((p) => ({ ...p, date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label"><Clock size={13} /> Time</label>
                    <select
                      className="form-select"
                      value={effectiveTime}
                      onChange={(e) => setCriteria((p) => ({ ...p, time: e.target.value }))}
                      disabled={timeSlots.length === 0}
                    >
                      {timeSlots.length === 0 ? (
                        <option value="">No slots remaining today</option>
                      ) : (
                        timeSlots.map((t) => (
                          <option key={t} value={t}>{formatTime(t)}</option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label"><Users size={13} /> Party Size</label>
                    <select
                      className="form-select"
                      value={criteria.partySize}
                      onChange={(e) => setCriteria((p) => ({ ...p, partySize: Number(e.target.value) }))}
                    >
                      {Array.from({ length: selectedRestaurant?.maxPartySize || 12 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label"><Clock size={13} /> Duration</label>
                    <select
                      className="form-select"
                      value={criteria.duration}
                      onChange={(e) => setCriteria((p) => ({ ...p, duration: Number(e.target.value) }))}
                    >
                      {[60, 90, 120, 150, 180].map((d) => (
                        <option key={d} value={d}>{d} minutes</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button className="btn btn-primary btn-lg res-search-btn" onClick={handleSearch}>
                  <Search size={18} /> Check Availability
                </button>
              </div>
            )}

            {/* Step 1: Interactive 2D Floor Plan & Grid Selection */}
            {step === 1 && (
              <div className="animate-fade-in">
                <div className="res-step-header">
                  <div>
                    <h2>Select Your Table</h2>
                    <p className="text-muted">
                      {selectedRestaurant?.name} · {formatDate(criteria.date)} · {formatTime(effectiveTime)} · {criteria.partySize} guests · {availableTables.length} available
                    </p>
                  </div>
                  <div className="res-step-controls">
                    <div className="tab-bar">
                      <button
                        type="button"
                        className={`tab-btn ${tableViewMode === 'floor' ? 'active' : ''}`}
                        onClick={() => setTableViewMode('floor')}
                      >
                        <Map size={14} /> Floor Plan
                      </button>
                      <button
                        type="button"
                        className={`tab-btn ${tableViewMode === 'grid' ? 'active' : ''}`}
                        onClick={() => setTableViewMode('grid')}
                      >
                        <LayoutGrid size={14} /> Cards
                      </button>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setStep(0)}>← Change Search</button>
                  </div>
                </div>

                {availableTables.length === 0 ? (
                  <div className="empty-state glass-card">
                    <div className="empty-state-icon">🪑</div>
                    <h3>No Tables Available</h3>
                    <p>No tables match your criteria at {selectedRestaurant?.name}. Try another time or browse nearby restaurants.</p>
                    <div className="flex justify-center gap-3 mt-4">
                      <button className="btn btn-secondary" onClick={() => setStep(0)}>Adjust Search</button>
                      <Link to="/restaurants" className="btn btn-primary">Browse Other Restaurants</Link>
                    </div>
                  </div>
                ) : (
                  <>
                    {tableViewMode === 'floor' ? (
                      <div className="glass-card">
                        <FloorPlan
                          tables={restaurantTables}
                          reservations={restaurantReservations}
                          selectedDate={criteria.date}
                          selectedTime={effectiveTime}
                          duration={criteria.duration}
                          partySize={criteria.partySize}
                          selectedTableId={selectedTable?.id}
                          onTableClick={handleTableSelect}
                        />
                      </div>
                    ) : (
                      <div className="res-tables-grid">
                        {availableTables.map((t) => (
                          <TableCard
                            key={t.id}
                            table={t}
                            selected={selectedTable?.id === t.id}
                            isAvailable={true}
                            onSelect={handleTableSelect}
                          />
                        ))}
                      </div>
                    )}

                    {/* Bottom Book-a-Table Action Bar */}
                    <div className="res-select-bar glass-card mt-6">
                      <div>
                        {selectedTable ? (
                          <>
                            <div className="res-select-bar-title">
                              Table {selectedTable.number} Selected
                            </div>
                            <div className="text-muted text-sm">
                              {selectedTable.location} · {selectedTable.capacity} seats
                            </div>
                          </>
                        ) : (
                          <div className="text-muted text-sm">
                            Tap an available table above to highlight and reserve it.
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!selectedTable}
                        onClick={handleConfirmTable}
                      >
                        Book a Table <ChevronRight size={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 2: Optional Menu Pre-Order */}
            {step === 2 && selectedTable && (
              <div className="animate-fade-in">
                <div className="res-step-header">
                  <div>
                    <h2>Pre-Order Menu (Optional)</h2>
                    <p className="text-muted">
                      {selectedRestaurant?.name} · Table {selectedTable.number} ({selectedTable.location}) · Have dishes ready on arrival, or skip.
                    </p>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>← Change Table</button>
                </div>

                <div className="res-preorder-layout">
                  <div className="res-preorder-menu">
                    <div className="tab-bar mb-4">
                      {MENU_CATEGORIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`tab-btn ${menuCategory === c ? 'active' : ''}`}
                          onClick={() => setMenuCategory(c)}
                        >
                          {c}
                        </button>
                      ))}
                    </div>

                    <div className="res-preorder-grid">
                      {filteredMenu.map((item) => {
                        const inCart = state.cart.find((c) => c.id === item.id);
                        return (
                          <div key={item.id} className="preorder-item-card">
                            <div className="preorder-item-emoji">{item.image}</div>
                            <div className="preorder-item-info">
                              <div className="preorder-item-name">
                                {item.name} {item.veg && <span title="Vegetarian">🟢</span>}
                              </div>
                              <div className="preorder-item-price">₹{item.price.toLocaleString('en-IN')}</div>
                            </div>
                            {inCart ? (
                              <div className="qty-stepper">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${item.name}`}
                                  onClick={() => dispatch({ type: ACTIONS.UPDATE_CART_QTY, payload: { id: item.id, delta: -1 } })}
                                >
                                  <Minus size={13} />
                                </button>
                                <span>{inCart.quantity}</span>
                                <button
                                  type="button"
                                  aria-label={`Increase ${item.name}`}
                                  onClick={() => dispatch({ type: ACTIONS.UPDATE_CART_QTY, payload: { id: item.id, delta: 1 } })}
                                >
                                  <Plus size={13} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => dispatch({ type: ACTIONS.ADD_TO_CART, payload: item })}
                              >
                                <Plus size={13} /> Add
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pre-Order Cart Summary */}
                  <div className="glass-card res-booking-summary">
                    <div className="flex items-center justify-between">
                      <h3><ShoppingBag size={16} /> Pre-Order Cart</h3>
                      {cartCount > 0 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => dispatch({ type: ACTIONS.CLEAR_CART })}
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {state.cart.length === 0 ? (
                      <p className="text-muted text-sm">
                        No dishes selected yet. You can add items or skip straight to your details.
                      </p>
                    ) : (
                      <div className="summary-items">
                        {state.cart.map((item) => (
                          <div key={item.id} className="summary-item">
                            <span>{item.quantity}× {item.name}</span>
                            <strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</strong>
                          </div>
                        ))}
                        <div className="summary-item">
                          <span>Subtotal</span>
                          <strong>₹{cartTotals.subtotal.toLocaleString('en-IN')}</strong>
                        </div>
                        <div className="summary-item">
                          <span>GST (18%)</span>
                          <strong>₹{cartTotals.gst.toLocaleString('en-IN')}</strong>
                        </div>
                        <div className="summary-item summary-total">
                          <span>Total</span>
                          <strong>₹{cartTotals.total.toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      {cartCount > 0 && (
                        <button
                          type="button"
                          className="btn btn-primary w-full"
                          onClick={() => { setIncludePreOrder(true); setStep(3); }}
                        >
                          Continue with {cartCount} Item{cartCount !== 1 ? 's' : ''} <ChevronRight size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        className={`btn w-full ${cartCount > 0 ? 'btn-ghost' : 'btn-primary'}`}
                        onClick={() => { setIncludePreOrder(false); setStep(3); }}
                      >
                        {cartCount > 0 ? 'Skip Pre-Order for Now' : 'Skip & Enter Details'} <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Customer Details */}
            {step === 3 && selectedTable && (
              <div className="animate-fade-in res-form-layout">
                <div>
                  <div className="res-step-header">
                    <div>
                      <h2>Your Details</h2>
                      <p className="text-muted">Almost there! Fill in your contact info.</p>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setStep(2)}>← Back to Pre-Order</button>
                  </div>

                  <form className="res-customer-form glass-card" onSubmit={handleSubmit}>
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input
                        className={`form-input ${errors.customerName ? 'input-error' : ''}`}
                        placeholder="Priya Sharma"
                        value={form.customerName}
                        onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                      />
                      {errors.customerName && <span className="form-error">{errors.customerName}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email Address *</label>
                      <input
                        type="email"
                        className={`form-input ${errors.customerEmail ? 'input-error' : ''}`}
                        placeholder="priya@email.com"
                        value={form.customerEmail}
                        onChange={(e) => setForm((p) => ({ ...p, customerEmail: e.target.value }))}
                      />
                      {errors.customerEmail && <span className="form-error">{errors.customerEmail}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number *</label>
                      <input
                        type="tel"
                        className={`form-input ${errors.customerPhone ? 'input-error' : ''}`}
                        placeholder="+91 98765 43210"
                        value={form.customerPhone}
                        onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                      />
                      {errors.customerPhone && <span className="form-error">{errors.customerPhone}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Special Requests (Optional)</label>
                      <textarea
                        className="form-textarea"
                        placeholder="Dietary restrictions, seating preferences, celebrations..."
                        value={form.specialRequests}
                        onChange={(e) => setForm((p) => ({ ...p, specialRequests: e.target.value }))}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      {isSubmitting ? <><div className="spinner" /> Submitting...</> : <>Confirm Reservation <ChevronRight size={16} /></>}
                    </button>
                  </form>
                </div>

                {/* Summary */}
                <div className="res-booking-summary glass-card">
                  <h3>Booking Summary</h3>
                  <div className="summary-items">
                    <div className="summary-item"><span>Restaurant</span><strong>{selectedRestaurant?.name}</strong></div>
                    <div className="summary-item"><span>Location</span><strong>{selectedRestaurant?.area}, {selectedRestaurant?.city}</strong></div>
                    <div className="summary-item"><span>Date</span><strong>{formatDate(criteria.date)}</strong></div>
                    <div className="summary-item"><span>Time</span><strong>{formatTime(effectiveTime)}</strong></div>
                    <div className="summary-item"><span>Duration</span><strong>{criteria.duration} min</strong></div>
                    <div className="summary-item"><span>Guests</span><strong>{criteria.partySize}</strong></div>
                    <div className="summary-item"><span>Table</span><strong>Table {selectedTable.number} ({selectedTable.location})</strong></div>
                    {includePreOrder && state.cart.length > 0 && (
                      <div className="summary-item">
                        <span>Pre-Order ({cartCount} items)</span>
                        <strong>₹{cartTotals.total.toLocaleString('en-IN')}</strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Confirmation */}
            {step === 4 && lastBookingSummary && (
              <div className="res-confirmed glass-card animate-scale-in">
                <div className="confirmed-icon">🎉</div>
                <h2>Reservation Submitted!</h2>
                <p>Thank you! Your reservation request has been received. We&apos;ll confirm via email shortly.</p>
                <div className="confirmed-details">
                  <div className="summary-item"><span>Restaurant</span><strong>{lastBookingSummary.restaurantName}</strong></div>
                  <div className="summary-item"><span>Location</span><strong>{lastBookingSummary.restaurantLocation}</strong></div>
                  <div className="summary-item"><span>Date</span><strong>{formatDate(lastBookingSummary.date)}</strong></div>
                  <div className="summary-item"><span>Time</span><strong>{formatTime(lastBookingSummary.time)}</strong></div>
                  <div className="summary-item"><span>Table</span><strong>Table {lastBookingSummary.tableNumber}</strong></div>
                  <div className="summary-item"><span>Guests</span><strong>{lastBookingSummary.partySize}</strong></div>
                  {lastBookingSummary.preOrder && (
                    <div className="summary-item">
                      <span>Pre-Order Total</span>
                      <strong>₹{lastBookingSummary.preOrder.total.toLocaleString('en-IN')}</strong>
                    </div>
                  )}
                </div>
                <div className="confirmed-actions">
                  <button className="btn btn-primary" onClick={resetFlow}>Make Another Reservation</button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setActiveTab('mybookings');
                      setLookupEmail(form.customerEmail);
                      runLookup(form.customerEmail);
                    }}
                  >
                    View My Bookings
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* My Bookings Tab */}
        {activeTab === 'mybookings' && (
          <div className="res-flow animate-fade-in">
            <div className="glass-card res-lookup">
              <h2>Find Your Bookings</h2>
              <p className="text-muted">Enter your email address to view your reservations across all restaurants.</p>
              <form className="res-lookup-form" onSubmit={handleLookup}>
                <input
                  type="email"
                  className="form-input"
                  placeholder="your@email.com"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary"><Search size={16} /> Look Up</button>
              </form>
            </div>

            {lookupResult !== null && (
              <div className="res-lookup-results animate-fade-in">
                {lookupResult.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">🔍</div>
                    <h3>No Reservations Found</h3>
                    <p>No reservations found for this email address.</p>
                  </div>
                ) : (
                  <>
                    <h3>{lookupResult.length} Reservation{lookupResult.length !== 1 ? 's' : ''} Found</h3>
                    <div className="res-results-grid">
                      {lookupResult.map((r) => {
                        const table = state.tables.find((t) => t.id === r.tableId);
                        const restaurant = state.restaurants.find((rest) => rest.id === r.restaurantId);
                        return (
                          <ReservationCard
                            key={r.id}
                            reservation={r}
                            table={table}
                            restaurant={restaurant}
                            onCancel={handleCancel}
                            isCustomerView={true}
                          />
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
