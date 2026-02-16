import { create } from "zustand";

type AuthMode = "login" | "signup";

type UIState = {
  authModalOpen: boolean;
  authMode: AuthMode;
  openAuth: (mode: AuthMode) => void;
  closeAuth: () => void;
  toggleAuthMode: () => void;
};

export const useUIStore = create<UIState>((set) => ({
  authModalOpen: false,
  authMode: "login",
  openAuth: (mode) => set({ authModalOpen: true, authMode: mode }),
  closeAuth: () => set({ authModalOpen: false }),
  toggleAuthMode: () =>
    set((state) => ({
      authMode: state.authMode === "login" ? "signup" : "login",
    })),
}));

export type { AuthMode };
