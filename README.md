# Real-Time Collaborative Code Editor (React + Monaco + Yjs + Docker)

A real-time collaborative code editor built with **React**, **Monaco Editor**, **Yjs (CRDT)**, **Socket.IO**, and **Express**, containerized with a **multi-stage Docker build** and **successfully deployed on an AWS server** so the backend serves the compiled frontend and handles WebSocket synchronization from a single origin.

---

## Project Overview

1. **Username Join Flow**: Users enter a username (or join via `?username=<name>` in the URL) before entering the workspace.
2. **Real-Time Collaborative Editing**: Edits in the Monaco Editor are synchronized across all connected clients using a shared `Y.Doc` (`Y.Text`) bound via `y-monaco` and synced through `y-socket.io`.
3. **Live Active Users Sidebar**: Connected participants are tracked using Yjs **Awareness** (`provider.awareness`) and displayed in the sidebar, with cleanup on tab close (`beforeunload`).
4. **Unified Production Container**: A multi-stage `dockerfile` builds the Vite React app in a builder image and copies the generated `dist/` bundle into the Express backend's `public/` folder, serving both static assets and Socket.IO on port `3000`.

---

## Project Structure

```text
AWS-Docker/
├── Backend/
│   ├── public/             # Built frontend static assets served by Express
│   ├── package.json        # Express, Socket.IO, y-socket.io dependencies
│   └── server.js           # Express static server, YSocketIO setup, /health endpoint
├── Frontend/
│   ├── src/
│   │   ├── App/
│   │   │   ├── App.jsx     # Join UI, Awareness user list, Monaco + Yjs binding
│   │   │   └── App.css     # Tailwind CSS entry
│   │   └── main.jsx        # React StrictMode root
│   ├── vite.config.js      # Vite + React + Tailwind + monaco-editor alias config
│   └── package.json        # React, Vite, Monaco, Yjs, Tailwind dependencies
├── dockerfile              # Multi-stage Docker build (frontend-builder -> backend)
├── .dockerignore           # Excludes .env and node_modules from Docker context
└── .gitignore              # Excludes node_modules, dist, .env, and logs from Git
```

---

## Technologies Used

### Frontend
- **React (`19.3.1`)** & **Vite (`8.4.0`)** — Component UI and fast ESM build tooling
- **Tailwind CSS (`4.3.5`)** via `@tailwindcss/vite` — Utility-first styling
- **Monaco Editor** (`@monaco-editor/react` `4.7.0`, `monaco-editor` `0.58.0`) — VS Code's browser code editor
- **Yjs (`13.6.33`)** — Conflict-free Replicated Data Type (CRDT) engine for shared document state
- **y-monaco (`0.1.6`)** — Binds `Y.Text` and Yjs Awareness selections to Monaco's `ITextModel`
- **y-socket.io (`1.1.3`)** — Socket.IO provider for Yjs document & awareness sync

### Backend
- **Node.js (`node:22-alpine`)** — Container runtime
- **Express (`5.3.0`)** — Serves built frontend static files (`public/`) and `/health` check endpoint
- **Socket.IO (`4.8.4`)** & **y-socket.io (`1.1.3`)** — Real-time WebSocket transport and server-side Yjs room synchronization

### DevOps, Containerization & Cloud
- **Docker** — Multi-stage build (`frontend-builder` stage + lightweight Node runtime stage)
- **AWS** — Successfully deployed the containerized application on an AWS server

---

## Running the Project

### Option 1: Using Docker (Recommended)
Build and run the combined frontend + backend container:

```bash
docker build -f dockerfile -t aws-docker-editor .
docker run -p 3000:3000 aws-docker-editor
```

Then open `http://localhost:3000` in two browser tabs, join with different usernames, and edit simultaneously.

### Option 2: Running Locally
1. **Build the frontend into `Backend/public/`** (since `SocketIOProvider` connects to `"/"` on the same origin):
   ```bash
   cd Frontend
   npm install
   npm run build
   ```
   Copy `Frontend/dist/*` into `Backend/public/`.
2. **Start the backend server**:
   ```bash
   cd Backend
   npm install
   npm start
   ```
   The app and health check (`GET /health`) will be available at `http://localhost:3000`.

---

## Deployment

- Successfully containerized using the multi-stage [dockerfile](./dockerfile) and deployed on an **AWS server**, serving both the React static build and Socket.IO WebSocket connections on port `3000` with `/health` check support.

---

## What We Learned

1. **Real-Time Collaboration with CRDTs (`Yjs` + `MonacoBinding` + `Awareness`)**:
   - How `Y.Doc` and `Y.Text` automatically merge concurrent edits from multiple clients without manual conflict resolution.
   - How `y-protocols` **Awareness** propagates ephemeral presence state (such as active usernames and cursor selections) separately from persistent document content.

2. **React Lifecycle, Refs, and Rules of Hooks with Imperative Libraries**:
   - Why accessing `editorRef.current.getModel()` during render throws a `TypeError` before `<Editor />` finishes mounting asynchronously—and how storing the mounted editor in state via `onMount` solves it cleanly.
   - Why all hooks (`useEffect`, `useState`, `useMemo`) must be declared before any conditional early `return`, and why proper cleanup (`monacoBinding.destroy()`, `provider.destroy()`, and `removeEventListener`) is essential under React `StrictMode` to avoid duplicate sockets and listeners.

3. **Debugging Modern Package `exports` Maps in Vite**:
   - Newer `monaco-editor` (`0.58.0`) defines a strict `"exports"` field mapping `./*.js` to `./esm/vs/*.js`, which broke `y-monaco`'s legacy import (`monaco-editor/esm/vs/editor/editor.api.js`) with a Vite `500` error.
   - Resolved it via `resolve.alias` in `vite.config.js`, mapping the legacy subpath to `monaco-editor/editor/editor.api.js`.

4. **Multi-Stage Docker Builds, Production Serving & AWS Deployment**:
   - Splitting build-time dependencies (`Frontend` build with Vite) from the final runtime image (`Backend` serving `public/` via Express) using `FROM ... AS frontend-builder` and `COPY --from=frontend-builder` keeps the final container small and self-contained.
   - Using `.dockerignore` prevents local `node_modules` and `.env` files from bloating or leaking into the Docker build context, and exposing a `/health` endpoint with single-origin Socket.IO (`"/"`) enabled smooth deployment on an **AWS server**.
