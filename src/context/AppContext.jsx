import { useReducer, useEffect, useCallback, useState } from 'react';
import { initialTables, initialReservations } from '../data/initialData';
import { generateId, calculateOrderTotals } from '../utils/helpers';
import { AppContext, ACTIONS } from './appState';

// ─── Storage Keys ────────────────────────────────────────────────────────────
const STORAGE_KEY_TABLES = 'bmt_tables';
const STORAGE_KEY_RESERVATIONS = 'bmt_reservations';
const STORAGE_KEY_CART = 'bmt_cart';
const STORAGE_KEY_ORDERS = 'bmt_orders';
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
  const [state, dispatch] = useReducer(appReducer, null, () => ({
    tables: loadFromStorage(STORAGE_KEY_TABLES, initialTables),
    reservations: loadFromStorage(STORAGE_KEY_RESERVATIONS, initialReservations),
    cart: loadFromStorage(STORAGE_KEY_CART, []),
    orders: loadFromStorage(STORAGE_KEY_ORDERS, []),
    cartTableId: '',
    cartNotes: '',
  }));

  const [toasts, setToasts] = useState([]);
  const [adminAuthenticated, setAdminAuthenticated] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY_ADMIN_AUTH) === 'true';
    } catch {
      return false;
    }
  });

  // Persist to localStorage
  useEffect(() => { saveToStorage(STORAGE_KEY_TABLES, state.tables); }, [state.tables]);
  useEffect(() => { saveToStorage(STORAGE_KEY_RESERVATIONS, state.reservations); }, [state.reservations]);
  useEffect(() => { saveToStorage(STORAGE_KEY_CART, state.cart); }, [state.cart]);
  useEffect(() => { saveToStorage(STORAGE_KEY_ORDERS, state.orders); }, [state.orders]);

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

  return (
    <AppContext.Provider
      value={{ state, dispatch, toasts, addToast, adminAuthenticated, setAdminAuth }}
    >
      {children}
    </AppContext.Provider>
  );
}
