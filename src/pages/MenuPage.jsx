import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Minus, ShoppingBag, Trash2, ArrowRight, Utensils, MapPin } from 'lucide-react';
import { menuItems } from '../data/initialData';
import { useApp, ACTIONS } from '../context/appState';
import { calculateOrderTotals } from '../utils/helpers';
import './MenuPage.css';

const categories = ['All', 'Starters', 'Mains', 'Desserts', 'Drinks'];

export default function MenuPage() {
  const { state, dispatch, addToast, selectedRestaurant } = useApp();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);

  const filtered = menuItems.filter((item) => {
    const catMatch = activeCategory === 'All' || item.category === activeCategory;
    const vegMatch = !vegOnly || item.veg;
    return catMatch && vegMatch;
  });

  const grouped = filtered.reduce((acc, item) => {
    acc[item.category] = acc[item.category] || [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const restaurantTables = state.tables.filter(
    (t) => t.restaurantId === selectedRestaurant?.id && t.status !== 'maintenance'
  );
  const restaurantOrders = state.orders.filter(
    (o) => o.restaurantId === selectedRestaurant?.id
  );

  const cartCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const totals = calculateOrderTotals(state.cart);
  const selectedTableObj = restaurantTables.find((t) => t.id === state.cartTableId);

  const handleOrderNow = () => {
    if (state.cart.length === 0) {
      addToast('Add items to your cart first.', 'warning');
      return;
    }
    if (!state.cartTableId || !selectedTableObj) {
      addToast('Please select a table at this restaurant, or book a table with this order.', 'warning');
      return;
    }
    dispatch({
      type: ACTIONS.PLACE_TABLE_ORDER,
      payload: {
        restaurantId: selectedRestaurant?.id,
        tableId: state.cartTableId,
        notes: state.cartNotes,
      },
    });
    addToast(
      `Order sent to ${selectedRestaurant?.name} kitchen for Table ${selectedTableObj.number}!`,
      'success'
    );
  };

  return (
    <div className="page menu-page">
      <div className="container">
        {/* Header */}
        <div className="section-header">
          <span className="section-eyebrow">Our Offerings</span>
          <h1 className="menu-title">
            Culinary <span className="gradient-text">Artistry</span>
          </h1>
          <p className="section-subtitle">
            Browse dishes for your selected restaurant, order directly to a table, or carry your pre-order into a booking.
          </p>
        </div>

        {/* Active Restaurant Bar */}
        {selectedRestaurant && (
          <div className="glass-card menu-restaurant-bar">
            <div className="menu-restaurant-info">
              <span className="menu-restaurant-emoji">{selectedRestaurant.emoji}</span>
              <div>
                <strong>{selectedRestaurant.name}</strong>
                <span className="text-muted text-sm">
                  <MapPin size={12} /> {selectedRestaurant.area}, {selectedRestaurant.city} · {selectedRestaurant.cuisine}
                </span>
              </div>
            </div>
            <div className="menu-restaurant-actions">
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 230 }}
                value={selectedRestaurant.id}
                onChange={(e) => dispatch({ type: ACTIONS.SELECT_RESTAURANT, payload: e.target.value })}
                aria-label="Select restaurant"
              >
                {state.restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.area}, {r.city})
                  </option>
                ))}
              </select>
              <Link to="/restaurants" className="btn btn-secondary btn-sm">
                Change Location
              </Link>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="menu-filters">
          <div className="tab-bar">
            {categories.map((c) => (
              <button
                key={c}
                className={`tab-btn ${activeCategory === c ? 'active' : ''}`}
                onClick={() => setActiveCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="veg-toggle">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
            <span className="veg-toggle-track" />
            <span className="veg-label">🌱 Veg Only</span>
          </label>
        </div>

        <div className="menu-layout">
          {/* Menu Sections */}
          <div className="menu-main">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category} className="menu-section">
                <h2 className="menu-section-title">{category}</h2>
                <div className="menu-grid">
                  {items.map((item, i) => {
                    const inCart = state.cart.find((c) => c.id === item.id);
                    return (
                      <div key={item.id} className="menu-card" style={{ animationDelay: `${i * 0.04}s` }}>
                        <div className="menu-card-emoji">{item.image}</div>
                        <div className="menu-card-body">
                          <div className="menu-card-header">
                            <h3 className="menu-card-name">{item.name}</h3>
                            {item.veg && <span className="veg-dot" title="Vegetarian">🟢</span>}
                          </div>
                          <p className="menu-card-desc">{item.description}</p>
                          <div className="menu-card-footer">
                            <span className="menu-card-price">₹{item.price.toLocaleString('en-IN')}</span>
                            {inCart ? (
                              <div className="menu-qty-stepper">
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
                                className="btn btn-primary btn-sm"
                                onClick={() => dispatch({ type: ACTIONS.ADD_TO_CART, payload: item })}
                              >
                                <Plus size={14} /> Add
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">🍽️</div>
                <h3>No items found</h3>
                <p>Try adjusting your filters.</p>
              </div>
            )}

            <p className="menu-note">All prices are exclusive of taxes (18% GST applicable). Menu is subject to seasonal availability.</p>
          </div>

          {/* Sticky Table Cart Sidebar */}
          <aside className="menu-cart-panel glass-card">
            <div className="menu-cart-header">
              <div className="menu-cart-title">
                <ShoppingBag size={18} />
                <h3>Cart</h3>
                {cartCount > 0 && <span className="menu-cart-badge">{cartCount}</span>}
              </div>
              {cartCount > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => dispatch({ type: ACTIONS.CLEAR_CART })}
                >
                  <Trash2 size={14} /> Clear
                </button>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Select Table at {selectedRestaurant?.name}</label>
              <select
                className="form-select"
                value={state.cartTableId}
                onChange={(e) => dispatch({ type: ACTIONS.SET_CART_TABLE, payload: e.target.value })}
              >
                <option value="">Choose a table...</option>
                {restaurantTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Table {t.number} · {t.location} ({t.capacity} seats)
                  </option>
                ))}
              </select>
            </div>

            {state.cart.length === 0 ? (
              <div className="menu-cart-empty">
                <Utensils size={28} />
                <p>Your cart is empty. Add dishes from the menu to order for a table or attach to a reservation.</p>
              </div>
            ) : (
              <>
                <div className="menu-cart-items">
                  {state.cart.map((item) => (
                    <div key={item.id} className="menu-cart-row">
                      <span className="menu-cart-emoji">{item.image}</span>
                      <div className="menu-cart-row-info">
                        <div className="menu-cart-row-name">{item.name}</div>
                        <div className="menu-cart-row-price">₹{item.price.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="menu-qty-stepper">
                        <button
                          type="button"
                          aria-label={`Remove one ${item.name}`}
                          onClick={() => dispatch({ type: ACTIONS.UPDATE_CART_QTY, payload: { id: item.id, delta: -1 } })}
                        >
                          <Minus size={12} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Add one ${item.name}`}
                          onClick={() => dispatch({ type: ACTIONS.UPDATE_CART_QTY, payload: { id: item.id, delta: 1 } })}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="form-group">
                  <label className="form-label">Order Notes</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Spice level, allergies, or serving notes..."
                    value={state.cartNotes}
                    onChange={(e) => dispatch({ type: ACTIONS.SET_CART_NOTES, payload: e.target.value })}
                  />
                </div>

                <div className="menu-cart-totals">
                  <div className="menu-total-row">
                    <span>Sub Total</span>
                    <span>₹{totals.subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="menu-total-row">
                    <span>Tax (18% GST)</span>
                    <span>₹{totals.gst.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="menu-total-row menu-total-grand">
                    <span>Total</span>
                    <strong>₹{totals.total.toLocaleString('en-IN')}</strong>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button type="button" className="btn btn-primary w-full" onClick={handleOrderNow}>
                    Order Now
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary w-full"
                    onClick={() => navigate('/reservations')}
                  >
                    Book Table with Order <ArrowRight size={15} />
                  </button>
                </div>
              </>
            )}

            {restaurantOrders.length > 0 && (
              <div className="menu-recent-orders">
                <div className="menu-recent-title">Recent Orders at {selectedRestaurant?.name} ({restaurantOrders.length})</div>
                {restaurantOrders.slice(0, 2).map((order) => {
                  const tbl = restaurantTables.find((t) => t.id === order.tableId);
                  return (
                    <div key={order.id} className="menu-recent-row">
                      <span>{tbl ? `Table ${tbl.number}` : 'Table'} · {order.items.reduce((s, i) => s + i.quantity, 0)} items</span>
                      <strong>₹{order.total.toLocaleString('en-IN')}</strong>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
