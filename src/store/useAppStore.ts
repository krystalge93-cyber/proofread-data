import { create } from 'zustand';
import { AppConfig, DashboardFilters, Issue, Project, UserProfile } from '@/types';
interface AppState {
    // Config Slice
    config: AppConfig;
    setConfig: (config: Partial<AppConfig>) => void;
    // Data Slice
    projects: Project[];
    setProjects: (projects: Project[]) => void;
    issues: Issue[];
    setIssues: (issues: Issue[]) => void;
    addIssues: (issues: Issue[]) => void;
    // UI Slice
    filters: DashboardFilters;
    setFilter: (key: keyof DashboardFilters, value: any) => void;
    isLoadingConfig: boolean;
    setLoadingConfig: (loading: boolean) => void;
    isLoadingData: boolean;
    setLoadingData: (loading: boolean) => void;
}
export const useAppStore = create<AppState>((set) => ({
    // Config
    config: {
        agentId: null,
        agentUser: null
    },
    setConfig: (newConfig) => set((state) => ({ config: { ...state.config, ...newConfig } })),
    // Data
    projects: [],
    setProjects: (projects) => set({ projects }),
    issues: [],
    setIssues: (issues) => set({ issues }),
    addIssues: (newIssues) => set((state) => ({ issues: [...state.issues, ...newIssues] })),
    // UI
    filters: {
        projectIds: [],
        languageId: null,
        dateFrom: null,
        dateTo: null
    },
    setFilter: (key, value) => set((state) => ({ 
        filters: { ...state.filters, [key]: value } 
    })),
    isLoadingConfig: true,
    setLoadingConfig: (loading) => set({ isLoadingConfig: loading }),
    isLoadingData: false,
    setLoadingData: (loading) => set({ isLoadingData: loading })
}));