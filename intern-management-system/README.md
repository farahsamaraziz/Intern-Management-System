# Intern Progress Management System

A full-stack MERN app (MongoDB, Express, React, Node) for tracking intern onboarding,
task assignment, submissions, and progress.

## 📁 Folder structure

```
intern-management-system/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── middleware/
│   │   └── auth.js               # JWT verification + admin-only guard
│   ├── models/
│   │   ├── User.js               # Admins and interns (role field)
│   │   └── Task.js               # Tasks assigned to interns
│   ├── routes/
│   │   ├── authRoutes.js         # register-admin, register-intern, login, me
│   │   ├── internRoutes.js       # CRUD for intern profiles
│   │   └── taskRoutes.js         # CRUD for tasks + progress/submission updates
│   ├── .env.example
│   ├── package.json
│   └── server.js                 # Express app entry point
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── api/
    │   │   └── axios.js          # Axios instance with JWT interceptor
    │   ├── components/
    │   │   └── ProtectedRoute.js # Route guard based on login + role
    │   ├── context/
    │   │   └── AuthContext.js    # Global auth state (user, login, logout)
    │   ├── pages/
    │   │   ├── Login.js          # Login + one-time admin setup
    │   │   ├── AdminDashboard.js # Onboard interns, assign tasks, give feedback
    │   │   └── InternDashboard.js# View tasks, update progress, submit work
    │   ├── App.js                # Routes
    │   ├── App.css               # Styling
    │   ├── index.js
    │   └── index.css
    ├── .env.example
    └── package.json
```

## ⚙️ Prerequisites

- Node.js 18+ and npm
- A MongoDB database — either:
  - Local MongoDB running at `mongodb://127.0.0.1:27017`, or
  - A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (get a connection string)

## 🚀 Backend setup

```bash
cd intern-management-system/backend
npm install
cp .env.example .env
```

Edit `.env`:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/intern_management   # or your Atlas URI
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

Run it:

```bash
npm run dev      # requires nodemon (installed as a dev dependency)
# or
npm start
```

You should see:
```
MongoDB connected: ...
Server running on port 5000
```

Test it's alive: open `http://localhost:5000` in a browser — you should see a JSON message.

## 🚀 Frontend setup

Open a **second terminal**:

```bash
cd intern-management-system/frontend
npm install
cp .env.example .env
```

`.env` (defaults are already correct for local dev):
```
REACT_APP_API_URL=http://localhost:5000/api
```

Run it:

```bash
npm start
```

This opens `http://localhost:3000` in your browser.

## 👤 First-time use

1. Go to `http://localhost:3000` → you'll land on the login page.
2. Click **"First time here? Set up the admin account"** and create the first admin
   (name, email, password). This route only works once — it's blocked automatically
   after the first admin exists.
3. You're now on the **Admin Dashboard**. Use the "Interns" panel to onboard an intern
   (name, email, a temporary password, department). Share those credentials with the intern.
4. Assign a task to an intern from the "Tasks" panel (title, description, deadline).
5. Log out and log back in with the intern's email/password to see the **Intern Dashboard**:
   the intern can view their tasks, drag the progress slider, write a short update, paste a
   submission link (GitHub/Drive/etc.), and save.
6. Back in the Admin Dashboard, click an intern's name to filter tasks by that intern, watch
   their progress bar update in real time (on refresh/re-fetch), and leave feedback on any task.

## 🔑 How auth works

- Single `User` collection with a `role` field (`admin` or `intern`) — simpler than
  separate collections, same JWT-based auth for both.
- Passwords are hashed with bcrypt before saving (`User.js` pre-save hook).
- On login, the backend signs a JWT containing the user id and role. The frontend stores
  it in `localStorage` and sends it as `Authorization: Bearer <token>` on every request
  (see `frontend/src/api/axios.js`).
- `middleware/auth.js` has two guards:
  - `protect` — requires a valid token
  - `adminOnly` — requires `protect` **and** `role === 'admin'`
- Interns can only ever read/update their **own** tasks (enforced server-side in
  `taskRoutes.js`), even if someone tampers with the frontend.

## 📡 API reference

| Method | Route                        | Access        | Purpose                                  |
|--------|------------------------------|---------------|-------------------------------------------|
| POST   | /api/auth/register-admin     | Public (once) | Create the first admin account            |
| POST   | /api/auth/register-intern    | Admin         | Onboard a new intern                      |
| POST   | /api/auth/login              | Public        | Login (admin or intern)                   |
| GET    | /api/auth/me                 | Logged in     | Get current user profile                  |
| GET    | /api/interns                 | Admin         | List all interns + progress summary       |
| GET    | /api/interns/:id              | Admin/self    | Get one intern's profile                  |
| PUT    | /api/interns/:id              | Admin         | Update an intern's profile                |
| DELETE | /api/interns/:id              | Admin         | Remove an intern (+ their tasks)          |
| POST   | /api/tasks                   | Admin         | Create/assign a task                      |
| GET    | /api/tasks                   | Logged in     | Admin: all tasks (optional `?internId=`). Intern: own tasks only |
| GET    | /api/tasks/:id                 | Logged in     | Get one task                              |
| PUT    | /api/tasks/:id                 | Logged in     | Admin: edit/feedback. Intern: update progress/submission |
| DELETE | /api/tasks/:id                 | Admin         | Delete a task                             |

## 🧩 Notes & next steps

- This is a solid working foundation. Natural next additions: email notifications on
  task assignment/deadline, file uploads for submissions (instead of just links), an
  admin analytics/reporting view, and pagination for large intern/task lists.
- For production: set a strong `JWT_SECRET`, use HTTPS, and consider moving the JWT out
  of `localStorage` into an httpOnly cookie to reduce XSS risk.
