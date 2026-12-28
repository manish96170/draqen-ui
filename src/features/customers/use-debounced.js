import { useEffect, useState } from 'react';

/** @template T @param {T} value @param {number} ms @returns {T} the value once it has stayed the same for `ms` */
export function useDebounced(value, ms) {
  const [out, setOut] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setOut(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return out;
}
