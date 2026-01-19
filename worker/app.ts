import * as crowdinModule from '@crowdin/app-project-module';
import type { AssetsConfig, FileStore, Cron, ClientConfig, CrowdinAppUtilities } from '@crowdin/app-project-module/out/types';
import type { D1StorageConfig } from '@crowdin/app-project-module/out/storage/d1';
import { EditorMode } from '@crowdin/app-project-module/out/types';
import type { Request, Response } from 'express';
export function createApp({
    app,
    clientId,
    clientSecret,
    assetsConfig,
    d1Config,
    fileStore,
    cron
}: {
    app: ReturnType<typeof crowdinModule.express>;
    clientId: string;
    clientSecret: string;
    assetsConfig: AssetsConfig;
    d1Config: D1StorageConfig;
    fileStore: FileStore;
    cron: Cron;
}) {
    const configuration: ClientConfig = {
        name: "Proofread Data",
        identifier: "proofread-data",
        description: "A centralized dashboard aggregating AI Proofreader comments across all Crowdin projects with filtering and deep-linking capabilities.",
        clientId,
        clientSecret,
        disableLogsFormatter: true,
        assetsConfig,
        d1Config,
        fileStore,
        cron,
        imagePath: '/logo.svg',
        assetsPath: '/assets',
        scopes: [
            crowdinModule.Scope.PROJECTS,
            crowdinModule.Scope.USERS,
            crowdinModule.Scope.TRANSLATIONS,
            crowdinModule.Scope.SOURCE_FILES_AND_STRINGS,
        ],
        editorRightPanel: {
            fileName: 'index.html',
            uiPath: '/',
            modes: [EditorMode.COMFORTABLE, EditorMode.SIDE_BY_SIDE],
            supportsMultipleStrings: true
        }
    };
    const crowdinApp = crowdinModule.addCrowdinEndpoints(app, configuration) as CrowdinAppUtilities;
    // API: Search Users
    app.get('/api/user/search', async (req: Request, res: Response) => {
        try {
            const jwt = req.query.jwt as string;
            const search = req.query.search as string || '';
            if (!jwt) return res.status(400).json({ error: 'JWT required' });
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection || !connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const response = await connection.client.usersApi.listUsers(undefined, search, undefined, 20);
            res.json({
                data: response.data.map((u: any) => ({
                    id: u.data.id,
                    username: u.data.username,
                    fullName: u.data.fullName,
                    avatarUrl: u.data.avatarUrl
                }))
            });
        } catch (error: any) {
            if (error?.message?.includes('jwt expired')) {
                return res.status(401).json({ error: 'JWT expired' });
            }
            console.error('User search error:', error);
            res.status(500).json({ error: 'Failed to search users' });
        }
    });
    // API: List Projects
    app.get('/api/projects', async (req: Request, res: Response) => {
        try {
            const jwt = req.query.jwt as string;
            if (!jwt) return res.status(400).json({ error: 'JWT required' });
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection || !connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const response = await connection.client.projectsGroupsApi.withFetchAll().listProjects();
            res.json({
                data: response.data.map((p: any) => ({
                    id: p.data.id,
                    name: p.data.name,
                    identifier: p.data.identifier,
                    sourceLanguageId: p.data.sourceLanguageId,
                    targetLanguageIds: p.data.targetLanguageIds
                }))
            });
        } catch (error: any) {
            if (error?.message?.includes('jwt expired')) {
                return res.status(401).json({ error: 'JWT expired' });
            }
            console.error('Projects fetch error:', error);
            res.status(500).json({ error: 'Failed to fetch projects' });
        }
    });
    // API: Get Settings (AI Agent ID)
    app.get('/api/settings', async (req: Request, res: Response) => {
        try {
            const jwt = req.query.jwt as string;
            if (!jwt) return res.status(400).json({ error: 'JWT required' });
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection || !connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const organizationId = connection.context.jwtPayload.context.organization_id;
            const key = `org_${organizationId}_proofread_data_config`;
            const data = await crowdinApp.getMetadata(key);
            res.json({ data: data || null });
        } catch (error: any) {
            if (error?.message?.includes('jwt expired')) {
                return res.status(401).json({ error: 'JWT expired' });
            }
            console.error('Get settings error:', error);
            res.status(500).json({ error: 'Failed to fetch settings' });
        }
    });
    // API: Save Settings
    app.post('/api/settings', async (req: Request, res: Response) => {
        try {
            const jwt = req.query.jwt as string;
            const { agentId, agentUser } = req.body;
            if (!jwt) return res.status(400).json({ error: 'JWT required' });
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection || !connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const organizationId = connection.context.jwtPayload.context.organization_id;
            const key = `org_${organizationId}_proofread_data_config`;
            const data = { agentId, agentUser, updatedAt: new Date().toISOString() };
            await crowdinApp.saveMetadata(key, data, connection.context.crowdinId);
            res.json({ success: true, data });
        } catch (error: any) {
            if (error?.message?.includes('jwt expired')) {
                return res.status(401).json({ error: 'JWT expired' });
            }
            console.error('Save settings error:', error);
            res.status(500).json({ error: 'Failed to save settings' });
        }
    });
    // API: Get Project Issues
    app.get('/api/projects/:projectId/issues', async (req: Request, res: Response) => {
        try {
            const jwt = req.query.jwt as string;
            const projectId = parseInt(req.params.projectId);
            const agentId = req.query.agentId ? parseInt(req.query.agentId as string) : null;
            if (!jwt) return res.status(400).json({ error: 'JWT required' });
            if (isNaN(projectId)) return res.status(400).json({ error: 'Invalid Project ID' });
            if (!agentId || isNaN(agentId)) return res.status(400).json({ error: 'Agent ID required and must be a number' });
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection || !connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            // Capture client to avoid TS errors about possibly undefined
            const client = connection.client;
            // Extract domain from JWT payload for deep linking
            const jwtPayload = (connection.context as any).jwtPayload || {};
            const organizationDomain = jwtPayload.domain || 
                                     (jwtPayload.context && jwtPayload.context.domain) || 
                                     'crowdin.com';
            // Fetch all comments for the project
            // Include 'string' to get the source text details, crucial for filtering orphans
            const commentsResponse = await client.stringCommentsApi.withFetchAll()
                .listStringComments(projectId, { limit: 500, include: 'string' } as any);
            console.log(`[Issues] Project ${projectId}: Found ${commentsResponse.data.length} total comments`);
            // Fetch project info
            const projectResponse = await client.projectsGroupsApi.getProject(projectId);
            const projectData = projectResponse.data;
            // Filter logic
            const filteredIssues = commentsResponse.data
                .filter((item: any) => {
                    const comment = item.data;
                    // Check primitive userId first, fallback to user object if needed
                    const commentUserId = comment.userId || (comment.user && comment.user.id);
                    if (commentUserId !== agentId) return false;
                    // Exclude comments without associated string data (orphaned comments)
                    if (!comment.string) return false;
                    // Exclude soft-deleted comments if the property is present
                    if ((comment as any).deletedAt) return false;
                    return true;
                });
            // Fetch language details
            const uniqueLangIds = [...new Set(filteredIssues.map((i: any) => i.data.languageId))] as string[];
            const langMap = new Map<string, string>();
            await Promise.all(uniqueLangIds.map(async (langId) => {
                try {
                    const langRes = await client.languagesApi.getLanguage(langId);
                    langMap.set(langId, langRes.data.locale);
                } catch (e) {
                    langMap.set(langId, langId);
                }
            }));
            const issues = filteredIssues.map((item: any) => {
                    const comment = item.data;
                    // String object existence is guaranteed by filter above
                    const sourceText = comment.string.text;
                    const fileId = comment.string.fileId;
                    const stringIdentifier = comment.string.identifier || String(comment.stringId);
                    return {
                        id: comment.id,
                        projectId: projectData.id,
                        projectIdentifier: projectData.identifier,
                        projectName: projectData.name,
                        sourceLanguageId: projectData.sourceLanguageId,
                        organizationDomain,
                        fileId: fileId,
                        stringId: comment.stringId,
                        key: stringIdentifier,
                        text: comment.text,
                        sourceText: sourceText,
                        targetText: null,
                        languageId: langMap.get(comment.languageId) || comment.languageId,
                        createdAt: comment.createdAt,
                        status: comment.issueStatus,
                        type: comment.type,
                        issueType: comment.issueType
                    };
                });
            console.log(`[Issues] Project ${projectId}: Returning ${issues.length} matching issues`);
            res.json({ data: issues });
        } catch (error: any) {
            if (error?.message?.includes('jwt expired')) {
                return res.status(401).json({ error: 'JWT expired' });
            }
            console.error(`Issues fetch error for project ${req.params.projectId}:`, error);
            res.status(500).json({ error: 'Failed to fetch issues' });
        }
    });
    return crowdinApp;
}