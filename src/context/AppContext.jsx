import { useReducer, useEffect, useCallback, useState } from 'react';
import {
  initialRestaurants,
  initialTables,
  initialReservations,
  createDefaultTablesForRestaurant,
} from '../data/initialData';
import { generateId, calculateOrderTotals } from '../utils/helpers';
import { AppContext, ACTIONS } from './appState';

// ─── Storage Keys ────────────────────────────────────────────────────────────
const STORAGE_KEY_RESTAURANTS = 'bmt_restaurants_v5';
const STORAGE_KEY_TABLES = 'bmt_tables_v5';
const STORAGE_KEY_RESERVATIONS = 'bmt_reservations_v5';
const STORAGE_KEY_CART = 'bmt_cart_v5';
const STORAGE_KEY_ORDERS = 'bmt_orders_v5';
const STORAGE_KEY_SELECTED_RESTAURANT = 'bmt_selected_restaurant';
const STORAGE_KEY_LOCATION = 'bmt_selected_location';
const STORAGE_KEY_ADMIN_AUTH = 'bmt_admin_auth';

const loadFromStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* ignore */ }
};

// ─── Reducer ─────────────────────────────────────────────────────────────────
function appReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SELECT_RESTAURANT: {
      const nextId = action.payload;
      const hasTables = state.tables.some((t) => t.restaurantId === nextId);
      const tables = hasTables
        ? state.tables
        : [...state.tables, ...createDefaultTablesForRestaurant(nextId, 1)];
      const clearTable = state.cartTableId && !tables.some((t) => t.id === state.cartTableId && t.restaurantId === nextId);
      return {
        ...state,
        selectedRestaurantId: nextId,
        tables,
        cartTableId: clearTable ? '' : state.cartTableId,
      };
    }
    case ACTIONS.SET_LOCATION:
      return { ...state, selectedLocation: action.payload };
    case ACTIONS.SET_USER_COORDS:
      return { ...state, userCoords: action.payload };
    case ACTIONS.SET_DETECTED_LOCALITY:
      return { ...state, detectedLocality: action.payload };
    case ACTIONS.MERGE_LIVE_RESTAURANTS: {
      const incoming = action.payload || [];
      if (incoming.length === 0) return state;

      // Preserve curated restaurants plus any live OSM restaurant that has bookings, orders, or is active
      const protectedIds = new Set([
        state.selectedRestaurantId,
        ...state.reservations.map((r) => r.restaurantId),
        ...state.orders.map((o) => o.restaurantId),
      ]);
      const retained = state.restaurants.filter((r) => !r.isLiveOsm || protectedIds.has(r.id));
      const retainedIds = new Set(retained.map((r) => r.id));
      const newOnes = incoming.filter((r) => !retainedIds.has(r.id));

      const nextRestaurants = [...newOnes, ...retained];
      const nextRestaurantIds = new Set(nextRestaurants.map((r) => r.id));
      const retainedTables = state.tables.filter((t) => nextRestaurantIds.has(t.restaurantId));
      const existingTableRests = new Set(retainedTables.map((t) => t.restaurantId));
      const newTables = newOnes
        .filter((r) => !existingTableRests.has(r.id))
        .flatMap((r) => createDefaultTablesForRestaurant(r.id, 1));

      return {
        ...state,
        restaurants: nextRestaurants,
        tables: [...retainedTables, ...newTables],
      };
    }
    case ACTIONS.ADD_RESTAURANT: {
      const id = generateId();
      const restaurant = {
        ...action.payload,
        id,
        rating: action.payload.rating || 4.7,
        reviewCount: action.payload.reviewCount || 1,
        openingTime: action.payload.openingTime || '11:00',
        closingTime: action.payload.closingTime || '23:00',
        maxPartySize: action.payload.maxPartySize || 12,
        emoji: action.payload.emoji || '🍽️',
        accent: action.payload.accent || '#ef4b3f',
      };
      const starterTables = createDefaultTablesForRestaurant(id, 1);
      return {
        ...state,
        restaurants: [...state.restaurants, restaurant],
        tables: [...state.tables, ...starterTables],
      };
    }
    case ACTIONS.DELETE_RESTAURANT: {
      const targetId = action.payload;
      if (state.restaurants.length <= 1) return state;
      const restaurants = state.restaurants.filter((r) => r.id !== targetId);
      const removedTableIds = new Set(
        state.tables.filter((t) => t.restaurantId === targetId).map((t) => t.id)
      );
      const tables = state.tables.filter((t) => t.restaurantId !== targetId);
      const reservations = state.reservations.filter((r) => r.restaurantId !== targetId);
      const orders = state.orders.filter((o) => o.restaurantId !== targetId);
      const selectedRestaurantId =
        state.selectedRestaurantId === targetId
          ? (restaurants[0]?.id || '')
          : state.selectedRestaurantId;
      const cartTableId = removedTableIds.has(state.cartTableId) ? '' : state.cartTableId;
      return {
        ...state,
        restaurants,
        tables,
        reservations,
        orders,
        selectedRestaurantId,
        cartTableId,
      };
    }
    case ACTIONS.ADD_RESERVATION: {
      const reservation = {
        ...action.payload,
        id: generateId(),
        createdAt: new Date().toISOString(),
        status: 'pending',
      };
      return { ...state, reservations: [...state.reservations, reservation] };
    }
    case ACTIONS.UPDATE_RESERVATION: {
      const target = state.reservations.find((r) => r.id === action.payload.id);
      const nextStatus = action.payload.status;
      const reservations = state.reservations.map((r) =>
        r.id === action.payload.id ? { ...r, ...action.payload } : r
      );

      let tables = state.tables;
      if (target && nextStatus && nextStatus !== target.status) {
        if (nextStatus === 'seated') {
          tables = state.tables.map((t) =>
            t.id === target.tableId && t.status !== 'maintenance' ? { ...t, status: 'occupied' } : t
          );
        } else if (
          target.status === 'seated' &&
          ['completed', 'cancelled'].includes(nextStatus)
        ) {
          tables = state.tables.map((t) =>
            t.id === target.tableId && t.status === 'occupied' ? { ...t, status: 'available' } : t
          );
        }
      }

      return { ...state, reservations, tables };
    }
    case ACTIONS.CANCEL_RESERVATION: {
      const target = state.reservations.find((r) => r.id === action.payload);
      const reservations = state.reservations.map((r) =>
        r.id === action.payload ? { ...r, status: 'cancelled' } : r
      );
      const tables =
        target?.status === 'seated'
          ? state.tables.map((t) =>
              t.id === target.tableId && t.status === 'occupied' ? { ...t, status: 'available' } : t
            )
          : state.tables;
      return { ...state, reservations, tables };
    }
    case ACTIONS.DELETE_RESERVATION:
      return { ...state, reservations: state.reservations.filter((r) => r.id !== action.payload) };
    case ACTIONS.ADD_TABLE: {
      const table = { ...action.payload, id: generateId() };
      return { ...state, tables: [...state.tables, table] };
    }
    case ACTIONS.UPDATE_TABLE:
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload } : t
        ),
      };
    case ACTIONS.DELETE_TABLE:
      return {
        ...state,
        tables: state.tables.filter((t) => t.id !== action.payload),
        reservations: state.reservations.map((r) =>
          r.tableId === action.payload && !['completed', 'cancelled'].includes(r.status)
            ? { ...r, status: 'cancelled' }
            : r
        ),
        cartTableId: state.cartTableId === action.payload ? '' : state.cartTableId,
      };
    case ACTIONS.UPDATE_TABLE_STATUS:
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.id === action.payload.id ? { ...t, status: action.payload.status } : t
        ),
      };
    case ACTIONS.ADD_TO_CART: {
      const item = action.payload;
      const existing = state.cart.find((c) => c.id === item.id);
      const cart = existing
        ? state.cart.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c))
        : [...state.cart, { ...item, quantity: 1 }];
      return { ...state, cart };
    }
    case ACTIONS.UPDATE_CART_QTY: {
      const { id, delta } = action.payload;
      const cart = state.cart
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
      return { ...state, cart };
    }
    case ACTIONS.REMOVE_FROM_CART:
      return { ...state, cart: state.cart.filter((c) => c.id !== action.payload) };
    case ACTIONS.CLEAR_CART:
      return { ...state, cart: [], cartNotes: '' };
    case ACTIONS.SET_CART_TABLE:
      return { ...state, cartTableId: action.payload };
    case ACTIONS.SET_CART_NOTES:
      return { ...state, cartNotes: action.payload };
    case ACTIONS.PLACE_TABLE_ORDER: {
      if (state.cart.length === 0) return state;
      const totals = calculateOrderTotals(state.cart);
      const order = {
        id: generateId(),
        restaurantId: action.payload.restaurantId || state.selectedRestaurantId,
        tableId: action.payload.tableId,
        items: state.cart,
        notes: action.payload.notes || state.cartNotes || '',
        ...totals,
        status: 'preparing',
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        orders: [order, ...state.orders],
        cart: [],
        cartNotes: '',
      };
    }
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, null, () => {
    const restaurants = loadFromStorage(STORAGE_KEY_RESTAURANTS, initialRestaurants);
    const savedSelected = loadFromStorage(STORAGE_KEY_SELECTED_RESTAURANT, restaurants[0]?.id || 'r1');
    const selectedRestaurantId = restaurants.some((r) => r.id === savedSelected)
      ? savedSelected
      : (restaurants[0]?.id || 'r1');

    return {
      restaurants,
      tables: loadFromStorage(STORAGE_KEY_TABLES, initialTables),
      reservations: loadFromStorage(STORAGE_KEY_RESERVATIONS, initialReservations),
      cart: loadFromStorage(STORAGE_KEY_CART, []),
      orders: loadFromStorage(STORAGE_KEY_ORDERS, []),
      selectedRestaurantId,
      selectedLocation: loadFromStorage(STORAGE_KEY_LOCATION, 'All'),
      userCoords: null,
      detectedLocality: '',
      cartTableId: '',
      cartNotes: '',
    };
  });

  const [toasts, setToasts] = useState([]);
  const [adminAuthenticated, setAdminAuthenticated] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY_ADMIN_AUTH) === 'true';
    } catch {
      return false;
    }
  });

  // Persist to localStorage
  useEffect(() => { saveToStorage(STORAGE_KEY_RESTAURANTS, state.restaurants); }, [state.restaurants]);
  useEffect(() => { saveToStorage(STORAGE_KEY_TABLES, state.tables); }, [state.tables]);
  useEffect(() => { saveToStorage(STORAGE_KEY_RESERVATIONS, state.reservations); }, [state.reservations]);
  useEffect(() => { saveToStorage(STORAGE_KEY_CART, state.cart); }, [state.cart]);
  useEffect(() => { saveToStorage(STORAGE_KEY_ORDERS, state.orders); }, [state.orders]);
  useEffect(() => { saveToStorage(STORAGE_KEY_SELECTED_RESTAURANT, state.selectedRestaurantId); }, [state.selectedRestaurantId]);
  useEffect(() => { saveToStorage(STORAGE_KEY_LOCATION, state.selectedLocation); }, [state.selectedLocation]);

  const setAdminAuth = useCallback((value) => {
    setAdminAuthenticated(value);
    try {
      if (value) {
        sessionStorage.setItem(STORAGE_KEY_ADMIN_AUTH, 'true');
      } else {
        sessionStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
      }
    } catch { /* ignore */ }
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const selectedRestaurant =
    state.restaurants.find((r) => r.id === state.selectedRestaurantId) || state.restaurants[0];

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        toasts,
        addToast,
        adminAuthenticated,
        setAdminAuth,
        selectedRestaurant,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
