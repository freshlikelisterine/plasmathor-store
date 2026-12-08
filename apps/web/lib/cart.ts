"use client";

import { useSyncExternalStore } from "react";

// The cart lives in the browser (localStorage) until there are accounts and orders: a list of product handles
// with a quantity. Names, prices and photos come from the catalogue on every render, so they are never stale.
// Every open tab stays in step through the storage event.

export type CartLine = { handle: string; qty: number };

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
        ? [{ handle: l.handle, qty: Math.min(l.qty, MAX_QTY) }]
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

export function addToCart(handle: string, qty = 1) {
  load();
  const found = lines.find((l) => l.handle === handle);
  write(
    found
      ? lines.map((l) => (l === found ? { ...l, qty: Math.min(l.qty + qty, MAX_QTY) } : l))
      : [...lines, { handle, qty: Math.min(qty, MAX_QTY) }]
  );
}

export function setQty(handle: string, qty: number) {
  load();
  if (qty < 1) return removeFromCart(handle);
  write(lines.map((l) => (l.handle === handle ? { ...l, qty: Math.min(qty, MAX_QTY) } : l)));
}

export function removeFromCart(handle: string) {
  load();
  write(lines.filter((l) => l.handle !== handle));
}

// After an order has gone through.
export function clearCart() {
  write(EMPTY);
}
