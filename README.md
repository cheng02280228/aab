# TaskFlow - Full-Stack Task Management System

A comprehensive, production-ready task management application built with modern technologies. Features include real-time updates, drag-and-drop Kanban boards, team collaboration, and more.

## Features

### Backend
- **RESTful API** with Express.js
- **JWT Authentication** for secure user sessions
- **SQLite Database** with better-sqlite3 (zero configuration)
- **WebSocket Support** for real-time updates
- **Data Validation** with express-validator
- **Activity Logging** for audit trails

### Frontend
- **React 18** with Vite for fast development
- **React Router v6** for client-side routing
- **Drag-and-Drop Kanban Board** with @dnd-kit
- **Real-time Updates** via WebSocket
- **Responsive Design** for all devices
- **Modern UI** with custom CSS (no heavy frameworks)

### Key Features
- User authentication (register, login, logout)
- Project management (create, update, delete)
- Task management with Kanban board view
- Drag-and-drop task reordering
- Task priorities (low, medium, high, urgent)
- Due dates with overdue tracking
- Team member management
- Activity logging
- Real-time collaboration

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/         # Database and app configuration
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── models/         # Database models
│   │   ├── routes/         # API route definitions
│   │   ├── utils/          # WebSocket and utilities
│   │   └── server.js       # Application entry point
│   ├── data/               # SQLite database (auto-created)
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── pages/          # Page components
│   │   ├── services/       # API and WebSocket services
│   │   ├── styles/         # CSS styles
│   │   ├── App.jsx         # Main app component
│   │   └── main.jsx        # Entry point
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd aab
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

### Running the Application

#### Development Mode

1. **Start the backend server** (Terminal 1)
   ```bash
   cd backend
   npm run dev
   ```
   The API will be available at `http://localhost:5000`

2. **Start the frontend dev server** (Terminal 2)
   ```bash
   cd frontend
   npm run dev
   ```
   The app will be available at `http://localhost:5173`

#### Production Build

1. **Build the frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Start the backend**
   ```bash
   cd backend
   npm start
   ```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/password` | Change password |
| GET | `/api/auth/stats` | Get user statistics |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List all projects |
| GET | `/api/projects/:id` | Get project details |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| GET | `/api/projects/:id/members` | Get project members |
| POST | `/api/projects/:id/members` | Add member |
| DELETE | `/api/projects/:id/members/:memberId` | Remove member |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List tasks (with filters) |
| GET | `/api/tasks/my` | Get my tasks |
| GET | `/api/tasks/overdue` | Get overdue tasks |
| GET | `/api/tasks/upcoming` | Get upcoming tasks |
| GET | `/api/tasks/:id` | Get task details |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| PUT | `/api/tasks/positions/update` | Update task positions |
| POST | `/api/tasks/:id/comments` | Add comment |

### Labels
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/labels?projectId=` | Get project labels |
| POST | `/api/labels` | Create label |
| PUT | `/api/labels/:id` | Update label |
| DELETE | `/api/labels/:id` | Delete label |

## WebSocket Events

Connect to `ws://localhost:5000/ws` for real-time updates.

### Client Events
- `AUTH` - Authenticate with JWT token
- `SUBSCRIBE_PROJECT` - Subscribe to project updates
- `UNSUBSCRIBE_PROJECT` - Unsubscribe from project

### Server Events
- `TASK_CREATED` - New task created
- `TASK_UPDATED` - Task updated
- `TASK_DELETED` - Task deleted
- `TASKS_REORDERED` - Tasks reordered
- `PROJECT_UPDATED` - Project updated
- `MEMBER_ADDED` - New member added
- `COMMENT_ADDED` - New comment added

## Environment Variables

### Backend (.env)
```
PORT=5000
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

## Tech Stack

### Backend
- Express.js - Web framework
- better-sqlite3 - SQLite database driver
- jsonwebtoken - JWT authentication
- bcryptjs - Password hashing
- ws - WebSocket server
- express-validator - Request validation
- cors - CORS handling
- dotenv - Environment variables

### Frontend
- React 18 - UI library
- Vite - Build tool
- React Router v6 - Routing
- @dnd-kit - Drag and drop
- Axios - HTTP client
- date-fns - Date formatting
- Lucide React - Icons

## License

MIT

---

Built with modern web technologies for learning and production use.
