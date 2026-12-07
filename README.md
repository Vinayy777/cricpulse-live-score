# CricPulse — Real-Time Cricket Live Scoring & League Management Platform

CricPulse is a full-stack real-time cricket scoring and tournament administration platform built with **ASP.NET Core (.NET 9)**, **SignalR**, **Microsoft SQL Server**, and **Next.js 16 (React 19 + TypeScript)**.

## Key Features

- **Real-Time Live Scoring (SignalR):** Instant ball-by-ball scorecard and commentary broadcasts using SignalR match groups (`/hubs/scoring`).
- **Match & Official Management:** Create matches with configurable overs, toss decisions, squads, and optional umpire assignments (1st, 2nd, and 3rd/TV Umpire).
- **League Administration Consoles:** Manage tournaments, teams, players, venues, and umpires (`/admin/*`).
- **Role-Based Access Control (RBAC):** Server-enforced JWT authorization across `SuperAdmin`, `Admin`, `Scorer`, `Umpire`, and `Fan` roles.
- **Authentication:** Supports Email/Password authentication (BCrypt password hashing) and Google Sign-In (`id_token` verification).
- **Multi-Theme Responsive UI:** Supports `Dark`, `Light`, `Turf`, and `Royal` themes with responsive desktop and mobile navigation drawers.
- **Diagnostics & Health Checks:** Built-in API and SQL Server health endpoints (`/api/health`, `/api/health/db`) and daily rotating file logs (`/api/logs`).

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16.3, React 19, TypeScript, Tailwind CSS v4, `@microsoft/signalr`, `lucide-react` |
| **Backend** | ASP.NET Core Web API (.NET 9), SignalR, JWT Bearer Auth, BCrypt.Net |
| **Database** | Microsoft SQL Server (`Microsoft.Data.SqlClient`) |

## Project Structure

```text
├── backend/
│   └── CricketScoring.Api/
│       ├── Controllers/      # REST API & Auth endpoints
│       ├── Hubs/             # SignalR ScoringHub (/hubs/scoring)
│       ├── Models/           # Domain models & DTOs
│       ├── Services/         # CricketService, SqlDataRepository, LicenseService, FileLogger
│       └── Program.cs        # DI, JWT, CORS, SignalR & health pipeline
└── frontend/
    ├── app/                  # Next.js App Router pages (matches, tournaments, admin, auth)
    ├── components/           # Navbar, LiveScoreWidget, ScoreCard, AuthModal, ThemeSwitcher
    ├── context/              # AuthContext, ThemeContext, ToastContext
    ├── lib/                  # API client (api.ts) & SignalR manager (signalr.ts)
    └── types/                # TypeScript interfaces
```

## Local Setup

### 1. Backend (ASP.NET Core .NET 9)

1. Navigate to `backend/CricketScoring.Api/`.
2. Copy or update `appsettings.json` into `appsettings.Development.json` (gitignored) with your SQL Server connection string, JWT secret, and Google OAuth credentials:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=CricketScoringDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=true;"
     },
     "Jwt": {
       "Secret": "YOUR_JWT_SECRET_AT_LEAST_32_CHARS",
       "Issuer": "CricPulseApi",
       "ExpiryDays": "30"
     },
     "Google": {
       "ClientId": "YOUR_GOOGLE_CLIENT_ID",
       "ClientSecret": "YOUR_GOOGLE_CLIENT_SECRET"
     },
     "SuperAdmin": {
       "SeedEmail": "your-admin@example.com"
     }
   }
   ```
3. Run the API:
   ```bash
   dotnet run
   ```
   The API starts on `http://localhost:5000` (check `/api/health` and `/api/health/db`).

### 2. Frontend (Next.js 16)

1. Navigate to `frontend/`.
2. Copy `.env.example` to `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   NEXT_PUBLIC_HUB_URL=http://localhost:5000/hubs/scoring
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
   ```
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
   *(For production: `npm run build && npm run start` runs on port `3005`.)*

## Docker Compose Deployment

Run the entire stack (`SQL Server 2022`, `.NET 9 API`, `Next.js 16`, and `Nginx` reverse proxy with WebSocket support) with one command:

1. Copy `.env.docker.example` to `.env` and fill in your credentials.
2. Build and start all services:
   ```bash
   docker compose up -d --build
   ```
3. Access the app at `http://localhost:8080` (configurable via `APP_PORT`).

## CI/CD Pipeline (GitHub Actions)

The workflow in `.github/workflows/deploy.yml` runs automatically on every push/PR to `main`:
- **CI (`build-and-verify`):** Restores and builds `.NET 9`, installs and builds `Next.js 16`, and validates `docker-compose.yml` + Docker image builds.
- **CD (`deploy`):** When `ENABLE_AUTO_DEPLOY=true` (repository variable) and SSH secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`) are configured, automatically deploys updates to the Ubuntu VPS via Docker Compose.
