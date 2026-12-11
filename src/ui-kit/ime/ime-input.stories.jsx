import { useState } from 'react';
import { useImeSafeEnter } from '../index.js';

export const SearchInput = () => {
  const [submitted, setSubmitted] = useState('');
  const ime = useImeSafeEnter((e) => setSubmitted(e.currentTarget.value));
  return (
    <div style={{ padding: 16 }}>
      <input type="search" aria-label="Search" defaultValue="draqen" {...ime} />
      <p data-testid="submitted">{submitted || 'nothing submitted'}</p>
    </div>
  );
};
