import type { ThemeId } from "@/config/themes";
import { DEFAULT_THEME } from "@/config/themes";

export type Step = "capture" | "review" | "result";

/** Jumlah foto per sesi. */
export const SHOT_COUNT = 4;

export type BoothState = {
  step: Step;
  shots: (ImageBitmap | null)[];
  /** Slot yang sedang difoto. */
  activeSlot: number;
  /** true: setelah 1 foto kembali ke review. */
  retakeOnly: boolean;
  timer: 3 | 5;
  mirror: boolean;
  theme: ThemeId;
  /** Mode potret: tiap foto ditekan dulu, tidak jalan sendiri. */
  portrait: boolean;
  /** Dinaikkan saat sesi dibatalkan, penanda CaptureScreen harus mulai ulang. */
  round: number;
};

export type BoothAction =
  | { type: "captured"; shot: ImageBitmap }
  | { type: "retake"; index: number }
  | { type: "retakeAll" }
  | { type: "toResult" }
  | { type: "newSession" }
  | { type: "cancel" }
  | { type: "setTimer"; timer: 3 | 5 }
  | { type: "setMirror"; mirror: boolean }
  | { type: "setTheme"; theme: ThemeId }
  | { type: "setPortrait"; portrait: boolean };

function emptyShots(): (ImageBitmap | null)[] {
  return Array.from({ length: SHOT_COUNT }, () => null);
}

export function createInitialState(): BoothState {
  return {
    step: "capture",
    shots: emptyShots(),
    activeSlot: 0,
    retakeOnly: false,
    timer: 3,
    mirror: true,
    theme: DEFAULT_THEME,
    portrait: false,
    round: 0,
  };
}

export function boothReducer(
  state: BoothState,
  action: BoothAction,
): BoothState {
  switch (action.type) {
    case "captured": {
      const shots = [...state.shots];
      shots[state.activeSlot] = action.shot;

      if (state.retakeOnly) {
        return { ...state, shots, step: "review", retakeOnly: false };
      }

      const next = shots.findIndex((shot) => shot === null);
      return next === -1
        ? { ...state, shots, step: "review" }
        : { ...state, shots, activeSlot: next };
    }

    case "retake":
      return {
        ...state,
        step: "capture",
        activeSlot: Math.min(Math.max(action.index, 0), SHOT_COUNT - 1),
        retakeOnly: true,
      };

    case "retakeAll":
      return {
        ...state,
        step: "capture",
        shots: emptyShots(),
        activeSlot: 0,
        retakeOnly: false,
      };

    case "toResult":
      return { ...state, step: "result" };

    case "newSession":
      return {
        ...state,
        step: "capture",
        shots: emptyShots(),
        activeSlot: 0,
        retakeOnly: false,
        round: state.round + 1,
      };

    case "cancel":
      return {
        ...state,
        step: "capture",
        shots: emptyShots(),
        activeSlot: 0,
        retakeOnly: false,
        round: state.round + 1,
      };

    case "setTimer":
      return { ...state, timer: action.timer };

    case "setMirror":
      return { ...state, mirror: action.mirror };

    case "setTheme":
      return { ...state, theme: action.theme };

    case "setPortrait":
      return { ...state, portrait: action.portrait };

    default:
      return state;
  }
}
