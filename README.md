# Blog Auth — Full-Stack Blog Platform

Starter workspace for a React + Vite frontend and Express backend.

## Prerequisites
- Node.js (LTS) and npm
- PostgreSQL (we will configure this in a later step)

## Setup

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend
Open a second terminal:
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Backend health check: http://localhost:5000/api/health

## Current status
This is a starter scaffold. Authentication, database integration, blog CRUD, comments,
and profiles will be added in later stages.
