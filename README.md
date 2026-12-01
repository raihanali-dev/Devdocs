# 🚀 DevDock – Personal Developer Command Center

A production-quality, full-stack web application designed for software developers to track coding progress, manage projects, organize DSA practice, maintain learning notes, and monitor productivity.

![Dark Theme](https://img.shields.io/badge/theme-dark-1e1e2e?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb)

---

## ✨ Features

### 📊 Main Dashboard
- Total coding hours, problems solved, current streak
- Active projects & completed goals overview
  
- Weekly productivity chart (Recharts)
- Recent activities feed

### 🧩 DSA Problem Tracker
- Add/edit/delete solved problems
- Filter by difficulty (Easy/Medium/Hard) and topic
- Track platform, time spent, and notes
- Problem-solving statistics

### 📋 Project Management
- Kanban board (Planning → In Progress → Completed)
- Project details with tech stack, deadlines, priority
- Task management within projects
- Completion percentage tracking

### 📝 Coding Journal
- Daily coding notes and reflections
- Mood tracking (Productive/Learning/Struggling/Neutral)
- Tag-based organization
- Full-text search

### 🎯 Goal Tracker
- Daily, weekly, and monthly goals
- Deadline tracking with overdue detection
- Progress visualization
- Priority management

### 📈 Analytics Dashboard
- Weekly & monthly coding activity charts
- DSA problem distribution (by difficulty & topic)
- Project completion statistics
- Goal achievement rates
- Coding streak visualization

---

## 🛠 Tech Stack

| Layer          | Technology                                    |
| -------------- | --------------------------------------------- |
| Frontend       | React 18, Tailwind CSS, Recharts, Lucide Icons |
| Backend        | Node.js, Express.js                           |
| Database       | MongoDB, Mongoose                             |
| Authentication | JWT, bcrypt                                   |
| HTTP Client    | Axios                                         |
| Routing        | React Router v6                               |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v16+ and npm
- **MongoDB** (local or MongoDB Atlas)

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/devdock
JWT_SECRET=your_super_secure_jwt_secret_here
NODE_ENV=development
```

### 3. Start MongoDB

```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas connection string in MONGO_URI
```

### 4. Run the Application

```bash
# Terminal 1 – Backend
cd backend
npm run dev

# Terminal 2 – Frontend
cd frontend
npm start
```

The frontend runs on `http://localhost:3000` and proxies API requests to `http://localhost:5000`.

---

## 📁 Project Structure

```
devdock/
├── backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── middleware/
│   │   ├── auth.js            # JWT authentication
│   │   └── errorHandler.js    # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Problem.js
│   │   ├── Project.js
│   │   ├── Journal.js
│   │   ├── Goal.js
│   │   └── CodingSession.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   ├── goals.js
│   │   ├── journals.js
│   │   ├── problems.js
│   │   ├── projects.js
│   │   └── sessions.js
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx      # Sidebar + navbar layout
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Auth state management
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── DSATracker.jsx
│   │   │   ├── Projects.jsx
│   │   │   ├── Journal.jsx
│   │   │   ├── Goals.jsx
│   │   │   └── Analytics.jsx
│   │   ├── utils/
│   │   │   └── api.js          # Axios instance
│   │   ├── App.jsx
│   │   ├── index.js
│   │   └── index.css           # Tailwind + custom styles
│   ├── package.json
│   ├── tailwind.config.js
│   └── postcss.config.js
│
└── README.md
```

---

## 🔐 API Endpoints

### Authentication
| Method | Endpoint             | Description          | Access  |
| ------ | -------------------- | -------------------- | ------- |
| POST   | `/api/auth/register` | Register new user    | Public  |
| POST   | `/api/auth/login`    | Login user           | Public  |
| GET    | `/api/auth/me`       | Get current user     | Private |
| PUT    | `/api/auth/profile`  | Update user profile  | Private |

### DSA Problems
| Method | Endpoint              | Description          | Access  |
| ------ | --------------------- | -------------------- | ------- |
| GET    | `/api/problems`       | Get all problems     | Private |
| GET    | `/api/problems/stats` | Get problem stats    | Private |
| GET    | `/api/problems/:id`   | Get single problem   | Private |
| POST   | `/api/problems`       | Create problem       | Private |
| PUT    | `/api/problems/:id`   | Update problem       | Private |
| DELETE | `/api/problems/:id`   | Delete problem       | Private |

### Projects
| Method | Endpoint                        | Description      | Access  |
| ------ | ------------------------------- | ---------------- | ------- |
| GET    | `/api/projects`                 | Get all projects | Private |
| GET    | `/api/projects/:id`             | Get project      | Private |
| POST   | `/api/projects`                 | Create project   | Private |
| PUT    | `/api/projects/:id`             | Update project   | Private |
| DELETE | `/api/projects/:id`             | Delete project   | Private |
| POST   | `/api/projects/:id/tasks`       | Add task         | Private |
| PUT    | `/api/projects/:id/tasks/:tid`  | Update task      | Private |
| DELETE | `/api/projects/:id/tasks/:tid`  | Delete task      | Private |

### Journals
| Method | Endpoint            | Description        | Access  |
| ------ | ------------------- | ------------------ | ------- |
| GET    | `/api/journals`     | Get all journals   | Private |
| GET    | `/api/journals/:id` | Get journal entry  | Private |
| POST   | `/api/journals`     | Create entry       | Private |
| PUT    | `/api/journals/:id` | Update entry       | Private |
| DELETE | `/api/journals/:id` | Delete entry       | Private |

### Goals
| Method | Endpoint           | Description     | Access  |
| ------ | ------------------ | --------------- | ------- |
| GET    | `/api/goals`       | Get all goals   | Private |
| GET    | `/api/goals/stats` | Get goal stats  | Private |
| GET    | `/api/goals/:id`   | Get single goal | Private |
| POST   | `/api/goals`       | Create goal     | Private |
| PUT    | `/api/goals/:id`   | Update goal     | Private |
| DELETE | `/api/goals/:id`   | Delete goal     | Private |

### Coding Sessions
| Method | Endpoint             | Description       | Access  |
| ------ | -------------------- | ----------------- | ------- |
| GET    | `/api/sessions`      | Get all sessions  | Private |
| GET    | `/api/sessions/stats`| Get session stats | Private |
| POST   | `/api/sessions`      | Create session    | Private |
| DELETE | `/api/sessions/:id`  | Delete session    | Private |

### Dashboard
| Method | Endpoint         | Description          | Access  |
| ------ | ---------------- | -------------------- | ------- |
| GET    | `/api/dashboard` | Get dashboard data   | Private |

---

## 🎨 Design

- **Dark theme** with deep navy background (`#13131d`)
- **Purple & blue** accent gradients
- **Glass-morphism** cards with backdrop blur
- **Responsive** layout (mobile, tablet, desktop)
- **Smooth transitions** and hover effects
- Custom scrollbar styling
- Professional typography (Inter + JetBrains Mono)

---

## 📄 License

This project is for personal/educational use.

---

Made with ❤️ for developers
