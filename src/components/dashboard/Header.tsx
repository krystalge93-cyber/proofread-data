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
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Filter, UserCircle, Settings, Check, Calendar as CalendarIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isSameDay } from 'date-fns';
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
    const handleProjectToggle = (projectId: number) => {
        const current = filters.projectIds;
        const next = current.includes(projectId)
            ? current.filter(id => id !== projectId)
            : [...current, projectId];
        setFilter('projectIds', next);
    };
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                {/* Brand */}
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
                        <span className="text-white font-bold text-lg">P</span>
                    </div>
                    <span className="font-display font-bold text-xl hidden sm:inline-block">Proofread Data</span>
                </div>
                {/* Filters */}
                <div className="flex items-center gap-2 md:gap-4 overflow-x-auto no-scrollbar py-2">
                    {/* Agent Indicator */}
                    {config.agentUser ? (
                        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-full border text-xs font-medium text-muted-foreground whitespace-nowrap">
                            <UserCircle className="w-4 h-4" />
                            Tracking: <span className="text-foreground">{config.agentUser.username}</span>
                        </div>
                    ) : null}
                    <div className="h-6 w-px bg-border hidden md:block" />
                    {/* Projects Filter */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="h-9 gap-2 text-xs">
                                <Filter className="w-3.5 h-3.5" />
                                {filters.projectIds.length === 0
                                    ? "All Projects"
                                    : `${filters.projectIds.length} Selected`}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 max-h-[300px] overflow-y-auto">
                            <DropdownMenuLabel>Filter Projects</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuCheckboxItem
                                checked={filters.projectIds.length === 0}
                                onCheckedChange={() => setFilter('projectIds', [])}
                            >
                                All Projects
                            </DropdownMenuCheckboxItem>
                            <DropdownMenuSeparator />
                            {projects.map((project) => (
                                <DropdownMenuCheckboxItem
                                    key={project.id}
                                    checked={filters.projectIds.includes(project.id)}
                                    onCheckedChange={() => handleProjectToggle(project.id)}
                                >
                                    {project.name}
                                </DropdownMenuCheckboxItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {/* Language Filter */}
                    <Select
                        value={filters.languageId || "all"}
                        onValueChange={(val) => setFilter('languageId', val === "all" ? null : val)}
                    >
                        <SelectTrigger className="w-[130px] h-9 text-xs">
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Languages</SelectItem>
                            {languages.map(lang => (
                                <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {/* Date Range Filter */}
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                className={cn(
                                    "h-9 w-[200px] justify-start text-left font-normal text-xs",
                                    !filters.dateRange && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                                {filters.dateRange?.from ? (
                                    filters.dateRange.to ? (
                                        isSameDay(filters.dateRange.from, filters.dateRange.to) ? (
                                            format(filters.dateRange.from, "LLL dd, y")
                                        ) : (
                                            <>
                                                {format(filters.dateRange.from, "LLL dd")} -{" "}
                                                {format(filters.dateRange.to, "LLL dd")}
                                            </>
                                        )
                                    ) : (
                                        format(filters.dateRange.from, "LLL dd, y")
                                    )
                                ) : (
                                    <span>Pick dates</span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={filters.dateRange?.from}
                                selected={filters.dateRange}
                                onSelect={(val) => setFilter('dateRange', val)}
                                numberOfMonths={2}
                            />
                            {filters.dateRange && (
                                <div className="p-2 border-t">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full text-xs h-8"
                                        onClick={() => setFilter('dateRange', undefined)}
                                    >
                                        <X className="w-3.5 h-3.5 mr-2" />
                                        Clear Dates
                                    </Button>
                                </div>
                            )}
                        </PopoverContent>
                    </Popover>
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