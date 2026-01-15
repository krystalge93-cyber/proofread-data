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
            if (!connection.client) {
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
        } catch (error) {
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
            if (!connection.client) {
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
        } catch (error) {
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
            if (!connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const organizationId = connection.context.jwtPayload.context.organization_id;
            const key = `org_${organizationId}_proofread_data_config`;
            const data = await crowdinApp.getMetadata(key);
            res.json({ data: data || null });
        } catch (error) {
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
            if (!connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const organizationId = connection.context.jwtPayload.context.organization_id;
            const key = `org_${organizationId}_proofread_data_config`;
            const data = { agentId, agentUser, updatedAt: new Date().toISOString() };
            await crowdinApp.saveMetadata(key, data, connection.context.crowdinId);
            res.json({ success: true, data });
        } catch (error) {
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
            console.log(`[Issues] Fetching for project ${projectId}, Agent: ${agentId}`);
            const connection = await crowdinApp.establishCrowdinConnection(jwt, undefined);
            if (!connection.client) {
                return res.status(500).json({ error: 'Crowdin Client not initialized' });
            }
            const organizationDomain = connection.context.crowdinId;
            // Fetch all comments for the project using the options overload to ensure proper pagination
            // We do NOT filter by status/type here to ensure we get everything authored by the agent
            // Casting to any to ensure TS accepts the object structure even if types are strict
            const commentsResponse = await connection.client.stringCommentsApi.withFetchAll().listStringComments(projectId, { limit: 500 } as any);
            console.log(`[Issues] Project ${projectId}: Found ${commentsResponse.data.length} total comments`);
            // Need to fetch project info to get identifier and name
            const projectResponse = await connection.client.projectsGroupsApi.getProject(projectId);
            const projectData = projectResponse.data;
            // Filter by Agent ID
            const issues = commentsResponse.data
                .filter((item: any) => {
                    const comment = item.data;
                    // Check primitive userId first, fallback to user object if needed
                    const commentUserId = comment.userId || (comment.user && comment.user.id);
                    return commentUserId === agentId;
                })
                .map((item: any) => {
                    const comment = item.data;
                    // Ensure we handle potential missing string expansion gracefully
                    const sourceText = comment.string ? comment.string.text : '';
                    const fileId = comment.string ? comment.string.fileId : 0;
                    const stringIdentifier = comment.string ? (comment.string.identifier || String(comment.stringId)) : String(comment.stringId);
                    return {
                        id: comment.id,
                        projectId: comment.projectId,
                        projectIdentifier: projectData.identifier,
                        projectName: projectData.name,
                        organizationDomain,
                        fileId: fileId,
                        stringId: comment.stringId,
                        key: stringIdentifier,
                        text: comment.text,
                        sourceText: sourceText,
                        targetText: null, // Optimization: skip fetching individual translations for now
                        languageId: comment.languageId,
                        createdAt: comment.createdAt,
                        status: comment.issueStatus,
                        type: comment.type,
                        issueType: comment.issueType
                    };
                });
            console.log(`[Issues] Project ${projectId}: Returning ${issues.length} matching issues`);
            res.json({ data: issues });
        } catch (error) {
            console.error(`Issues fetch error for project ${req.params.projectId}:`, error);
            res.status(500).json({ error: 'Failed to fetch issues' });
        }
    });
    return crowdinApp;
}