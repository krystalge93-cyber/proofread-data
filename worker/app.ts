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
        name: "ProofPulse - AI Insights",
        identifier: "proof-pulse-dashboard",
        description: "AI Proofreader Insights Dashboard",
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
            const response = await connection.client.projectsGroupsApi.withFetchAll().listProjects();
            res.json({
                data: response.data.map((p: any) => ({
                    id: p.data.id,
                    name: p.data.name,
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
            const organizationId = connection.context.jwtPayload.context.organization_id;
            // We use organization-level metadata
            const key = `org_${organizationId}_proof_pulse_config`;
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
            const organizationId = connection.context.jwtPayload.context.organization_id;
            const key = `org_${organizationId}_proof_pulse_config`;
            const data = { agentId, agentUser, updatedAt: new Date().toISOString() };
            await crowdinApp.saveMetadata(key, data, connection.context.crowdinId);
            res.json({ success: true, data });
        } catch (error) {
            console.error('Save settings error:', error);
            res.status(500).json({ error: 'Failed to save settings' });
        }
    });
    return crowdinApp;
}