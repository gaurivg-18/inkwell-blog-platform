# Inkwell — Full-Stack Blog Platform

A full-stack blogging platform that allows users to create, manage, explore, and share blog posts through a secure and user-friendly interface.

## Internship Submission Details

| Field | Details |
|---|---|
| **Intern ID** | CIS1080 |
| **Full Name** | Janhavi Vasant Geete |
| **No. of Weeks** | 4 |
| **Project Name** | Full-Stack Blog with Auth |

## Project Scope

The project aims to develop a full-stack blogging platform that allows users to create, manage, and share blog posts through a secure and user-friendly interface.

The platform provides user registration and login with password hashing and JWT-based authentication. Authenticated users can create, edit, and delete their own blog posts, interact with posts through likes and bookmarks, add comments, and manage their profiles. Users can also explore published stories, view individual posts, visit public author profiles, and access their saved posts.

The application uses React for the frontend, Node.js and Express.js for backend development, and PostgreSQL for database management. It focuses on implementing secure authentication, RESTful APIs, database relationships, authorization, and a responsive user interface.

The overall objective is to demonstrate the development of a complete full-stack web application while gaining practical experience in frontend development, backend integration, database management, and secure web application development.

## Features

- **User Authentication:** Registration and login with password hashing and JWT-based authentication.
- **Blog Management:** Create, view, edit, and delete blog posts.
- **Explore Stories:** Browse published posts and view individual post details.
- **Comments:** Add and view comments on blog posts.
- **Likes:** Like and unlike posts.
- **Bookmarks:** Save posts and access them through a dedicated saved-posts section.
- **User Profiles:** View and update personal profile information.
- **Public Author Profiles:** Visit public profiles of other writers.
- **Authorization:** Users can manage only their own posts and protected account information.
- **Responsive Interface:** User-friendly frontend for navigating and interacting with the platform.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcryptjs |
| API Communication | REST APIs, Axios |
| Development Tools | Git, GitHub, npm |

## Project Structure

```text
inkwell-blog-platform/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── db/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── styles.css
│   ├── .env.example
│   └── package.json
│
├── screenshots/
└── README.md
```

## Application Screenshots

The following screenshots demonstrate the main features and interface of Inkwell.

### 1. Home Page
![Home Page](screenshots/home-page.png)

### 2. Latest Stories
![Latest Stories](screenshots/latest-stories.png)

### 3. Login
![Login Page](screenshots/login-page.png)

### 4. Registration
![Registration Page](screenshots/register-page.png)

### 5. Post Details
![Post Detail](screenshots/post-detail.png)

### 6. Create a Post
![Create Post](screenshots/create-post.png)

### 7. Edit a Post
![Edit Post](screenshots/edit-post.png)

### 8. Comments
![Comments](screenshots/comments.png)

### 9. Likes and Bookmarks
![Likes and Bookmarks](screenshots/likes-bookmarks.png)

### 10. Saved Posts
![Saved Posts](screenshots/saved-posts.png)

### 11. User Profile
![User Profile](screenshots/profile.png)

### 12. Public Author Profile
![Public Profile](screenshots/public-profile.png)

## Prerequisites

Before running the project, ensure that the following are installed:

- Node.js (LTS)
- npm
- PostgreSQL

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/gaurivg-18/inkwell-blog-platform.git
cd inkwell-blog-platform
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference and configure the database connection, JWT secret, server port, and frontend origin.

Initialize the database using the project's database initialization script:

```bash
npm run db:init
```

Start the backend:

```bash
npm run dev
```

Backend health check:

```text
http://localhost:5000/api/health
```

### 3. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
```

Create a `.env` file using `frontend/.env.example` as a reference. Configure the backend API URL if required.

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## Environment Configuration

The project uses environment variables to keep configuration and sensitive values outside the source code.

- `backend/.env.example` contains the backend configuration template.
- `frontend/.env.example` contains the frontend configuration template.

Create your own `.env` files from these examples and provide your local PostgreSQL and application settings.

**Do not upload actual `.env` files, database passwords, JWT secrets, or other credentials to GitHub.**

## Database

The application uses PostgreSQL for persistent data storage.

The database includes tables for:

- Users
- Posts
- Comments
- Post likes
- Post bookmarks

Relationships and constraints maintain data consistency, while foreign keys and cascading operations help manage related records.

## API Overview

The backend exposes RESTful APIs for the following operations:

| Module | Functionality |
|---|---|
| Authentication | User registration and login |
| Posts | Create, retrieve, update, and delete posts |
| Comments | Add and retrieve comments |
| Likes | Like and unlike posts |
| Bookmarks | Save and remove saved posts |
| Profiles | Retrieve and update user profiles |
| Public Profiles | View public author information |
| User Interactions | Retrieve the current user's likes and bookmarks |

Protected routes use JWT authentication and authorization middleware.

## Testing and Validation

The project was checked through API and browser-based testing, along with build and backend syntax checks.

Reported validation results:

- API tests: 83/83 passed.
- Browser tests: 61/61 passed.
- Frontend production build: Passed.
- Backend JavaScript syntax checks: Passed.
- Database initialization: Passed.

These results reflect the development-stage validation performed on the project.

## GitHub Repository

**Repository:** [Inkwell — Full-Stack Blog Platform](https://github.com/gaurivg-18/inkwell-blog-platform)

## Learning Outcomes

Through this project, I gained practical experience in:

- Building responsive user interfaces using React.
- Developing RESTful APIs using Node.js and Express.js.
- Implementing secure authentication using password hashing and JWT.
- Designing and managing relational databases using PostgreSQL.
- Connecting frontend applications with backend services.
- Implementing CRUD operations and authorization.
- Working with Git and GitHub for version control.
- Testing and debugging a full-stack web application.

## Future Improvements

- Add automated testing and continuous integration.
- Implement login and registration rate limiting.
- Add image upload functionality for user profiles and blog posts.
- Introduce additional content discovery and filtering features.
- Improve authentication session management.

---

**Project:** Inkwell — Full-Stack Blog Platform  
**Internship Project Name:** Full-Stack Blog with Auth  
**Intern ID:** CIS1080
