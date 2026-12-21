"use client";

import { useSyncExternalStore } from "react";

// The cart lives in the browser (localStorage) until there are accounts and orders: a list of product handles
// with a quantity, and the options picked for it (size, plasma) when it has any. Names, prices and photos come from the catalogue on every render, so they are never stale.
// Every open tab stays in step through the storage event.

export type CartLine = { handle: string; qty: number; picks?: Record<string, string> };

// The same product with other options is another line.
export function lineKey(l: { handle: string; picks?: Record<string, string> }): string {
  const picks = Object.entries(l.picks ?? {}).sort(([a], [b]) => (a < b ? -1 : 1));
  return [l.handle, ...picks.map(([k, v]) => `${k}=${v}`)].join("|");
}

function readPicks(value: unknown): { picks?: Record<string, string> } {
  if (!value || typeof value !== "object") return {};
  const entries = Object.entries(value).filter(([, v]) => typeof v === "string");
  return entries.length ? { picks: Object.fromEntries(entries) } : {};
}

const KEY = "plasmathor-cart";
export const MAX_QTY = 99;
const EMPTY: CartLine[] = [];

let lines: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(value)) return EMPTY;
    return value.flatMap((l) =>
      l && typeof l.handle === "string" && Number.isInteger(l.qty) && l.qty > 0
        ? [{ handle: l.handle, qty: Math.min(l.qty, MAX_QTY), ...readPicks(l.picks) }]
        : []
    );
  } catch {
    return EMPTY;
  }
}

function load() {
  if (loaded) return;
  loaded = true;
  lines = read();
}

function emit() {
  listeners.forEach((l) => l());
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the cart still works until the page is closed.
  }
  emit();
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY) return;
  lines = read();
  emit();
}

function subscribe(listener: () => void) {
  load();
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return lines;
}

// The server and the first render see an empty cart; the saved one appears right after.
export function useCartLines(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function addToCart(handle: string, qty = 1, picks?: Record<string, string>) {
  load();
  const key = lineKey({ handle, picks });
  const found = lines.find((l) => lineKey(l) === key);
  write(
    found
      ? lines.map((l) => (l === found ? { ...l, qty: Math.min(l.qty + qty, MAX_QTY) } : l))
      : [...lines, { handle, qty: Math.min(qty, MAX_QTY), ...(picks ? { picks } : {}) }]
  );
}

export function setQty(key: string, qty: number) {
  load();
  if (qty < 1) return removeFromCart(key);
  write(lines.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(qty, MAX_QTY) } : l)));
}

export function removeFromCart(key: string) {
  load();
  write(lines.filter((l) => lineKey(l) !== key));
}

// After an order has gone through.
export function clearCart() {
  write(EMPTY);
}
