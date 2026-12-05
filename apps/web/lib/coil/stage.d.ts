export function createCoilStage(
  canvas: HTMLCanvasElement,
  options?: { reduceMotion?: boolean; frame?: number; onFirstFrame?: () => void; onAccent?: (hex: string) => void }
): { setActive(on: boolean): void; dispose(): void };
