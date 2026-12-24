import { createContext, useContext } from 'react';

/**
 * @typedef {{ id?: number, title: string, body?: string, kind?: 'neutral' | 'info' | 'success' | 'warning' | 'error',
 *   undo?: () => void, action?: { label: string, onPress: () => void }, durationMs?: number }} ToastInput
 * @typedef {{ push: (t: ToastInput) => number, dismiss: (id: number) => void, undoLast: () => boolean }} ToastApi
 */

/** @type {ToastApi} */
const NOOP = { push: () => 0, dismiss: () => {}, undoLast: () => false };
export const ToastContext = createContext(NOOP);

/**
 * `push({ title, body?, kind?, undo?, action?, durationMs? })` shows a toast and returns its id (pass the same `id`
 * to update it in place). `undoLast()` runs the newest undo callback on screen and returns whether there was one:
 * bind it to Mod+Z in the app. Outside a provider the functions do nothing.
 * @returns {ToastApi}
 */
export const useToast = () => useContext(ToastContext);
