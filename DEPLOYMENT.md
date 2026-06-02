# Deployment Guide for Saktiform Dashboard

This guide covers the steps to install, build, and deploy the Saktiform Dashboard application.

## Prerequisites

- **Node.js**: Recommended version 18+ (verified with `node -v`)
- **Package Manager**: [pnpm](https://pnpm.io/) is used in this project.
  - Install via npm: `npm install -g pnpm`

## 1. Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd dashboard
pnpm install
```

## 2. Environment Variables

This project uses environment variables. Ensure you have a `.env` file in the root directory.
You can create one based on `.env.example` if available, or define the necessary variables required by the application.

## 3. Development

To run the application locally in development mode:

```bash
pnpm dev
```

The application will be available at `http://localhost:5173` (or the port shown in the terminal).

## 4. Production Build

To create a production-ready build:

```bash
pnpm build
```

This command runs type checking (`vue-tsc`) and builds the application using Vite.
The output files will be generated in the `dist/` directory.

### Preview Production Build

To preview the production build locally:

```bash
pnpm preview
```

## 5. Deployment

The content of the `dist/` directory is static and can be deployed to any static site hosting service or web server.

### Option A: Static Web Server (Nginx, Apache)

1.  Run `pnpm build`.
2.  Upload the contents of the `dist/` folder to your web server's public root (e.g., `/var/www/html`).
3.  **Important**: Configure your server to handle Single Page Application (SPA) routing by redirecting all 404 requests to `index.html`.

**Nginx Example:**

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

### Option B: Cloud Providers (Vercel, Netlify)

**Vercel:**

1.  Import the project from Git.
2.  Vercel should automatically detect Vite.
3.  **Build Command:** `pnpm build`
4.  **Output Directory:** `dist`
5.  **Install Command:** `pnpm install`

**Netlify:**

1.  Import the project from Git.
2.  **Build Command:** `pnpm build`
3.  **Publish Directory:** `dist`
