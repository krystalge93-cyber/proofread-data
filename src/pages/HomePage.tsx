import React, { useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Header } from '@/components/dashboard/Header';
import { IssueCard } from '@/components/dashboard/IssueCard';
import { useAppStore } from '@/store/useAppStore';
import { MOCK_ISSUES } from '@/lib/mockData';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { api } from '@/lib/apiClient';
import { UserProfile } from '@/types';
export function HomePage() {
    const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
    const [isSearchingUsers, setIsSearchingUsers] = React.useState(false);
    const [userSearchResults, setUserSearchResults] = React.useState<UserProfile[]>([]);
    // Store
    const config = useAppStore(s => s.config);
    const setConfig = useAppStore(s => s.setConfig);
    const issues = useAppStore(s => s.issues);
    const setIssues = useAppStore(s => s.setIssues);
    const filters = useAppStore(s => s.filters);
    const isLoadingConfig = useAppStore(s => s.isLoadingConfig);
    const setLoadingConfig = useAppStore(s => s.setLoadingConfig);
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
                    // No config found, prompt user
                    setIsSettingsOpen(true);
                }
                // 2. Fetch Projects (Mock for now or real if available)
                const projectsRes = await api<{ data: any }>('/api/projects');
                useAppStore.getState().setProjects(projectsRes.data || []);
                // 3. Load Mock Issues for Phase 1 Demo
                // In Phase 2, this will be real API calls based on projects
                setIssues(MOCK_ISSUES);
            } catch (error) {
                console.error('Init failed', error);
                toast.error('Failed to initialize application');
            } finally {
                setLoadingConfig(false);
            }
        };
        init();
    }, []);
    // Filter Logic
    const filteredIssues = React.useMemo(() => {
        return issues.filter(issue => {
            if (filters.languageId && issue.languageId !== filters.languageId) return false;
            return true;
        });
    }, [issues, filters]);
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
                    <p className="text-muted-foreground animate-pulse">Initializing ProofPulse...</p>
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
                    {config.agentId && filteredIssues.length === 0 && (
                        <div className="text-center py-20">
                            <p className="text-muted-foreground">No issues found matching your filters.</p>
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