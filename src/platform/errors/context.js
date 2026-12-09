import { createContext, useContext } from 'react';

/** @typedef {(detail: import('./report.js').ErrorDetail) => void} ErrorReporter */

/** Set by RootBoundary; boundaries below report through it. A missing provider reports nowhere. */
export const ErrorReportContext = createContext(/** @type {ErrorReporter} */ (() => {}));

/** @returns {ErrorReporter} */
export const useErrorReporter = () => useContext(ErrorReportContext);
