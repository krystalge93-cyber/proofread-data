import React from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Filter, UserCircle, Settings } from 'lucide-react';
import { toast } from 'sonner';
interface HeaderProps {
    onOpenSettings: () => void;
}
export function Header({ onOpenSettings }: HeaderProps) {
    const config = useAppStore(s => s.config);
    const projects = useAppStore(s => s.projects);
    const filters = useAppStore(s => s.filters);
    const setFilter = useAppStore(s => s.setFilter);
    // Derive available languages from projects
    const languages = React.useMemo(() => {
        const langs = new Set<string>();
        projects.forEach(p => p.targetLanguageIds.forEach(l => langs.add(l)));
        return Array.from(langs).sort();
    }, [projects]);
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                {/* Brand */}
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
                        <span className="text-white font-bold text-lg">P</span>
                    </div>
                    <span className="font-display font-bold text-xl hidden sm:inline-block">ProofPulse</span>
                </div>
                {/* Filters */}
                <div className="flex items-center gap-2 md:gap-4">
                    {config.agentUser ? (
                        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-full border text-xs font-medium text-muted-foreground">
                            <UserCircle className="w-4 h-4" />
                            Tracking: <span className="text-foreground">{config.agentUser.username}</span>
                        </div>
                    ) : null}
                    <div className="h-6 w-px bg-border hidden md:block" />
                    <Select 
                        value={filters.languageId || "all"} 
                        onValueChange={(val) => setFilter('languageId', val === "all" ? null : val)}
                    >
                        <SelectTrigger className="w-[140px] h-9 text-xs">
                            <SelectValue placeholder="All Languages" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Languages</SelectItem>
                            {languages.map(lang => (
                                <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-9 w-9"
                        onClick={() => toast.info('Advanced filters coming in Phase 2')}
                    >
                        <Filter className="w-4 h-4" />
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-9 w-9"
                        onClick={onOpenSettings}
                    >
                        <Settings className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </header>
    );
}