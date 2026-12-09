import { Component } from 'react';
import { ErrorReportContext } from './context.js';
import { errorDetail } from './report.js';

/**
 * @typedef {{ boundary: import('./report.js').BoundaryLevel, fatal?: boolean, routeId?: string | null,
 *   resetKeys?: readonly unknown[], fallback: (p: { error: unknown, reset: () => void, detail: import('./report.js').ErrorDetail }) => import('react').ReactNode,
 *   children?: import('react').ReactNode }} Props
 */

const changed = (
  /** @type {readonly unknown[]} */ a = [],
  /** @type {readonly unknown[]} */ b = [],
) => a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));

/** Catches render errors below it, reports once through the host event and shows `fallback`. Clears when `resetKeys` change. @extends {Component<Props, { caught: { error: unknown } | null }>} */
export class ErrorBoundary extends Component {
  #reported = false;
  static contextType = ErrorReportContext;
  state = { caught: /** @type {{ error: unknown } | null} */ (null) };

  /** @param {unknown} error */
  static getDerivedStateFromError(error) {
    return { caught: { error } };
  }

  /** @param {unknown} error */
  componentDidCatch(error) {
    // React re-renders with a fresh error object under StrictMode: report once per failure episode.
    if (this.#reported) return;
    this.#reported = true;
    const { boundary, fatal = false, routeId } = this.props;
    try {
      /** @type {import('./context.js').ErrorReporter} */ (this.context)(
        errorDetail(error, { boundary, fatal, routeId }),
      );
    } catch {
      /* a failing host listener must not break the fallback */
    }
  }

  /** @param {Props} prev */
  componentDidUpdate(prev) {
    if (this.state.caught && changed(prev.resetKeys, this.props.resetKeys)) this.reset();
  }

  reset = () => {
    this.#reported = false;
    this.setState({ caught: null });
  };

  render() {
    const { caught } = this.state;
    if (!caught) return this.props.children;
    const { boundary, fatal = false, routeId } = this.props;
    const detail = errorDetail(caught.error, { boundary, fatal, routeId });
    return this.props.fallback({ error: caught.error, reset: this.reset, detail });
  }
}
