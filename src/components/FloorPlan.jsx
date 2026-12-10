import { useState, useMemo } from 'react';
import { Users, MapPin } from 'lucide-react';
import { isTableAvailable } from '../utils/helpers';
import './FloorPlan.css';

function getChairLayout(capacity) {
  const capped = Math.min(Math.max(capacity, 2), 12);
  if (capped <= 2) {
    return { top: 0, bottom: 0, left: 1, right: 1, shape: 'compact' };
  }
  if (capped <= 4) {
    return { top: 1, bottom: 1, left: 1, right: 1, shape: 'square' };
  }
  const perSide = Math.ceil((capped - 2) / 2);
  return {
    top: Math.min(perSide, 4),
    bottom: Math.min(capped - 2 - Math.min(perSide, 4), 4),
    left: 1,
    right: 1,
    shape: 'wide',
  };
}

function ChairRow({ count, position }) {
  if (!count) return null;
  return (
    <div className={`fp-chairs fp-chairs-${position}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <span key={idx} className="fp-chair" />
      ))}
    </div>
  );
}

export default function FloorPlan({
  tables,
  reservations,
  selectedDate,
  selectedTime,
  duration = 90,
  partySize = 1,
  selectedTableId = null,
  onTableClick,
}) {
  const [zoneFilter, setZoneFilter] = useState('All');

  const zones = useMemo(() => {
    const unique = Array.from(new Set(tables.map((t) => t.location)));
    return ['All', ...unique];
  }, [tables]);

  const getTableStatus = (table) => {
    if (table.status === 'maintenance') return 'maintenance';
    if (!selectedTime && table.status === 'occupied') return 'occupied';
    if (table.capacity < partySize) return 'unavailable';

    if (selectedTime) {
      const available = isTableAvailable(table.id, selectedDate, selectedTime, duration, reservations);
      return available ? 'available' : 'occupied';
    }

    const isSeatedToday = reservations.some(
      (r) => r.tableId === table.id && r.date === selectedDate && r.status === 'seated'
    );
    return isSeatedToday ? 'occupied' : 'available';
  };

  const visibleTables = useMemo(
    () => (zoneFilter === 'All' ? tables : tables.filter((t) => t.location === zoneFilter)),
    [tables, zoneFilter]
  );

  // Split tables into architectural wings for the 2D dining hall map
  const leftWing = visibleTables.filter((t) => ['Window', 'Bar', 'Terrace'].includes(t.location));
  const rightWing = visibleTables.filter((t) => ['Private'].includes(t.location));
  const centerHall = visibleTables.filter(
    (t) => !['Window', 'Bar', 'Terrace', 'Private'].includes(t.location)
  );

  const renderTableNode = (table) => {
    const status = getTableStatus(table);
    const isSelected = selectedTableId === table.id && status === 'available';
    const clickable = Boolean(onTableClick && status === 'available');
    const chairs = getChairLayout(table.capacity);

    return (
      <button
        type="button"
        key={table.id}
        disabled={!clickable}
        onClick={() => clickable && onTableClick(table)}
        className={[
          'fp-table-unit',
          `fp-shape-${chairs.shape}`,
          `fp-status-${status}`,
          isSelected ? 'fp-selected' : '',
          clickable ? 'fp-clickable' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        title={`Table ${table.number} · ${table.location} · ${table.capacity} seats · ${
          status === 'unavailable' ? `Needs ${partySize}+ seats` : status
        }`}
      >
        <ChairRow count={chairs.top} position="top" />
        <div className="fp-table-middle">
          <ChairRow count={chairs.left} position="left" />
          <div className="fp-tabletop">
            <span className="fp-table-num">T{table.number}</span>
            <span className="fp-table-cap">
              <Users size={10} />
              {table.capacity}
            </span>
          </div>
          <ChairRow count={chairs.right} position="right" />
        </div>
        <ChairRow count={chairs.bottom} position="bottom" />
        <span className="fp-zone-tag">{table.location}</span>
      </button>
    );
  };

  const useThreeColumnHall = zoneFilter === 'All' && (leftWing.length > 0 || rightWing.length > 0);

  return (
    <div className="floor-plan">
      {/* Zone Filter Pills + Legend */}
      <div className="fp-toolbar">
        <div className="fp-zone-pills">
          {zones.map((z) => (
            <button
              type="button"
              key={z}
              className={`fp-zone-pill ${zoneFilter === z ? 'active' : ''}`}
              onClick={() => setZoneFilter(z)}
            >
              {z === 'All' ? 'All Tables' : z}
            </button>
          ))}
        </div>
        <div className="floor-plan-legend">
          <div className="legend-item">
            <span className="legend-dot legend-available" />
            <span>Available</span>
          </div>
          {onTableClick && (
            <div className="legend-item">
              <span className="legend-dot legend-selected" />
              <span>Selected</span>
            </div>
          )}
          <div className="legend-item">
            <span className="legend-dot legend-occupied" />
            <span>Occupied</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot legend-maintenance" />
            <span>Maintenance</span>
          </div>
        </div>
      </div>

      {/* 2D Spatial Dining Room */}
      <div className="fp-hall">
        <div className="fp-hall-header">
          <span>
            <MapPin size={13} /> Dining Hall Layout
          </span>
          <span className="fp-hall-hint">
            {onTableClick ? 'Tap an available table to select' : 'Live floor status'}
          </span>
        </div>

        {useThreeColumnHall ? (
          <div className="fp-wings-grid">
            <div className="fp-wing">
              <span className="fp-wing-label">Window &amp; Terrace</span>
              <div className="fp-wing-tables">{leftWing.map(renderTableNode)}</div>
            </div>

            <div className="fp-wing fp-wing-center">
              <span className="fp-wing-label">Main Hall &amp; Banquet</span>
              <div className="fp-center-tables">{centerHall.map(renderTableNode)}</div>
            </div>

            <div className="fp-wing">
              <span className="fp-wing-label">Private Dining</span>
              <div className="fp-wing-tables">{rightWing.map(renderTableNode)}</div>
            </div>
          </div>
        ) : (
          <div className="fp-flat-tables">{visibleTables.map(renderTableNode)}</div>
        )}

        <div className="fp-entrance-bar">Main Entrance</div>
      </div>
    </div>
  );
}
