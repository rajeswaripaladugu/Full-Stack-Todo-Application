# 🚀 SaralTech — Full-Stack Todo Application

A modern, full-stack Todo application built with an edge-ready **Next.js 16 (App Router)** frontend and a robust **Strapi v5 CMS (SQLite)** backend.

---

## ✨ Features

- **User Authentication:** Secure Sign-up and Sign-in flows.
- **Edge Proxy (Next.js 16):** Next.js middleware (`proxy.js`) protecting private routes natively at the edge.
- **JWT Authorization:** Token-based authorization handling API requests.
- **Task Management:** Create, read, toggle (complete/incomplete), and delete Todos seamlessly. 
- **Modern UI:** Built with Tailwind CSS, utilizing a glassmorphism design, fluid animations, and a sleek dark theme.
- **Strapi CMS:** Complete RESTful API architecture powered by Strapi v5.

---

## 🛠️ Technology Stack

| Frontend                 | Backend                 |
| ------------------------ | ----------------------- |
| Next.js v16 (App Router) | Strapi CMS v5           |
| React v19                | Node.js                 |
| Tailwind CSS v4          | SQLite (Default DB)     |
| js-cookie                | JSON Web Tokens (JWT)   |

---

## 📂 Project Structure

```bash
SaralTech/
├── app/               # Next.js 16 App Router (pages: /, /signin, /signup)
├── context/           # React Context for global State & Authentication
├── backend/           # Strapi v5 CMS API & Database
├── proxy.js           # Next.js 16 Edge Middleware for route protection
└── public/            # Static assets
```

---

## 🚀 Getting Started

Follow these instructions to get the application running locally. You will need two terminal windows.

### 1. Start the Backend (Strapi)

The backend provides the database and the REST APIs. Open your first terminal:

```bash
cd backend
npm install
npm run develop
```
- The API will run at: `http://localhost:1337`
- The Admin Panel is at: `http://localhost:1337/admin`

> [!IMPORTANT]
> **First-Time Setup**: Go to the Admin Panel, create an administrator account, and configure permissions!
> Navigate to **Settings > Users & Permissions Plugin > Roles > Authenticated**. 
> Check the boxes for `find`, `create`, `update`, `delete` under **Todo**, and the `find` permission under **Users-permissions**. Click Save!

### 2. Start the Frontend (Next.js)

The frontend relies on the backend to function. Open your second terminal:

```bash
# Ensure you are in the root directory (SaralTech)
npm install
npm run dev
```
- The frontend will be available at: `http://localhost:3000`

---

## 🔐 How Authentication Works

1. **User Sign-up**: A `POST` request is sent to Strapi's local auth system.
2. **User Sign-in**: Validating credentials generates a JWT token from Strapi.
3. **Session Persistence**: The Next.js client stores the JWT securely via cookies.
4. **Proxy Protection**: `proxy.js` acts as middleware. It continuously checks for the `jwt` cookie. If it's missing, users navigating to the dashboard (`/`) are automatically redirected to `/signin`. If a logged-in user visits auth routes, they are pushed back to the dashboard.

---

## 📜 License

This project is created as a technical assignment. Feel free to use the code for learning purposes.
