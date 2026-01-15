import React from 'react';
import { Issue } from '@/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, MessageSquare, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
interface IssueCardProps {
    issue: Issue;
}
export function IssueCard({ issue }: IssueCardProps) {
    const handleOpenInEditor = () => {
        // Phase 2 implementation will handle actual editor opening
        toast.success(`Opening editor for string ${issue.stringId}...`);
    };
    return (
        <Card className="flex flex-col h-full border-border/50 shadow-soft hover:shadow-md transition-shadow duration-200 group">
            <CardHeader className="p-4 pb-2 space-y-0">
                <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="font-normal bg-secondary/30">
                        {issue.projectName}
                    </Badge>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                        <Badge variant={issue.status === 'resolved' ? 'default' : 'secondary'} className={cn("h-5 px-1.5", issue.status === 'resolved' && "bg-green-600 hover:bg-green-700")}>
                            {issue.status === 'resolved' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
                            {issue.status}
                        </Badge>
                    </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}</span>
                    <span className="mx-1">•</span>
                    <span className="font-mono text-[10px] bg-muted px-1 rounded">{issue.languageId}</span>
                </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 flex-grow space-y-4">
                {/* Source Context */}
                <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Source</p>
                    <div className="p-2 bg-muted/30 rounded-md border border-border/50 text-xs font-mono text-foreground/90 break-words">
                        {issue.sourceText}
                    </div>
                </div>
                {/* AI Comment */}
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                        <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <MessageSquare className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        </div>
                        <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">AI Insight</p>
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed pl-7">
                        {issue.text}
                    </div>
                </div>
            </CardContent>
            <CardFooter className="p-3 bg-secondary/20 border-t flex justify-between items-center">
                <span className="text-[10px] text-muted-foreground font-mono">#{issue.id}</span>
                <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-8 text-xs hover:bg-white dark:hover:bg-zinc-800 hover:shadow-sm transition-all"
                    onClick={handleOpenInEditor}
                >
                    Open in Editor
                    <ExternalLink className="w-3 h-3 ml-2 opacity-50" />
                </Button>
            </CardFooter>
        </Card>
    );
}