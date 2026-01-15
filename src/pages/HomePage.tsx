import React, { useEffect, useCallback } from 'react';
import { Header } from '@/components/dashboard/Header';
import { IssueCard } from '@/components/dashboard/IssueCard';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Search, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { api } from '@/lib/apiClient';
import { UserProfile, Issue, Project } from '@/types';
import { isWithinInterval } from 'date-fns';
import { cn } from '@/lib/utils';
export function HomePage() {
    const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
    const [isSearchingUsers, setIsSearchingUsers] = React.useState(false);
    const [userSearchResults, setUserSearchResults] = React.useState<UserProfile[]>([]);
    // Store Selectors
    const config = useAppStore(s => s.config);
    const setConfig = useAppStore(s => s.setConfig);
    const projects = useAppStore(s => s.projects);
    const setProjects = useAppStore(s => s.setProjects);
    const issues = useAppStore(s => s.issues);
    const setIssues = useAppStore(s => s.setIssues);
    const filters = useAppStore(s => s.filters);
    const setFilter = useAppStore(s => s.setFilter);
    const isLoadingConfig = useAppStore(s => s.isLoadingConfig);
    const setLoadingConfig = useAppStore(s => s.setLoadingConfig);
    const isLoadingData = useAppStore(s => s.isLoadingData);
    const setLoadingData = useAppStore(s => s.setLoadingData);
    // Initial Load
    useEffect(() => {
        const init = async () => {
            try {
                // 1. Fetch Config
                const configRes = await api<{ data: any }>('/api/settings');
                if (configRes.data) {
                    setConfig({
                        agentId: configRes.data.agentId,
                        agentUser: configRes.data.agentUser
                    });
                } else {
                    setIsSettingsOpen(true);
                }
                // 2. Fetch Projects
                const projectsRes = await api<{ data: Project[] }>('/api/projects');
                setProjects(projectsRes.data || []);
            } catch (error) {
                console.error('Init failed', error);
                toast.error('Failed to initialize application');
            } finally {
                setLoadingConfig(false);
            }
        };
        init();
    }, [setConfig, setProjects, setLoadingConfig, setIsSettingsOpen]);
    // Fetch Issues Logic
    const fetchIssues = useCallback(async () => {
        if (!config.agentId || projects.length === 0) return;
        setLoadingData(true);
        try {
            // Determine which projects to fetch based on filter, or all if no filter
            const targetProjects = filters.projectIds.length > 0
                ? projects.filter(p => filters.projectIds.includes(p.id))
                : projects;
            const allIssues: Issue[] = [];
            // Fetch issues for each project
            const promises = targetProjects.map(p =>
                api<{ data: Issue[] }>(`/api/projects/${p.id}/issues?agentId=${config.agentId}`)
                    .then(res => res.data)
                    .catch(err => {
                        console.error(`Failed to fetch for project ${p.id}`, err);
                        return [];
                    })
            );
            const results = await Promise.all(promises);
            results.forEach(arr => allIssues.push(...arr));
            // Sort by date desc
            allIssues.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setIssues(allIssues);
        } catch (e) {
            console.error(e);
            toast.error('Failed to refresh issues');
        } finally {
            setLoadingData(false);
        }
    }, [config.agentId, projects, filters.projectIds, setIssues, setLoadingData]);
    // Trigger fetch on agent or project filter change
    useEffect(() => {
        if (!isLoadingConfig) {
            fetchIssues();
        }
    }, [fetchIssues, isLoadingConfig]);
    // Client-side Filter Logic (Language and Date)
    const filteredIssues = React.useMemo(() => {
        return issues.filter(issue => {
            // Language Filter
            if (filters.languageId && issue.languageId !== filters.languageId) return false;
            // Date Range Filter
            if (filters.dateRange?.from) {
                const issueDate = new Date(issue.createdAt);
                const start = filters.dateRange.from;
                const end = filters.dateRange.to || filters.dateRange.from;
                // Simple comparison to handle "single day" or range
                // Ensure end is end of day
                const endDate = new Date(end);
                endDate.setHours(23, 59, 59, 999);
                const startDate = new Date(start);
                startDate.setHours(0, 0, 0, 0);
                if (!isWithinInterval(issueDate, { start: startDate, end: endDate })) {
                    return false;
                }
            }
            return true;
        });
    }, [issues, filters.languageId, filters.dateRange]);
    // Helper to clear filters
    const clearFilters = () => {
        setFilter('projectIds', []);
        setFilter('languageId', null);
        setFilter('dateRange', undefined);
    };
    const hasFilters = filters.projectIds.length > 0 || filters.languageId !== null || filters.dateRange !== undefined;
    // Handle User Search
    const handleSearchUsers = async (query: string) => {
        if (query.length < 3) return;
        setIsSearchingUsers(true);
        try {
            const res = await api<{ data: UserProfile[] }>(`/api/user/search?search=${query}`);
            setUserSearchResults(res.data);
        } catch (e) {
            toast.error('Failed to search users');
        } finally {
            setIsSearchingUsers(false);
        }
    };
    const handleSaveAgent = async (userId: string) => {
        const user = userSearchResults.find(u => u.id.toString() === userId);
        if (!user) return;
        try {
            await api('/api/settings', {
                method: 'POST',
                body: JSON.stringify({ agentId: user.id, agentUser: user })
            });
            setConfig({ agentId: user.id, agentUser: user });
            setIsSettingsOpen(false);
            toast.success('AI Agent updated');
        } catch (e) {
            toast.error('Failed to save settings');
        }
    };
    if (isLoadingConfig) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-muted-foreground animate-pulse">Initializing Proofread Data...</p>
                </div>
            </div>
        );
    }
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Toaster richColors position="top-right" />
            <Header onOpenSettings={() => setIsSettingsOpen(true)} />
            <main className="flex-grow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {!config.agentId && (
                        <div className="text-center py-20">
                            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Search className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h2 className="text-2xl font-bold mb-2">Select an AI Agent</h2>
                            <p className="text-muted-foreground max-w-md mx-auto mb-8">
                                To begin tracking insights, please select the Crowdin user account that acts as your AI Proofreader.
                            </p>
                            <Button onClick={() => setIsSettingsOpen(true)}>
                                Configure Agent
                            </Button>
                        </div>
                    )}
                    {config.agentId && !isLoadingData && (
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-medium text-muted-foreground">
                                    Found {filteredIssues.length} items
                                </h3>
                                {hasFilters && (
                                    <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 text-xs px-2 text-muted-foreground hover:text-foreground">
                                        <X className="w-3 h-3 mr-1" />
                                        Clear Filters
                                    </Button>
                                )}
                            </div>
                            <Button variant="ghost" size="sm" onClick={fetchIssues} disabled={isLoadingData}>
                                <RefreshCw className={cn("w-3.5 h-3.5 mr-2", isLoadingData && "animate-spin")} />
                                Refresh
                            </Button>
                        </div>
                    )}
                    {config.agentId && isLoadingData && issues.length === 0 && (
                        <div className="flex justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    )}
                    {config.agentId && !isLoadingData && filteredIssues.length === 0 && (
                        <div className="text-center py-20 bg-muted/10 rounded-xl border border-dashed">
                             <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Search className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-lg font-medium mb-2">No Results Found</h3>
                            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                                No comments or issues were found for the selected AI Agent in the filtered projects.
                            </p>
                            <div className="flex justify-center gap-3">
                                <Button variant="outline" onClick={fetchIssues}>
                                    Try Again
                                </Button>
                                {hasFilters && (
                                    <Button variant="ghost" onClick={clearFilters}>
                                        Clear All Filters
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                    {config.agentId && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredIssues.map(issue => (
                                <IssueCard key={issue.id} issue={issue} />
                            ))}
                        </div>
                    )}
                </div>
            </main>
            {/* Settings Modal */}
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Configure AI Agent</DialogTitle>
                        <DialogDescription>
                            Select the user account that posts automated proofreading comments.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Search User</label>
                            <Select onValueChange={handleSaveAgent}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a user..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <div className="p-2">
                                        <input
                                            className="w-full px-2 py-1 text-sm border rounded bg-background"
                                            placeholder="Type name (min 3 chars)..."
                                            onChange={(e) => handleSearchUsers(e.target.value)}
                                            onKeyDown={(e) => e.stopPropagation()}
                                        />
                                    </div>
                                    {isSearchingUsers && (
                                        <div className="p-2 text-center text-xs text-muted-foreground">Searching...</div>
                                    )}
                                    {userSearchResults.map(u => (
                                        <SelectItem key={u.id} value={u.id.toString()}>
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 rounded-full bg-secondary overflow-hidden">
                                                    {u.avatarUrl && <img src={u.avatarUrl} alt={u.username} />}
                                                </div>
                                                <span>{u.fullName || u.username}</span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>Cancel</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}