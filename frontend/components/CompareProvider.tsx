'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';

const KEY = 'compare_ids';
const MAX = 3;
const EMPTY_IDS: number[] = [];
const subscribers = new Set<() => void>();
let idsSnapshot: number[] | null = null;

function readStoredIds(): number[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) && saved.every(Number.isInteger) ? saved.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function getIdsSnapshot(): number[] {
  if (typeof window === 'undefined') return EMPTY_IDS;
  idsSnapshot ??= readStoredIds();
  return idsSnapshot;
}

function getServerIdsSnapshot(): number[] {
  return EMPTY_IDS;
}

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber());
}

function handleStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return;
  idsSnapshot = readStoredIds();
  notifySubscribers();
}

function subscribe(subscriber: () => void) {
  subscribers.add(subscriber);
  if (subscribers.size === 1) window.addEventListener('storage', handleStorage);

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0) window.removeEventListener('storage', handleStorage);
  };
}

type CompareContext = {
  ids: number[];
  full: boolean;
  has: (id: number) => boolean;
  toggle: (id: number) => void;
  remove: (id: number) => void;
  clear: () => void;
};

const Ctx = createContext<CompareContext | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const ids = useSyncExternalStore(subscribe, getIdsSnapshot, getServerIdsSnapshot);

  const save = (next: number[]) => {
    idsSnapshot = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage can be unavailable in private mode
    }
    notifySubscribers();
  };

  const value: CompareContext = {
    ids,
    full: ids.length >= MAX,
    has: (id) => ids.includes(id),
    toggle: (id) => {
      if (ids.includes(id)) save(ids.filter((x) => x !== id));
      else if (ids.length < MAX) save([...ids, id]);
    },
    remove: (id) => save(ids.filter((x) => x !== id)),
    clear: () => save([]),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCompare() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
