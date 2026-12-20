import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import ServiceBrowser from '../app/components/ServiceBrowser';

describe('ServiceBrowser category interaction', () => {
  let container: HTMLDivElement;
  let root: Root;
  const originalFetch = global.fetch;
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const originalAct = env.IS_REACT_ACT_ENVIRONMENT;
  const services = ['cloud', 'security'].flatMap(category => Array.from({length: 10}, (unusedService, i) => ({
    id: category + i, title: category + ' service ' + i, description: 'Fixture service',
    href: '/services/' + category + i, category, industry: 'general',
  })));
  const waitForAct = (callback: () => void | Promise<void>) => Promise.resolve(act(callback));
  beforeEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = true;
    global.fetch = jest.fn().mockResolvedValue({ok: true, json: () => Promise.resolve({services})});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    return waitForAct(() => {
      root.render(<ServiceBrowser />);
      return Promise.resolve();
    });
  });
  afterEach(() => {
    return waitForAct(() => root.unmount()).then(() => {
      container.remove();
      global.fetch = originalFetch;
      env.IS_REACT_ACT_ENVIRONMENT = originalAct;
    });
  });
  const header = (label: string) => Array.from(container.querySelectorAll<HTMLElement>('h3 > button'))
    .find(element => element.textContent?.includes(label))!;
  const category = (element: HTMLElement) => element.parentElement!.parentElement!;
  const cards = (element: HTMLElement) => category(element).querySelectorAll('a');

  it('collapses on the first click and restores all cards through Show more', () => {
    const cloud = header('Cloud & DevOps');
    const security = header('Security');
    expect(cloud.getAttribute('aria-expanded')).toBe('true');
    expect(cards(cloud)).toHaveLength(10);
    return waitForAct(() => cloud.click()).then(() => {
      expect(cloud.getAttribute('aria-expanded')).toBe('false');
      expect(cloud.textContent).toContain('Show all (10)');
      expect(cards(cloud)).toHaveLength(9);
      expect(cards(security)).toHaveLength(10);
      expect(security.getAttribute('aria-expanded')).toBe('true');
      const more = category(cloud).querySelector<HTMLButtonElement>(':scope > button')!;
      expect(more.textContent).toContain('+1 more Cloud & DevOps services');
      return waitForAct(() => more.click());
    }).then(() => {
      expect(cloud.getAttribute('aria-expanded')).toBe('true');
      expect(cards(cloud)).toHaveLength(10);
      expect(category(cloud).querySelector<HTMLButtonElement>(':scope > button')).toBeNull();
    });
  });

  it('toggles each category independently on successive header clicks', () => {
    const cloud = header('Cloud & DevOps');
    const security = header('Security');
    return waitForAct(() => { cloud.click(); security.click(); }).then(() => {
      expect(cards(cloud)).toHaveLength(9);
      expect(cards(security)).toHaveLength(9);
      return waitForAct(() => cloud.click());
    }).then(() => {
      expect(cards(cloud)).toHaveLength(10);
      expect(cards(security)).toHaveLength(9);
      return waitForAct(() => cloud.click());
    }).then(() => {
      expect(cards(cloud)).toHaveLength(9);
      expect(cloud.getAttribute('aria-expanded')).toBe('false');
    });
  });

  it('exposes native category controls with distinct accessible relationships', () => {
    return waitForAct(() => {
      root.render(<><ServiceBrowser /><ServiceBrowser /></>);
      return Promise.resolve();
    }).then(() => {
      const headers = Array.from(container.querySelectorAll<HTMLButtonElement>('h3 > button'));
      expect(headers).toHaveLength(12);
      const ids = Array.from(container.querySelectorAll<HTMLElement>('[id]')).map(element => element.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const button of headers) {
        expect(button.type).toBe('button');
        expect(button.tabIndex).toBe(0);
        expect(button.classList.contains('focus-visible:outline-hidden')).toBe(true);
        const panel = document.getElementById(button.getAttribute('aria-controls')!);
        const label = document.getElementById(button.getAttribute('aria-labelledby')!);
        const description = document.getElementById(button.getAttribute('aria-describedby')!);
        expect(container.contains(panel)).toBe(true);
        expect(container.contains(label)).toBe(true);
        expect(container.contains(description)).toBe(true);
        expect(label?.textContent?.length).toBeGreaterThan(0);
        expect(description?.textContent).toMatch(/^\d+ services$/);
        expect(button.getAttribute('aria-expanded')).toBe('true');
      }
    });
  });
});
