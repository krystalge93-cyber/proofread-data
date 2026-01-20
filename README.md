# Proof Pulse Dashboard

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/krystalge93-cyber/proofread-data)

A modern Crowdin Application built on Cloudflare Workers and React. This project demonstrates a production-ready implementation of the Crowdin Apps SDK, featuring an Editor Right Panel module, robust backend handling, and a sleek user interface powered by Shadcn UI.

## Overview

This application is designed to integrate seamlessly with the Crowdin Editor, providing translators and proofreaders with auxiliary tools directly within their workflow. It leverages the serverless power of Cloudflare Workers for high performance and low latency, while using Cloudflare D1 (SQL database) and KV (Key-Value storage) for data persistence.

## Key Features

- **Crowdin Integration**: Pre-configured Editor Right Panel module integration using `@crowdin/app-project-module`.
- **Serverless Backend**: Built on Cloudflare Workers with Node.js compatibility enabled.
- **Modern Frontend**: React 18, Vite, and TypeScript for a fast and type-safe development experience.
- **UI Components**: Extensive library of pre-built, accessible components based on Shadcn UI and Radix Primitives.
- **Data Persistence**: Integrated Cloudflare D1 for structured data and KV for file storage.
- **Scheduled Tasks**: Built-in support for Cron Triggers to handle background jobs.
- **Styling**: Tailwind CSS with a comprehensive theme and animation system.

## Technology Stack

- **Runtime**: [Cloudflare Workers](https://workers.cloudflare.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Frontend Framework**: [React](https://reactjs.org/) & [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Shadcn UI](https://ui.shadcn.com/)
- **Database**: [Cloudflare D1](https://developers.cloudflare.com/d1/)
- **Storage**: [Cloudflare KV](https://developers.cloudflare.com/kv/)
- **SDK**: [Crowdin Apps SDK](https://github.com/crowdin/app-project-module)
- **Package Manager**: [Bun](https://bun.sh/)

## Prerequisites

Before getting started, ensure you have the following installed:

- [Bun](https://bun.sh/) (v1.0 or later)
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/) (Cloudflare CLI)
- A Cloudflare account
- A Crowdin account (for app registration)

## Setup and Installation

1. **Clone the repository**

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Configure Environment Variables**
   Create a `.dev.vars` file for local development (do not commit this file):
   ```
   CROWDIN_CLIENT_ID=your_client_id
   CROWDIN_CLIENT_SECRET=your_client_secret
   SCHEDULED_SECRET=your_scheduled_secret
   ```

4. **Prepare Cloudflare Resources**
   You need to provision the D1 database and KV namespace:
   ```bash
   # Create D1 Database
   bun x wrangler d1 create crowdin-app-db

   # Create KV Namespace
   bun x wrangler kv:namespace create KVStore
   ```
   Update `wrangler.jsonc` with the generated IDs for `database_id` and `id` (for KV).

## Development

To start the development server, which runs both the Vite frontend and the Worker backend proxy:

```bash
bun run dev
```

The application will be available at `http://localhost:3000` (or the port specified in your console).

### Project Structure

- `src/`: React frontend application.
- `worker/`: Cloudflare Worker backend logic and Crowdin app configuration.
- `src/components/ui/`: Reusable Shadcn UI components.
- `wrangler.jsonc`: Cloudflare Workers configuration.

## Deployment

You can deploy this project directly to Cloudflare Workers.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/krystalge93-cyber/proofread-data)

### Manual Deployment

To deploy the application manually using the command line:

1. **Build the project**
   This compiles both the frontend assets and the worker script.
   ```bash
   bun run build
   ```

2. **Deploy to Cloudflare**
   ```bash
   bun run deploy
   ```

   During the first deployment, you may be prompted to authenticate with Cloudflare.

3. **Set Secrets**
   Ensure your production secrets are set in Cloudflare:
   ```bash
   bun x wrangler secret put CROWDIN_CLIENT_ID
   bun x wrangler secret put CROWDIN_CLIENT_SECRET
   bun x wrangler secret put SCHEDULED_SECRET
   ```

## Cron Jobs

The application includes a cron job handler located in `worker/index.ts`. It is configured in `wrangler.jsonc` with default schedules. You can modify these triggers to run background maintenance tasks or synchronization logic.

## License

This project is licensed under the MIT License.