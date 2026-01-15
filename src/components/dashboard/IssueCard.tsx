import React from 'react';
import { Issue } from '@/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, MessageSquare, AlertCircle, CheckCircle2, Clock, Info } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
interface IssueCardProps {
    issue: Issue;
}
export function IssueCard({ issue }: IssueCardProps) {
    const handleOpenInEditor = () => {
        // Construct Crowdin Editor URL
        // Format: https://{organizationDomain}/editor/{projectIdentifier}/{file_id}/{language_id}#{string_id}
        if (!issue.projectIdentifier || !issue.organizationDomain) {
            console.warn('Missing project identifier or organization domain for deep link');
            return;
        }
        const url = `https://${issue.organizationDomain}/editor/${issue.projectIdentifier}/${issue.fileId}/${issue.languageId}#${issue.stringId}`;
        window.open(url, '_blank');
    };
    return (
        <Card className="flex flex-col h-full border-border/50 shadow-soft hover:shadow-md transition-shadow duration-200 group">
            <CardHeader className="p-4 pb-2 space-y-0">
                <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="font-normal bg-secondary/30">
                        {issue.projectName || issue.projectId}
                    </Badge>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                        {issue.type === 'issue' ? (
                            <Badge 
                                variant={issue.status === 'resolved' ? 'default' : 'secondary'} 
                                className={cn(
                                    "h-5 px-1.5", 
                                    issue.status === 'resolved' 
                                        ? "bg-green-600 hover:bg-green-700 border-green-600 text-white" 
                                        : "bg-amber-100 hover:bg-amber-200 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800"
                                )}
                            >
                                {issue.status === 'resolved' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
                                {issue.status || 'Issue'}
                            </Badge>
                        ) : (
                            <Badge variant="secondary" className="h-5 px-1.5 bg-blue-100/50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                                <MessageSquare className="w-3 h-3 mr-1" />
                                Comment
                            </Badge>
                        )}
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
                    <div className="p-2 bg-muted/30 rounded-md border border-border/50 text-xs font-mono text-foreground/90 break-words whitespace-pre-wrap">
                        {issue.sourceText || issue.key}
                    </div>
                </div>
                {/* AI Comment */}
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                        <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <MessageSquare className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        </div>
                        <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                            {issue.type === 'issue' ? 'Issue' : 'Comment'}
                        </p>
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed pl-7 whitespace-pre-wrap">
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