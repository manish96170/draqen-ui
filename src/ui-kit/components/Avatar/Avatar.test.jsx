import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Avatar, initials } from './index.jsx';
import { AvatarStack } from './AvatarStack.jsx';

const people = ['Ada Lovelace', 'Grace Hopper', 'Linus Torvalds', 'Alan Turing', 'Maria Curie'].map(
  (name, i) => ({ id: `u${i}`, name }),
);

describe('Avatar', () => {
  it('takes initials from the first two words and keeps a CJK first character', () => {
    expect(initials('ada lovelace byron')).toBe('AL');
    expect(initials('山田 太郎')).toBe('山太');
    expect(initials('')).toBe('');
  });

  it('is an image named by the person, and Unassigned without a name', async () => {
    const host = await mountKit(
      <>
        <Avatar name="Ada Lovelace" />
        <Avatar />
      </>,
    );
    const [a, b] = host.querySelectorAll('[role="img"]');
    expect(a.getAttribute('aria-label')).toBe('Ada Lovelace');
    expect(a.textContent).toBe('AL');
    expect(b.getAttribute('aria-label')).toBe('Unassigned');
  });

  it('renders a lazy decorative image and can be hidden', async () => {
    const host = await mountKit(<Avatar name="Ada" src="/a.png" decorative />);
    expect(host.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(host.querySelector('.dq-avatar')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('stack names the group and collapses the overflow', async () => {
    const host = await mountKit(<AvatarStack people={people} max={3} />);
    const group = /** @type {Element} */ (host.querySelector('[role="group"]'));
    expect(group.getAttribute('aria-label')).toMatch(/^5 people: Ada Lovelace, Grace Hopper/);
    expect(host.querySelectorAll('.dq-avatar').length).toBe(4);
    expect(host.querySelector('.dq-avatar--more')?.textContent).toBe('+2 more');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <>
        <Avatar name="Ada Lovelace" />
        <AvatarStack people={people} />
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('Avatar broken image', () => {
  it('falls back to initials when the image fails', async () => {
    const host = await mountKit(<Avatar name="Ada Lovelace" src="/missing.png" />);
    const img = /** @type {HTMLImageElement} */ (host.querySelector('img'));
    act(() => {
      img.dispatchEvent(new Event('error'));
    });
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('.dq-avatar')?.textContent).toBe('AL');
  });
});
