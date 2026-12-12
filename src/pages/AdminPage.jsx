import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Table2, TrendingUp, Clock, Users, Plus, Save, Trash2 } from 'lucide-react';
import { useApp, ACTIONS } from '../context/appState';
import { CITIES } from '../data/initialData';
import { getTodayReservations, getOccupancyPercent, formatTime } from '../utils/helpers';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import './AdminPage.css';

export default function AdminPage() {
  const { state, dispatch, addToast } = useApp();
  const [restaurantFilter, setRestaurantFilter] = useState('all');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restSearch, setRestSearch] = useState('');
  const [newRest, setNewRest] = useState({
    name: '',
    city: CITIES[0].name,
    area: '',
    cuisine: 'Modern Indian',
    priceForTwo: 1800,
    tagline: '',
    badge: 'New',
    vegFriendly: true,
  });

  const scopedTables =
    restaurantFilter === 'all'
      ? state.tables
      : state.tables.filter((t) => t.restaurantId === restaurantFilter);

  const scopedReservations =
    restaurantFilter === 'all'
      ? state.reservations
      : state.reservations.filter((r) => r.restaurantId === restaurantFilter);

  const todayRes = getTodayReservations(scopedReservations);
  const pendingCount = scopedReservations.filter((r) => r.status === 'pending').length;
  const seatedCount = scopedTables.filter((t) => t.status === 'occupied').length;
  const occupancy = getOccupancyPercent(scopedTables);

  const kpis = [
    { icon: <CalendarDays size={22} />, value: todayRes.length, label: "Today's Reservations", color: 'rgba(59,130,246,0.12)', iconColor: '#2563eb' },
    { icon: <Clock size={22} />, value: pendingCount, label: 'Pending Confirmations', color: 'rgba(139,92,246,0.12)', iconColor: '#7c3aed' },
    { icon: <Users size={22} />, value: seatedCount, label: 'Currently Seated', color: 'rgba(239,75,63,0.12)', iconColor: '#ef4b3f' },
    { icon: <TrendingUp size={22} />, value: `${occupancy}%`, label: 'Occupancy Rate', color: 'rgba(5,150,105,0.12)', iconColor: '#059669' },
  ];

  const upcomingToday = todayRes
    .filter((r) => ['pending', 'confirmed'].includes(r.status))
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 6);

  const handleAddRestaurant = () => {
    if (!newRest.name.trim() || !newRest.area.trim()) {
      addToast('Please enter restaurant name and area.', 'warning');
      return;
    }
    const cityObj = CITIES.find((c) => c.name === newRest.city) || CITIES[0];
    dispatch({
      type: ACTIONS.ADD_RESTAURANT,
      payload: {
        ...newRest,
        name: newRest.name.trim(),
        area: newRest.area.trim(),
        tagline: newRest.tagline.trim() || `${newRest.cuisine} dining in ${newRest.area.trim()}`,
        address: `${newRest.area.trim()}, ${newRest.city}`,
        phone: '+91 98000 00000',
        lat: cityObj.lat,
        lng: cityObj.lng,
        priceForTwo: Number(newRest.priceForTwo) || 1800,
      },
    });
    addToast(`${newRest.name.trim()} added to ${newRest.city} with 9 starter tables!`, 'success');
    setAddModalOpen(false);
    setNewRest({
      name: '',
      city: CITIES[0].name,
      area: '',
      cuisine: 'Modern Indian',
      priceForTwo: 1800,
      tagline: '',
      badge: 'New',
      vegFriendly: true,
    });
  };

  const handleDeleteRestaurant = () => {
    if (!deleteTarget) return;
    if (state.restaurants.length <= 1) {
      addToast('At least one restaurant must remain.', 'warning');
      setDeleteTarget(null);
      return;
    }
    dispatch({ type: ACTIONS.DELETE_RESTAURANT, payload: deleteTarget.id });
    if (restaurantFilter === deleteTarget.id) {
      setRestaurantFilter('all');
    }
    addToast(`${deleteTarget.name} and its tables were deleted.`, 'info');
    setDeleteTarget(null);
  };

  const managedRestaurants = state.restaurants.filter((r) => {
    if (restaurantFilter !== 'all' && r.id !== restaurantFilter) return false;
    if (!restSearch.trim()) return true;
    const q = restSearch.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      r.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page admin-page">
      <div className="container">
        <div className="admin-header">
          <div>
            <span className="section-eyebrow">Management Panel</span>
            <h1 className="admin-title">Admin Dashboard</h1>
          </div>
          <div className="admin-header-actions">
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 220 }}
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
              aria-label="Filter dashboard by restaurant"
            >
              <option value="all">All Restaurants ({state.restaurants.length})</option>
              {state.restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.city}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(true)}>
              <Plus size={16} /> Add Restaurant
            </button>
            <Link to="/admin/tables" className="btn btn-secondary">
              <Table2 size={16} /> Manage Tables
            </Link>
            <Link to="/admin/reservations" className="btn btn-primary">
              <CalendarDays size={16} /> All Reservations
            </Link>
          </div>
        </div>

        {/* KPIs */}
        <div className="admin-kpis">
          {kpis.map((k, i) => (
            <div key={i} className="kpi-card" style={{ '--kpi-color': k.color }}>
              <div className="kpi-icon" style={{ background: k.color, color: k.iconColor }}>
                {k.icon}
              </div>
              <div>
                <div className="kpi-value">{k.value}</div>
                <div className="kpi-label">{k.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="admin-grid">
          {/* Upcoming Reservations Today */}
          <div className="glass-card admin-upcoming">
            <div className="admin-section-header">
              <h2>Today&apos;s Upcoming</h2>
              <Link to="/admin/reservations" className="btn btn-ghost btn-sm">View All →</Link>
            </div>
            {upcomingToday.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--space-10) 0' }}>
                <div className="empty-state-icon">📅</div>
                <p>No upcoming reservations today.</p>
              </div>
            ) : (
              <div className="admin-upcoming-list">
                {upcomingToday.map((r) => {
                  const table = state.tables.find((t) => t.id === r.tableId);
                  const restaurant = state.restaurants.find((rest) => rest.id === r.restaurantId);
                  return (
                    <div key={r.id} className="admin-upcoming-item">
                      <div className="admin-upcoming-time">{formatTime(r.time)}</div>
                      <div className="admin-upcoming-info">
                        <div className="admin-upcoming-name">{r.customerName}</div>
                        <div className="admin-upcoming-meta">
                          {restaurant?.name || 'Restaurant'} · {r.partySize} guests · {table ? `Table ${table.number}` : 'Table removed'}
                        </div>
                      </div>
                      <StatusBadge status={r.status} size="xs" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Table Status Overview */}
          <div className="glass-card admin-table-overview">
            <div className="admin-section-header">
              <h2>Table Status</h2>
              <Link to="/admin/tables" className="btn btn-ghost btn-sm">Manage →</Link>
            </div>
            <div className="table-status-list">
              {scopedTables.slice(0, 24).map((table) => {
                const restaurant = state.restaurants.find((r) => r.id === table.restaurantId);
                return (
                  <div key={table.id} className="table-status-item">
                    <div className="table-status-num">T{table.number}</div>
                    <div className="table-status-info">
                      <span>{restaurant ? `${restaurant.name} · ` : ''}{table.location}</span>
                      <span className="table-status-cap"><Users size={11} />{table.capacity}</span>
                    </div>
                    <StatusBadge status={table.status} size="xs" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="admin-quick-stats glass-card">
          <h2>Platform Quick Stats</h2>
          <div className="quick-stats-grid">
            <div className="quick-stat">
              <span className="quick-stat-value">{state.restaurants.length}</span>
              <span className="quick-stat-label">Restaurants</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-value">{scopedTables.length}</span>
              <span className="quick-stat-label">Total Tables</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-value">{scopedTables.filter((t) => t.status === 'available').length}</span>
              <span className="quick-stat-label">Available</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-value">{scopedReservations.filter((r) => r.status === 'confirmed').length}</span>
              <span className="quick-stat-label">Confirmed</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-value">{scopedReservations.filter((r) => r.status === 'completed').length}</span>
              <span className="quick-stat-label">Completed</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-value">{scopedReservations.length}</span>
              <span className="quick-stat-label">Total Bookings</span>
            </div>
          </div>
        </div>

        {/* Partner Restaurants Management */}
        <div className="glass-card admin-restaurants-card mt-6">
          <div className="admin-section-header" style={{ flexWrap: 'wrap', gap: 'var(--space-3)' }}>
            <div>
              <h2>Partner Restaurants ({managedRestaurants.length})</h2>
              <p className="text-muted text-sm">Add or remove restaurants from any West Bengal district.</p>
            </div>
            <input
              type="text"
              className="form-input"
              style={{ maxWidth: 280 }}
              placeholder="Filter restaurants by name or area..."
              value={restSearch}
              onChange={(e) => setRestSearch(e.target.value)}
            />
          </div>

          <div className="admin-restaurants-list">
            {managedRestaurants.map((r) => {
              const tCount = state.tables.filter((t) => t.restaurantId === r.id).length;
              const rCount = state.reservations.filter((res) => res.restaurantId === r.id).length;
              return (
                <div key={r.id} className="admin-restaurant-row">
                  <div className="admin-restaurant-main">
                    <span className="admin-restaurant-emoji">{r.emoji}</span>
                    <div>
                      <div className="admin-restaurant-name">{r.name}</div>
                      <div className="admin-restaurant-meta">
                        {r.area}, {r.city} · {r.cuisine} · {tCount} tables · {rCount} bookings
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={state.restaurants.length <= 1}
                    onClick={() => setDeleteTarget(r)}
                    title={`Delete ${r.name}`}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Delete Restaurant Confirm Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Restaurant"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDeleteRestaurant}>
              <Trash2 size={15} /> Delete Restaurant
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--color-text-muted)' }}>
          Are you sure you want to delete <strong style={{ color: 'var(--color-text)' }}>{deleteTarget?.name}</strong> ({deleteTarget?.area}, {deleteTarget?.city})?
          This will also remove its tables and reservations.
        </p>
      </Modal>

      {/* Add Restaurant Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Partner Restaurant"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setAddModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAddRestaurant}>
              <Save size={15} /> Add Restaurant
            </button>
          </>
        }
      >
        <div className="table-form">
          <div className="form-group">
            <label className="form-label">Restaurant Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Spice Courtyard"
              value={newRest.name}
              onChange={(e) => setNewRest((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">District *</label>
              <select
                className="form-select"
                value={newRest.city}
                onChange={(e) => setNewRest((p) => ({ ...p, city: e.target.value }))}
              >
                {CITIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Neighborhood / Area *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Park Street"
                value={newRest.area}
                onChange={(e) => setNewRest((p) => ({ ...p, area: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Cuisine</label>
              <input
                type="text"
                className="form-input"
                value={newRest.cuisine}
                onChange={(e) => setNewRest((p) => ({ ...p, cuisine: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Price for Two (₹)</label>
              <input
                type="number"
                className="form-input"
                min={300}
                value={newRest.priceForTwo}
                onChange={(e) => setNewRest((p) => ({ ...p, priceForTwo: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Tagline</label>
            <input
              type="text"
              className="form-input"
              placeholder="Short description..."
              value={newRest.tagline}
              onChange={(e) => setNewRest((p) => ({ ...p, tagline: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
