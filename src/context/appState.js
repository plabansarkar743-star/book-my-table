import { createContext, useContext } from 'react';

export const AppContext = createContext(null);

export const ACTIONS = {
  ADD_RESERVATION: 'ADD_RESERVATION',
  UPDATE_RESERVATION: 'UPDATE_RESERVATION',
  CANCEL_RESERVATION: 'CANCEL_RESERVATION',
  DELETE_RESERVATION: 'DELETE_RESERVATION',
  ADD_TABLE: 'ADD_TABLE',
  UPDATE_TABLE: 'UPDATE_TABLE',
  DELETE_TABLE: 'DELETE_TABLE',
  UPDATE_TABLE_STATUS: 'UPDATE_TABLE_STATUS',
  ADD_TO_CART: 'ADD_TO_CART',
  UPDATE_CART_QTY: 'UPDATE_CART_QTY',
  REMOVE_FROM_CART: 'REMOVE_FROM_CART',
  CLEAR_CART: 'CLEAR_CART',
  SET_CART_TABLE: 'SET_CART_TABLE',
  SET_CART_NOTES: 'SET_CART_NOTES',
  PLACE_TABLE_ORDER: 'PLACE_TABLE_ORDER',
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
