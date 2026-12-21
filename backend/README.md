# 3W Social — Backend API

Node.js + Express + MongoDB (Mongoose) MVC backend for the **3W Social** Mini Social Media Application.

## Key Architecture Rules

- **Strict 2-Collection Database**: Uses only `users` and `posts` in MongoDB. Likes (`[ObjectId]`) and comments (`[{ user, text, createdAt }]`) are embedded inside `posts`.
- **MVC Structure**: `config/`, `models/`, `controllers/`, `middleware/`, `routes/`, `utils/`, and `server.js`.
- **Cloudinary Image Uploads**: Uses Multer (`memoryStorage`, max 5 MB, JPEG/PNG/WEBP/GIF only) and streams uploads to Cloudinary. Binary image data is never stored in MongoDB.
- **Consistent JSON Envelope**:
  - Success: `{ "success": true, "message": "...", "data": { ... } }`
  - Error: `{ "success": false, "message": "..." }`

## Setup Instructions

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create `.env` from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Configure:
   - `MONGO_URI`: Your MongoDB Atlas connection string.
   - `JWT_SECRET`: A strong secret string for signing JWTs.
   - `CLIENT_URL`: Frontend origin (e.g. `http://localhost:5173` or comma-separated list for Vercel).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: From your [Cloudinary Dashboard](https://cloudinary.com/console).

3. Start the server:

   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## API Documentation

Base URL: `http://localhost:5000/api`

### Health Check
- `GET /health` → `200 OK`

### Authentication
| Method | Endpoint | Auth | Body / Content-Type | Description |
| ------ | -------- | ---- | ------------------- | ----------- |
| `POST` | `/auth/signup` | Public | `multipart/form-data` or `application/json` (`name`, `email`, `password`, optional `profileImage` file) | Register user, hash password, return `{ token, user }` |
| `POST` | `/auth/login` | Public | `application/json` (`email`, `password`) | Verify credentials, return `{ token, user }` |
| `GET` | `/auth/me` | Bearer JWT | — | Return current authenticated user |

### Posts
| Method | Endpoint | Auth | Body / Query | Description |
| ------ | -------- | ---- | ------------ | ----------- |
| `POST` | `/posts` | Bearer JWT | `multipart/form-data` or JSON (`text`, optional `image` file) | Create post (text, image, or both) |
| `GET` | `/posts` | Optional JWT | `?page=1&limit=10&sort=latest\|forYou\|mostLiked\|mostCommented&search=&author=` | Paginated public feed with `likeCount`, `commentCount`, `isLiked`, populated author |
| `GET` | `/posts/:id` | Optional JWT | — | Fetch single populated post |
| `DELETE` | `/posts/:id` | Bearer JWT | — | Delete post (post owner only) |

### Likes & Comments
| Method | Endpoint | Auth | Body | Description |
| ------ | -------- | ---- | ---- | ----------- |
| `POST` | `/posts/:id/like` | Bearer JWT | — | Toggle like/unlike without duplicates; returns `likeCount`, `isLiked`, `likes`, `post` |
| `POST` | `/posts/:id/comments` | Bearer JWT | `{ text }` | Add embedded comment; returns populated `comment` and `post` |
| `GET` | `/posts/:id/comments` | Optional JWT | — | List comments populated with commenter `name` and `profileImage` |

## API Testing

Import [postman_collection.json](./postman_collection.json) into Postman, set `baseUrl` to `http://localhost:5000/api`, run **Signup** or **Login**, and copy the returned `data.token` into the collection `token` variable.
