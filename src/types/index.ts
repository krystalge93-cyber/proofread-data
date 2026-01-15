export interface UserProfile {
    id: number;
    username: string;
    fullName: string;
    avatarUrl: string;
}
export interface Project {
    id: number;
    name: string;
    identifier: string;
    sourceLanguageId: string;
    targetLanguageIds: string[];
}
export interface Issue {
    id: number; // Comment ID
    projectId: number;
    projectIdentifier?: string; // Needed for deep linking
    organizationDomain?: string;
    fileId: number;
    stringId: number;
    key: string; // Identifier or key
    text: string; // The comment text (the issue)
    sourceText: string;
    targetText: string | null; // The translation being commented on (if available)
    languageId: string;
    sourceLanguageId: string;
    createdAt: string;
    // UI Helpers
    projectName?: string;
    status?: string; // relaxed to string to allow 'resolved', 'unresolved', or others
    type: 'issue' | 'comment';
    issueType?: 'general_question' | 'translation_mistake' | 'context_request' | 'source_mistake';
}
export interface DateRange {
    from: Date;
    to?: Date;
}
export interface DashboardFilters {
    projectIds: number[]; // Empty means all
    languageId: string | null;
    dateRange: DateRange | undefined;
}
export interface AppConfig {
    agentId: number | null;
    agentUser: UserProfile | null;
}