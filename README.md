# 3W Social — Mini Social Media Application

A full-stack MERN social post web application inspired by the **Social** page of the TaskPlanet mobile application, built for the **3W Full Stack Internship Assignment**.

---

## Project Overview

**3W Social** allows users to create accounts, publish text and/or image posts, browse a paginated public feed, search and sort posts, like/unlike posts without duplicates, comment with attribution, and delete their own posts.

The database strictly uses **two MongoDB collections**:
1. `users` — user profile details and `bcryptjs`-hashed passwords.
2. `posts` — post content, Cloudinary image URLs, embedded `likes` (`[ObjectId]`), and embedded `comments` (`[{ user, text, createdAt }]`).

---

## Features

- **Authentication**: Signup (with optional Cloudinary profile image), login, persistent JWT session verification (`GET /api/auth/me`), protected routes, and logout.
- **Create Post**: Publish text-only, image-only, or combined text + image posts with client-side image preview and Multer + Cloudinary uploads (5 MB max, JPEG/PNG/WEBP/GIF).
- **Public Social Feed**: Server-side pagination (`GET /api/posts?page=1&limit=10`), sorting (`All Posts`, `For You`, `Most Liked`, `Most Commented`), `My Posts` filter, and debounced search.
- **Instant Interactions**: Optimistic like/unlike updates with automatic rollback on failure, duplicate-like prevention (`$addToSet` / `$pull`), expandable comments with live refresh (`GET /api/posts/:id/comments`), likes modal, and owner-only post deletion.
- **Responsive TaskPlanet-Inspired UI**: Clean white rounded cards, `#2563EB` primary blue, desktop sidebar + mobile/tablet full-width feed layout using standard CSS (no TailwindCSS).

---

## Technology Stack

- **Frontend**: React 18, Vite, React Router DOM, Axios, Lucide React, React Context API, Standard CSS
- **Backend**: Node.js, Express.js (MVC), Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, Multer, Cloudinary, CORS, `dotenv`
- **Database & Hosting**: MongoDB Atlas, Render (Backend), Vercel (Frontend)

---

## Screenshots

> Add screenshots of your running app here before final submission:
> - Login & Signup pages
> - Desktop & Mobile Social Feed (Create Post, Likes, Comments)

---

## Project Structure

```text
3W/                         # GitHub repository root (e.g. triplew-social-media-app)
├── backend/
│   ├── config/             # db.js, cloudinary.js
│   ├── controllers/        # authController.js, postController.js
│   ├── middleware/         # authMiddleware.js, errorMiddleware.js, uploadMiddleware.js
│   ├── models/             # User.js (users), Post.js (posts)
│   ├── routes/             # authRoutes.js, postRoutes.js
│   ├── utils/              # generateToken.js
│   ├── .env.example
│   ├── package.json
│   ├── postman_collection.json
│   ├── README.md
│   └── server.js
├── frontend/
│   ├── public/             # _redirects (Netlify SPA fallback)
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json         # Vercel SPA rewrite
│   ├── vite.config.js
│   └── README.md
├── .gitignore
└── README.md
```

---

## Local Installation

### 1. Clone the repository

```bash
git clone <your-public-repo-url>
cd triplew-social-media-app
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MongoDB Atlas URI, JWT_SECRET, and Cloudinary keys
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Verify VITE_API_URL=http://localhost:5000/api
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables

### `backend/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/3w_social?retryWrites=true&w=majority` |
| `JWT_SECRET` | Secret for signing JWTs | `long_random_secret_string` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173,https://your-app.vercel.app` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |

### `frontend/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend `/api` base URL | `http://localhost:5000/api` |

---

## Authentication Strategy & Security Trade-offs

Because the frontend (Vercel: `*.vercel.app`) and backend (Render: `*.onrender.com`) are deployed on **different root domains**, browsers increasingly block third-party `SameSite=None; Secure` HTTP-only cookies by default (especially Safari ITP and Chrome privacy settings) unless both apps share a custom domain or reverse proxy.

To guarantee reliable cross-origin authentication on Vercel + Render:
- The backend issues a signed **JWT** (`7d` expiry) stored client-side and attached via `Authorization: Bearer <token>`.
- Passwords are hashed with `bcryptjs` (salt rounds: 10) and excluded from queries via `select: false`.
- **Trade-off**: `localStorage` tokens are immune to CSRF and third-party cookie blocking, though they require strict XSS hygiene (no `dangerouslySetInnerHTML`, React auto-escaping, validated URLs). If you later host both apps under the same domain/proxy, migrating to `HttpOnly; Secure; SameSite=Lax` cookies is straightforward.

---

## API Documentation

Base URL: `http://localhost:5000/api`  
Envelope format:
- **Success**: `{ "success": true, "message": "...", "data": { ... } }`
- **Error**: `{ "success": false, "message": "..." }`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server health check |
| `POST` | `/auth/signup` | Public | Register user (`name`, `email`, `password`, optional `profileImage` file) |
| `POST` | `/auth/login` | Public | Login (`email`, `password`) → returns `{ token, user }` |
| `GET` | `/auth/me` | Bearer JWT | Get current authenticated user |
| `POST` | `/posts` | Bearer JWT | Create post (`text`, optional `image` file via Cloudinary) |
| `GET` | `/posts` | Optional JWT | Paginated feed (`?page=1&limit=10&sort=...&search=...&author=...`) returning `{ posts, currentPage, totalPages, totalPosts, hasNextPage }` |
| `GET` | `/posts/:id` | Optional JWT | Get a single populated post |
| `DELETE` | `/posts/:id` | Bearer JWT | Delete post (owner only) |
| `POST` | `/posts/:id/like` | Bearer JWT | Atomic toggle like/unlike (`likeCount`, `isLiked`, `likes`, `post`) |
| `POST` | `/posts/:id/comments` | Bearer JWT | Add embedded comment (`{ text }`) |
| `GET` | `/posts/:id/comments` | Optional JWT | Fetch comments populated with commenter `name` & `profileImage` |

Postman collection: [backend/postman_collection.json](./backend/postman_collection.json)

---

## Deployment Guide

1. **MongoDB Atlas**: Create an M0 cluster, create a DB user, allow `0.0.0.0/0` in Network Access, and copy the connection string.
2. **Backend (Render)**:
   - Create a **Web Service** from your GitHub repo with **Root Directory** = `backend`.
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - Add all `backend/.env` environment variables (`CLIENT_URL` set to your Vercel domain).
3. **Frontend (Vercel)**:
   - Import the same GitHub repo with **Root Directory** = `frontend`.
   - **Framework Preset**: Vite (`npm run build`, output `dist`).
   - Add `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
   - [frontend/vercel.json](./frontend/vercel.json) is included for React Router SPA rewrites.

---

## Deployment URLs

- **Frontend (Vercel)**: `TBD — add your deployed Vercel URL`
- **Backend (Render)**: `TBD — add your deployed Render URL`
- **GitHub Repository**: `TBD — add your public GitHub repository URL`
