import { create } from "zustand"

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "ieltslovers-sidebar-collapsed"

function persistSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, JSON.stringify(collapsed))
  } catch (err) {
    console.warn("Không thể lưu trạng thái thu gọn thanh điều hướng", err)
  }
}

interface SidebarState {
  isCollapsed: boolean
  toggleSidebar: () => void
  setCollapsed: (collapsed: boolean) => void
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void
  openCommandPalette: () => void
  toggleCommandPalette: () => void
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isCollapsed: false,
  toggleSidebar: () =>
    set((state) => {
      const next = !state.isCollapsed
      persistSidebarCollapsed(next)
      return { isCollapsed: next }
    }),
  setCollapsed: (collapsed) => {
    persistSidebarCollapsed(collapsed)
    set({ isCollapsed: collapsed })
  },
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  openCommandPalette: () => set({ commandPaletteOpen: true }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
}))
