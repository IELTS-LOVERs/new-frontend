import { create } from "zustand"

interface LessonUiState {
  activeSegmentId: string | null
  activeBlankKey: string | null
  activeCardId: string | null
  setActiveSegment: (segmentId: string | null) => void
  setActiveBlank: (blankKey: string | null) => void
  setActiveCard: (cardId: string | null) => void
  resetLessonUi: () => void
}

export const useLessonUiStore = create<LessonUiState>((set) => ({
  activeSegmentId: null,
  activeBlankKey: null,
  activeCardId: null,
  setActiveSegment: (segmentId) => set({ activeSegmentId: segmentId }),
  setActiveBlank: (blankKey) => set({ activeBlankKey: blankKey }),
  setActiveCard: (cardId) => set({ activeCardId: cardId }),
  resetLessonUi: () =>
    set({
      activeSegmentId: null,
      activeBlankKey: null,
      activeCardId: null,
    }),
}))
