"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

// Lets the colour swatches show another colour's photo in the big photo while they are pointed at.
type Preview = { photo: string | null; setPhoto: (photo: string | null) => void };

const PreviewContext = createContext<Preview>({ photo: null, setPhoto: () => {} });

export function PreviewProvider({ children }: { children: ReactNode }) {
  const [photo, setPhoto] = useState<string | null>(null);
  return <PreviewContext.Provider value={{ photo, setPhoto }}>{children}</PreviewContext.Provider>;
}

export function usePreview() {
  return useContext(PreviewContext);
}
