export function createCoilStage(
  canvas: HTMLCanvasElement,
  options?: {
    reduceMotion?: boolean;
    frame?: number;
    lite?: boolean;
    onFirstFrame?: () => void;
    onAccent?: (hex: string) => void;
    onGiveUp?: () => void;
  }
): { setActive(on: boolean): void; dispose(): void };
