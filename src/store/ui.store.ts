import {create} from 'zustand';

/**
 * Client-only UI state. Keep server data in TanStack Query.
 * Do not store tokens, API payloads, or subscription authority here.
 */
interface UiState {
  isGlobalLoadingVisible: boolean;
  setGlobalLoadingVisible: (visible: boolean) => void;
}

export const useUiStore = create<UiState>(set => ({
  isGlobalLoadingVisible: false,
  setGlobalLoadingVisible: visible => set({isGlobalLoadingVisible: visible}),
}));
