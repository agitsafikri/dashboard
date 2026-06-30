# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install      # Install dependencies
pnpm dev          # Start dev server (http://localhost:5173)
pnpm build        # Type-check + production build → dist/
pnpm preview      # Preview production build locally
```

There are no test or lint scripts configured.

## Environment Variables

The `.env` file in the project root must define:

```
VITE_BASE_URL=     # Backend API base URL (must end with /)
VITE_PATH=         # App base path, e.g. "/"
VITE_OUTPUT_DIR=   # Build output directory, e.g. "./dist"
```

The WebSocket URL is derived at runtime as `VITE_BASE_URL + 'ws'`.

## Architecture

### Routing & Layouts

Routes are **file-based** via `unplugin-vue-router` + `vite-plugin-pages`. Every `.vue` file under `src/pages/` becomes a route automatically. Layouts are applied via `vite-plugin-vue-layouts` — files in `src/layouts/` wrap pages. Route guards live in [src/auth.ts](src/auth.ts):

- `requiredAuth: 1` → must be logged in
- `requiredAuth: 2` → must be logged out (e.g. login page)
- `rolePermission: ['OWNER']` → restricts by role

### Auto-Imports

**Do not manually import** the following — they are globally auto-imported by `unplugin-auto-import`:
- Vue 3 APIs (`ref`, `computed`, `watch`, `onMounted`, etc.)
- Vue Router composables (`useRouter`, `useRoute`)
- VueUse (`useHead`, `@vueuse/core`)
- Pinia (`defineStore`, `storeToRefs`)
- All stores from `src/stores/` and `src/modules/**/stores/`
- All functions from `src/functions/`
- API methods from `src/apiConfig/`

**Do not manually import** components from `src/components/` or `src/modules/**/components/` — `unplugin-vue-components` auto-registers them globally.

### Path Aliases

| Alias | Resolves to |
|---|---|
| `~/` | `src/` |
| `@/` | `src/assets/` |
| `icons` | `node_modules/vue-material-design-icons` |

### API Layer

All HTTP calls go through [src/apiConfig/method.ts](src/apiConfig/method.ts) which wraps [src/apiConfig/client.ts](src/apiConfig/client.ts). The client is an Axios instance that:
- Injects `Bearer` token from `authStore` on every request
- Clears the token on 401 responses

Usage pattern used everywhere:
```ts
getData('api_url', '/endpoint', params)
postData('api_url', '/endpoint', body)
patchData / putData / destroyData / uploadData / downloadFile
```

Always use `errorHelper(err)` in catch blocks to normalise error responses.

### State Management

Pinia stores with `pinia-plugin-persistedstate`. Auth and sidebar state are persisted to `localStorage` under keys `'auth'` and `'sidebar'`.

Key stores:
- `useAuthStore` — token, user profile, active workspace, login/logout
- `useSidebarStore` — sidebar open state, role-based menu list
- `useAlertStore` — global alert/toast

### Real-Time (WebSocket)

[src/modules/chat/utils/useWebSocket.ts](src/modules/chat/utils/useWebSocket.ts) manages a singleton STOMP-over-SockJS client. Two patterns:

- `connectGlobal(workspaceId, callback)` — subscribes to workspace-level unassigned/assigned conversation topics
- `subscribeToChat(conversationId, callback)` — subscribes to a specific chatroom topic

### Role-Based Access

Three roles: `OWNER`, `ADMIN`, `CUSTOMER_SERVICE`. Owners see all sidebar menus; admins and CS cannot access Pengaturan (Settings). Role filtering is applied in `useSidebarStore.setMenus(role)` and enforced in route guards via `to.meta.rolePermission`.

### Module Structure

Feature modules live under `src/modules/<feature>/` with a consistent internal shape:
```
components/   # Feature-specific Vue components
stores/       # Pinia stores for this feature
types.ts      # TypeScript types (where applicable)
```

Shared/generic UI components live in `src/components/common/`. The `src/functions/` directory holds pure utility functions (formatting, table helpers, etc.).

Read these documents before implementing any feature:

- docs/project-overview.md
- docs/architecture.md
- docs/business-modules.md
- docs/api-mapping.md
- docs/api-reference.md
- docs/component-inventory.md
- docs/ui-flow.md

## Coding Rules

- Reuse existing components.
- Do not duplicate API services.
- Follow existing folder structure.
- Do not introduce new state management libraries.
