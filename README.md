# Opencom

A self-hosted, open-source alternative to Discord and Teamspeak. Communities run their own servers, and users connect to them through the Opencom client. Each server is independent with its own database, users, roles, channels, and permissions -- the client simply manages which servers you're connected to.

## Architecture

```
+-------------+          +----------------+
|  Client DB  |          |   Server DB    |
| (MongoDB)   |          |   (MongoDB)    |
+------+------+          +-------+--------+
       |                         |
+------+------+          +-------+--------+
|   Client    | -------> |    Server      |
| (Next.js)   |  REST +  | (Express.js)   |
|             |  WS      |                |
+------+------+          +----------------+
       |
+------+------+
| "Dashboard" |
| Chat UI     |
+-------------+
```

- **Client** -- Next.js app with its own MongoDB. Handles client-level user accounts (NextAuth v5), stores which servers you're connected to, and proxies auth requests to remote servers.
- **Server** -- Express.js app with its own MongoDB. Handles community data: channels, messages, roles, members, bans, and permissions. Exposes a REST API + Socket.IO for real-time chat.
- **Two separate databases** -- the client DB holds client users and connected server tokens. Each community server has its own DB with its own users, messages, etc.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Client | Next.js 16, React 19, TypeScript 5, Tailwind CSS v4 |
| Client Auth | NextAuth v5 (JWT sessions, email OTP, OAuth) |
| Client DB | MongoDB (via `mongodb` driver) |
| Server | Express 5, TypeScript, Mongoose 8 |
| Server Auth | JWT (jsonwebtoken + bcryptjs) |
| Server DB | MongoDB (via Mongoose) |
| Real-time | Socket.IO (server) + socket.io-client (client) |
| UI | shadcn/ui, @hugeicons/react, sonner (toasts) |
| Monorepo | pnpm workspaces |
| Dev Infra | Docker Compose (MongoDB, Meilisearch) |

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm
- Docker (for MongoDB)

### 1. Clone and install

```bash
git clone <repo-url>
cd opencom
pnpm install
```

### 2. Start MongoDB

```bash
docker compose up -d mongodb
```

This starts MongoDB on `localhost:27017` with credentials `root`/`password`.

### 3. Configure environment variables

**Client** -- copy `client/.env.example` to `client/.env` and fill in:

```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
MONGODB_URI=mongodb://root:password@localhost:27017/opencom?authSource=admin
```

**Server** -- copy `server/.env.example` to `server/.env` and fill in:

```
PORT=4000
MONGODB_URI=mongodb://root:password@localhost:27017/opencom-server?authSource=admin
JWT_SECRET=<generate with: openssl rand -base64 32>
```

### 4. Run development servers

```bash
pnpm dev
```

This starts both client (port 3000) and server (port 4000) in parallel.

Or run them individually:

```bash
pnpm dev:client   # Next.js on :3000
pnpm dev:server   # Express on :4000
```

## Server Backend

The Express server (`server/src/`) is a fully-featured community server with the following components:

### Models (`server/src/models/`)

| Model | Description |
|-------|-------------|
| `server-config` | Singleton config: server name, description, icon, registration/login toggles, owner ID |
| `user` | Server-level user: username, email, hashed password, avatar, roles |
| `role` | Custom roles: name, color, position (hierarchy), permissions array, default flag |
| `category` | Channel grouping: name, position |
| `channel` | Text channel: name, topic, category, position, per-role permission overrides |
| `message` | Chat message: channel, author, content, timestamps, edit tracking |
| `ban` | Ban record: user, reason, banned-by |

### Permission System (`server/src/permissions.ts`)

11 granular permissions:

- `ADMINISTRATOR` -- grants all permissions
- `MANAGE_SERVER` -- edit server settings
- `MANAGE_CHANNELS` -- create/edit/delete channels and categories
- `MANAGE_ROLES` -- create/edit/delete roles
- `MANAGE_MEMBERS` -- assign roles to members
- `KICK_MEMBERS` -- remove members from server
- `BAN_MEMBERS` -- ban/unban members
- `SEND_MESSAGES` -- send messages in channels
- `READ_MESSAGES` -- read messages in channels
- `MANAGE_MESSAGES` -- delete other users' messages
- `VIEW_CHANNELS` -- see channels in the channel list

Permission resolution:

1. Merge all permissions from the user's roles
2. If `ADMINISTRATOR` is present, grant everything
3. Apply channel-level overrides (per-role allow/deny lists)
4. Server owner bypasses all checks

### Auth (`server/src/middleware/auth.ts`, `server/src/routes/auth.ts`)

- JWT-based authentication with 30-day expiry
- `POST /api/auth/register` -- create account (if registration enabled), assign default role, return JWT. First registered user becomes server owner.
- `POST /api/auth/login` -- verify credentials, return JWT
- `GET /api/server/info` -- public endpoint returning server name, description, icon, and registration/login status (used by the client to probe servers)
- Ban checking on every authenticated request

### API Routes (`server/src/routes/`)

All routes (except `/api/server/info`) require JWT authentication.

| Route | Methods | Description |
|-------|---------|-------------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Login |
| `/api/server/info` | GET | Public server info |
| `/api/server/settings` | GET, PATCH | Server configuration (requires MANAGE_SERVER) |
| `/api/channels` | GET, POST, PATCH, DELETE | Channel CRUD (requires MANAGE_CHANNELS for mutations) |
| `/api/channels/:channelId/messages` | GET, POST, PATCH, DELETE | Messages with cursor-based pagination |
| `/api/roles` | GET, POST, PATCH, DELETE | Role CRUD (requires MANAGE_ROLES) |
| `/api/members` | GET, PATCH (roles), DELETE (kick) | Member management |
| `/api/bans` | GET, POST, DELETE | Ban management (requires BAN_MEMBERS) |
| `/api/categories` | GET, POST, PATCH, DELETE | Category CRUD (requires MANAGE_CHANNELS) |

### WebSocket (`server/src/socket.ts`)

Socket.IO server attached to the HTTP server:

- **Authentication** -- JWT verified on connection handshake
- **Channel rooms** -- `join_channel` / `leave_channel` events
- **Messages** -- `send_message` saves to DB and broadcasts `new_message` to channel room
- **Typing** -- `typing_start` / `typing_stop` broadcast to channel room
- **Presence** -- tracks online users, broadcasts join/leave with online count

### Auto-initialization

On first start, the server automatically creates:

- A default `ServerConfig` document with registration and login enabled
- A default `Member` role with basic permissions (send/read messages, view channels)
- A `#general` channel

## Client

The Next.js client (`client/`) provides the user-facing dashboard.

### Client-Level Auth

Uses NextAuth v5 with:

- Email OTP login (default)
- Email + password login
- OAuth providers (Google, Discord, GitHub, Twitter -- configure via env vars)
- JWT sessions
- MongoDB adapter for user storage

### Connected Servers (`client/lib/servers.ts`)

The client maintains a `connected_servers` MongoDB collection that stores:

- Which servers the user is connected to
- The server URL, name, icon
- The server-level username
- An encrypted JWT for authenticating with each server

A single user can connect to the same server multiple times with different accounts.

### Client API Routes (`client/app/api/servers/`)

| Route | Method | Description |
|-------|--------|-------------|
| `/api/servers` | GET | List connected servers |
| `/api/servers` | POST | Save a new server connection |
| `/api/servers/:id` | GET | Get server with token |
| `/api/servers/:id` | DELETE | Disconnect from a server |
| `/api/servers/probe` | POST | Probe a remote server's `/api/server/info` |
| `/api/servers/auth` | POST | Proxy login/register to a remote server |

### UI Components

#### Shell Rail (`components/shell/shell-rail.tsx`)

The leftmost sidebar. Shows:

- App logo at top
- Vertical list of connected server icons (Discord-style, with active indicator pill)
- "+" button (dashed circle) to add a new server
- User avatar at bottom (opens account settings dropdown)

#### Add Server Modal (`components/servers/add-server-modal.tsx`)

Multi-step modal:

1. **Enter domain** -- type a server URL (e.g. `opencomserver.skxv.dev`), client probes the server
2. **Login / Register** -- tabbed form for logging into or registering on the server. On success, the server is added to the rail and becomes active.

#### Shell Sidebar (`components/shell/shell-sidebar.tsx`)

The inner sidebar, shown when a server is active:

- **Server dropdown** at top -- server name with chevron, opens menu with: Server Settings, Create Channel, Create Category, Leave Server
- **Channel list** below -- channels grouped by categories, `#` prefix, click to switch active channel
- **Create Channel / Create Category dialogs** -- inline dialogs triggered from the dropdown

#### Chat Area (`components/chat/chat-area.tsx`)

The main content area when a channel is selected:

- Channel header with name, topic, and connection status
- Scrollable message list with author avatars, usernames, timestamps
- Message grouping (consecutive messages from the same author within 5 minutes)
- Real-time messages via Socket.IO
- Typing indicator ("User is typing...")
- Message input with send-on-Enter

#### WebSocket Hook (`hooks/use-server-socket.ts`)

Client-side Socket.IO integration:

- Connects to the active server with JWT auth
- Auto-disconnects on server switch
- Exposes: `sendMessage()`, `joinChannel()`, `leaveChannel()`, `startTyping()`, `stopTyping()`
- Event listeners: `onMessage()`, `onTyping()`, `onPresence()`

### Server Provider (`components/providers/server-provider.tsx`)

React context managing:

- `servers` -- list of connected servers
- `activeServer` -- currently selected server (with JWT)
- `activeChannel` -- currently selected channel
- `channels` / `categories` -- fetched from the active server
- `switchServer()`, `addServer()`, `removeServer()`, `setActiveChannel()`, `refreshChannels()`

### Settings Modal (`components/settings/`)

Dual-scope settings modal:

**Account scope** (user's client-level settings):

- Account -- avatar, name, email
- Appearance -- theme settings
- Connections -- linked accounts
- Notifications -- notification preferences

**Server scope** (remote server administration, opened from server dropdown):

- General -- server name, description, toggle registration/login
- Channels -- list/edit/delete channels
- Roles -- create/edit/delete roles with permission toggle grid
- Members -- searchable member list, kick
- Bans -- view banned users, unban

## Project Structure

```
opencom/
  package.json              # pnpm workspace root
  docker-compose.yml        # MongoDB + Meilisearch
  client/                   # Next.js client (@opencom/client)
    app/
      (auth)/               # Login, register, forgot password
      (dashboard)/
        (home)/
          layout.tsx        # Shell + Sidebar + ChatArea
          page.tsx          # Entry point (renders nothing, chat handles UI)
      api/
        servers/            # Server list, probe, auth proxy
        auth/               # NextAuth routes
    components/
      chat/                 # ChatArea, Message, MessageInput
      providers/
        server-provider.tsx # Server state management
      servers/
        add-server-modal.tsx
      settings/
        settings-context.tsx
        settings-modal.tsx
        pages/              # Account + server settings pages
      shell/
        shell.tsx           # Root shell with providers
        shell-rail.tsx      # Server icon rail
        shell-sidebar.tsx   # Channel sidebar
        shell-content.tsx   # Main content wrapper
    hooks/
      use-server-socket.ts  # Socket.IO client hook
    lib/
      auth.ts               # NextAuth config
      mongodb.ts            # MongoDB client
      servers.ts            # Connected servers CRUD
    config.ts               # Site config (Opencom branding)
  server/                   # Express server (@opencom/server)
    src/
      index.ts              # Entry point, HTTP server, Socket.IO, init
      config.ts             # Environment config
      permissions.ts        # Permission constants + resolution
      socket.ts             # Socket.IO setup
      middleware/
        auth.ts             # JWT auth + permission middleware
      models/               # Mongoose models (7 models)
      routes/               # API routes (10 route files)
```

## Running Multiple Servers Locally

To test connecting to multiple servers from the client, you can run additional Express server instances on different ports with different databases. Set different `PORT` and `MONGODB_URI` values for each.

## License

TBD
