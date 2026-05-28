# 🎓 Smart Student Attendance Management System v2.0

A comprehensive full-stack attendance management system with face recognition, real-time notifications, and role-based access control.

## ✨ Features

### 🔐 Three Role-Based Portals

1. **Admin Portal**
   - Dashboard with system-wide statistics
   - Teacher CRUD operations
   - Student CRUD operations
   - Teacher attendance management
   - Generate reports (CSV/PDF export)
   - System-wide notifications

2. **Teacher Portal**
   - Dashboard with class statistics
   - Student management for assigned classes
   - Face recognition attendance
   - Manual attendance marking
   - Task/Assignment management
   - Grade student submissions
   - Register student faces

3. **Student Portal**
   - Personal dashboard
   - Attendance records & calendar view
   - Task submissions
   - Academic records

### 🤖 Face Recognition
- DeepFace with ArcFace model
- Liveness detection (blink, turn head)
- High accuracy face matching
- Secure face data storage

### 🔔 Real-time Features
- Socket.io powered notifications
- Live attendance updates
- Instant task notifications

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React 18, Vite, Tailwind CSS |
| State Management | Zustand |
| Backend | Node.js, Express |
| Database | MongoDB |
| Auth | JWT (Access + Refresh Tokens) |
| Face Recognition | Python, FastAPI, DeepFace |
| Real-time | Socket.io |
| Containerization | Docker Compose |

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- Python 3.10+ (for face-engine)

### Quick Start with Docker

1. **Clone and setup environment**
```bash
cd /path/to/Attendance-Management-system-main

# Create environment files
cp server/.env.example server/.env
cp face-engine/.env.example face-engine/.env
```

2. **Configure environment variables**

Edit `server/.env`:
```env
PORT=5005
MONGODB_URI=mongodb://mongodb:27017/attendance_system
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key-change-this
FACE_ENGINE_URL=http://face-engine:8000
NODE_ENV=development
```

3. **Start all services**
```bash
docker-compose up --build
```

4. **Seed the database**
```bash
docker-compose exec server npm run seed
```

## 📁 Project Structure

```
attendance-system/
├── docker-compose.yml
├── server/                 # Node.js Backend
│   ├── src/
│   │   ├── config/        # Database & Socket config
│   │   ├── middleware/    # Auth, validation
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API endpoints
│   │   └── scripts/       # Seed scripts
│   └── package.json
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── layouts/       # Admin, Teacher, Student layouts
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service
│   │   └── stores/        # Zustand stores
│   └── package.json
└── face-engine/           # Python Face Recognition
    ├── main.py            # FastAPI application
    └── requirements.txt
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token

### Admin Routes
- `GET /api/admin/dashboard` - Dashboard stats
- `CRUD /api/admin/teachers` - Teacher management
- `CRUD /api/admin/students` - Student management
- `GET/POST /api/admin/teacher-attendance` - Teacher attendance
- `GET /api/admin/reports` - Generate reports

### Teacher Routes
- `GET /api/teacher/dashboard` - Dashboard stats
- `GET /api/teacher/students` - View students
- `POST /api/teacher/attendance/start` - Start session
- `POST /api/teacher/attendance/:id/mark` - Mark attendance
- `POST /api/teacher/attendance/:id/recognize` - Face recognition
- `CRUD /api/teacher/tasks` - Task management
- `POST /api/teacher/students/register-face` - Register face

### Student Routes
- `GET /api/student/dashboard` - Dashboard stats
- `GET /api/student/attendance` - Attendance records
- `GET /api/student/tasks` - View tasks
- `POST /api/student/tasks/:id/submit` - Submit task
- `GET /api/student/academics` - Academic records

## 🔧 Development

### Local Development (without Docker)

1. **Start MongoDB** (local or cloud)

2. **Backend**
```bash
cd server
npm install
npm run dev
```

3. **Frontend**
```bash
cd client
npm install
npm run dev
```

4. **Face Engine** (optional)
```bash
cd face-engine
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Environment Variables

#### Server (.env)
```env
PORT=5005
MONGODB_URI=mongodb://localhost:27017/attendance_system
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
FACE_ENGINE_URL=http://localhost:8000
```

#### Face Engine (.env)
```env
MONGODB_URI=mongodb://localhost:27017/attendance_system
MODEL_NAME=ArcFace
DETECTOR_BACKEND=retinaface
```

## 📝 License

MIT License - feel free to use for educational purposes.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

---

**Note**: This system is designed for educational institutions. For production deployment, ensure proper security measures, HTTPS, and data protection compliance.
