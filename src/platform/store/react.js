// React bindings: the Provider takes a store instance (no global), and `useEntity` selects one row.
import { Provider, useSelector } from 'react-redux';
import { createElement } from 'react';
import { selectEntityById } from './entities.js';

/** @param {{ store: import('./create-store.js').DraqenStore, children?: import('react').ReactNode }} p */
export const StoreProvider = ({ store, children }) =>
  createElement(Provider, /** @type {any} */ ({ store }), children);

/** One row by id; re-renders only when that row object changes. @param {string} type @param {string} id */
export const useEntity = (type, id) =>
  useSelector((/** @type {any} */ state) => selectEntityById(state, type, id));

export { useDispatch, useSelector } from 'react-redux';
