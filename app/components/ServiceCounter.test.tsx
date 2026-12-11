import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import ServiceCounter from './ServiceCounter';

jest.mock('../data/servicesData', () => ({ allServices: [{}, {}, {}] }));

const INITIAL_TOTAL = 3;
const UPDATED_TOTAL = 73;
const STALE_TOTAL = 91;
const ANIMATION_DURATION = 1200;
const FRACTIONAL_TOTAL = 1.5;
const originalFetch = globalThis.fetch;

interface PendingRequest {
  resolve: (response: Response) => void;
  reject: (error: Error) => void;
  resource: RequestInfo | URL;
  signal?: AbortSignal | null;
}

let container: HTMLDivElement;
let root: Root | null;
let frames: Map<number, FrameRequestCallback>;
let requests: PendingRequest[];
let now: number;
let nextFrame: number;

function renderCounter(strict = false) {
  return Promise.resolve(act(() => {
    const counter = createElement(ServiceCounter);
    root!.render(strict ? createElement(StrictMode, null, counter) : counter);
  }));
}

function frameAt(timestamp: number) {
  return Promise.resolve(act(() => {
    now = timestamp;
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(timestamp));
  }));
}

function resolveStats(total: unknown, request = requests[requests.length - 1], ok = true) {
  return Promise.resolve(act(() => {
    request.resolve({
      ok,
      json: () => Promise.resolve({ 'total_services': total }),
    } as Response);
    return Promise.resolve();
  }));
}

function unmountCounter() {
  return Promise.resolve(act(() => {
    root?.unmount();
    root = null;
  }));
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  frames = new Map();
  requests = [];
  now = 0;
  nextFrame = 0;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    nextFrame += 1;
    frames.set(nextFrame, callback);
    return nextFrame;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
    frames.delete(id);
  });
  globalThis.fetch = jest.fn((resource, options) => new Promise<Response>((resolve, reject) => {
    requests.push({ resolve, reject, resource, signal: options?.signal });
  }));
});

afterEach(() => unmountCounter().then(() => {
  container.remove();
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
}));

test('animates the local catalog total during a Strict Mode effect replay', () =>
  renderCounter(true)
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => {
      expect(container.textContent).toBe(INITIAL_TOTAL.toLocaleString());
    }));

test('finishes an updated count when statistics arrive during the initial animation', () =>
  renderCounter()
    .then(() => frameAt(ANIMATION_DURATION / 2))
    .then(() => {
      expect(Number(container.textContent)).toBeGreaterThan(0);
      return resolveStats(UPDATED_TOTAL);
    })
    .then(() => frameAt(ANIMATION_DURATION * 2))
    .then(() => {
      expect(container.textContent).toBe(UPDATED_TOTAL.toLocaleString());
    }));

test('updates a count after the initial animation has finished', () =>
  renderCounter()
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => resolveStats(String(UPDATED_TOTAL)))
    .then(() => frameAt(ANIMATION_DURATION * 2))
    .then(() => {
      expect(container.textContent).toBe(UPDATED_TOTAL.toLocaleString());
    }));

test('ignores the response from an aborted Strict Mode request', () =>
  renderCounter(true)
    .then(() => {
      expect(requests).toHaveLength(2);
      expect(requests[0].signal?.aborted).toBe(true);
      expect(requests[1].resource).toBe('/data/serviceStats.json');
      return resolveStats(UPDATED_TOTAL, requests[1]);
    })
    .then(() => resolveStats(STALE_TOTAL, requests[0]))
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => {
      expect(container.textContent).toBe(UPDATED_TOTAL.toLocaleString());
    }));

test.each([0, -1, Infinity, NaN, FRACTIONAL_TOTAL, 'unavailable', true])(
  'retains the local count for invalid statistics: %s',
  total => renderCounter()
    .then(() => resolveStats(total))
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => {
      expect(container.textContent).toBe(INITIAL_TOTAL.toLocaleString());
    }),
);

test('retains the local count when the statistics request fails', () =>
  renderCounter()
    .then(() => Promise.resolve(act(() => {
      requests[0].reject(new Error('network unavailable'));
      return Promise.resolve();
    })))
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => {
      expect(container.textContent).toBe(INITIAL_TOTAL.toLocaleString());
    }));

test('retains the local count for a non-success HTTP response', () =>
  renderCounter()
    .then(() => resolveStats(UPDATED_TOTAL, requests[0], false))
    .then(() => frameAt(ANIMATION_DURATION))
    .then(() => {
      expect(container.textContent).toBe(INITIAL_TOTAL.toLocaleString());
    }));

test('aborts pending statistics and cancels the scheduled animation on unmount', () =>
  renderCounter()
    .then(() => unmountCounter())
    .then(() => {
      expect(requests[0].signal?.aborted).toBe(true);
      expect(frames.size).toBe(0);
      return resolveStats(UPDATED_TOTAL);
    })
    .then(() => {
      expect(frames.size).toBe(0);
      expect(container.textContent).toBe('');
    }));
