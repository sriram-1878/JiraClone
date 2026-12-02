# Flowboard — Project Management & Issue Tracking
**live link-https://jiraclone-1.onrender.com**
Flowboard is a full-stack Jira-inspired project management, Kanban sprint board, and engineering delivery web application built with Express, Mongoose (MongoDB Atlas), React, TypeScript, Tailwind CSS, and Chart.js.

## Features

- **Authentication & Workspaces**: JWT authentication (`HttpOnly` cookie + in-memory Bearer token), `bcryptjs` password hashing, protected API routes, and multi-workspace switching.
- **Dashboard**: Live workspace metrics (total projects, tasks, completed, pending, overdue), Chart.js progress & status visualizations, upcoming deadlines, and real-time activity feed.
- **Project Management**: Full CRUD with unique project keys (e.g. `CORE`, `DSGN`), start/deadline dates, status tracking, member assignment, and automatic task completion progress.
- **Interactive Kanban Board**: 4-column drag-and-drop workflow (`TO DO`, `IN PROGRESS`, `IN REVIEW`, `DONE`), priority & project filtering, and instant database persistence.
- **Task Management**: Search, filter by status/priority/project, sort by deadline/priority, inline status updates, labels, and task detail editor.
- **Team Management**: Add team members, view roles, inspect assigned tasks, and track individual completion rates.
- **Monthly Calendar**: Visualizes task due dates and project deadlines with Upcoming/Completed filtering and day agenda inspection.
- **Reports & Analytics**: Chart.js visualizations for project completion rates, priority distribution, workflow status, and team workload, plus CSV export.
- **Settings**: Update user profile, avatar, workspace settings, and account password.

## Project Structure

```text
server/
  config/db.ts            # MongoDB Atlas connection & fallback manager
  models/                 # Mongoose schemas (User, Workspace, Project, Task, Activity)
  controllers/            # REST API business logic
  routes/                 # Express route definitions
  middleware/auth.ts      # JWT & workspace authorization middleware
  data/store.ts           # Unified Mongoose / server-store repository
server.ts                 # Express + Vite server entry point
src/
  api/client.ts           # Typed API client
  context/AuthContext.tsx # Session & workspace state
  components/             # Sidebar Layout, Modals, Avatar, ChartCanvas
  pages/                  # Auth, Dashboard, Projects, Tasks, Board, Calendar, Team, Reports, Settings
```

## MongoDB Atlas Setup Guide

1. **Create a Cluster**:
   - Sign in at [cloud.mongodb.com](https://cloud.mongodb.com) and create a free `M0` cluster.
2. **Configure Database Access**:
   - Go to **Security → Database Access** and click **Add New Database User**.
   - Choose **Password** authentication, enter a username and strong password, and grant **Read and write to any database**.
3. **Configure Network Access**:
   - Go to **Security → Network Access** and click **Add IP Address**.
   - Add your local IP (or `0.0.0.0/0` for cloud deployments like Cloud Run / Render / Railway).
4. **Obtain Your Connection String**:
   - Go to **Database → Connect → Drivers**, copy the `mongodb+srv://...` URI, replace `<password>` with your database user password, and append `/flowboard` before `?retryWrites=true`.

## Environment Variables

Copy `.env.example` to `.env` and set your secrets:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/flowboard?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
PORT=3000
```

> **Note:** When `MONGODB_URI` is not yet configured, Flowboard automatically runs with a persistent server-side store (`data/flowboard-store.json`) so you can test the application immediately before connecting your Atlas cluster.

## Running in VS Code

1. Open the project folder in VS Code (`code .`).
2. Open the integrated terminal (`Ctrl + ~`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create `.env` from `.env.example` and add your `MONGODB_URI` and `JWT_SECRET`.
5. Start the full-stack development server:
   ```bash
   npm run dev
   ```
6. Open [http://localhost:3000](https://jiraclone-1.onrender.com) in your browser.
7. Build for production:
   ```bash
   npm run build
   npm start
   ```

## REST API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`
- **Projects**: `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id`
- **Tasks**: `GET /api/tasks`, `POST /api/tasks`, `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`
- **Team**: `GET /api/users`, `POST /api/users`
- **Dashboard & Reports**: `GET /api/dashboard/stats`, `GET /api/reports`
- **Workspaces**: `GET /api/workspaces`, `POST /api/workspaces`, `PUT /api/workspaces/current`
