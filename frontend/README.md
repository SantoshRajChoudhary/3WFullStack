# 3W Social — Frontend

A responsive React.js + Vite frontend for the **3W Social** mini social media application, inspired by the **Social** page of the TaskPlanet mobile app.

## Tech Stack

- **React 18** + **Vite**
- **React Router DOM** (`react-router-dom`)
- **Axios** (`axios`)
- **Lucide React** (`lucide-react`)
- **React Context API** (`AuthContext`)
- **Standard CSS** (no Tailwind CSS)

## Setup Instructions

1. Install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Create `.env` from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Ensure `VITE_API_URL` points to your backend API base URL:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

## Expected Backend API Endpoints

All routes below are relative to `VITE_API_URL` (e.g. `http://localhost:5000/api`) and return `{ success, message, data }`:

| Method | Endpoint | Auth | Body / Query | Expected `data` Payload |
| ------ | -------- | ---- | ------------ | ----------------------- |
| `POST` | `/auth/signup` | Public | `multipart/form-data` (`name`, `email`, `password`, optional `profileImage` file) | `{ token, user }` |
| `POST` | `/auth/login` | Public | `{ email, password }` | `{ token, user }` |
| `GET` | `/auth/me` | Bearer JWT | — | `{ user }` |
| `GET` | `/posts` | Optional JWT | `?page=1&limit=10&sort=latest\|forYou\|mostLiked\|mostCommented&search=&author=` | `{ posts, pagination }` |
| `GET` | `/posts/:id` | Optional JWT | — | `{ post }` |
| `POST` | `/posts` | Bearer JWT | `multipart/form-data` (`text`, optional `image` file) | `{ post }` |
| `POST` | `/posts/:id/like` | Bearer JWT | — | `{ likeCount, isLiked, likes, post }` |
| `POST` | `/posts/:id/comments` | Bearer JWT | `{ text }` | `{ comment, commentCount, post }` |
| `GET` | `/posts/:id/comments` | Optional JWT | — | `{ comments, commentCount }` |
| `DELETE` | `/posts/:id` | Bearer JWT | — (owner only) | `{ id }` |
