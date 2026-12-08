import { create } from 'zustand';

export type AnalyticsRange = 'today' | '7d' | '30d' | 'custom';
export type StoreLeaderboardSort = 'most' | 'least' | 'fastest';
type CustomRange = Readonly<{ from: string; to: string }>;

interface FiltersState {
  analyticsRange: AnalyticsRange;
  customRange: CustomRange | null;
  selectedStoreId: string | null;
  selectedChannel: string;
  setAnalyticsRange: (range: Exclude<AnalyticsRange, 'custom'>) => void;
  applyCustomRange: (range: CustomRange) => void;
  setSelectedStoreId: (storeId: string | null) => void;
  setSelectedChannel: (channel: string) => void;
  storeSearch: string;
  storeSort: StoreLeaderboardSort;
  setStoreSearch: (storeSearch: string) => void;
  setStoreSort: (storeSort: StoreLeaderboardSort) => void;
  resetAnalyticsFilters: () => void;
  resetLeaderboardFilters: () => void;
  resetFilters: () => void;
}

const analyticsDefaults = {
  analyticsRange: '30d' as const,
  customRange: null,
  selectedChannel: 'all',
};

const leaderboardDefaults = { storeSearch: '', storeSort: 'most' as const };

export const useFiltersStore = create<FiltersState>(set => ({
  ...analyticsDefaults,
  ...leaderboardDefaults,
  selectedStoreId: null,
  setAnalyticsRange: analyticsRange => set({ analyticsRange }),
  applyCustomRange: customRange =>
    set({ analyticsRange: 'custom', customRange }),
  setSelectedStoreId: selectedStoreId => set({ selectedStoreId }),
  setSelectedChannel: selectedChannel => set({ selectedChannel }),
  setStoreSearch: storeSearch => set({ storeSearch }),
  setStoreSort: storeSort => set({ storeSort }),
  resetAnalyticsFilters: () => set(analyticsDefaults),
  resetLeaderboardFilters: () =>
    set({ ...analyticsDefaults, ...leaderboardDefaults }),
  resetFilters: () =>
    set({
      ...analyticsDefaults,
      ...leaderboardDefaults,
      selectedStoreId: null,
    }),
}));
