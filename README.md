# EventHub – Smart College Event Management System

EventHub is a full-stack web application designed to simplify and manage college events through a centralized platform. It provides separate functionalities for Admins, Coordinators, and Students.

## 🌐 Live Demo

- **Frontend:** https://college-event-management-lyart.vercel.app/
- **Backend:** https://college-event-management-5j3j.onrender.com

## ✨ Features

### 👨‍💼 Admin
- Secure login with email OTP verification.
- Manage users and assign roles.
- Manage student and coordinator accounts.
- Access the admin dashboard.

### 👨‍🏫 Coordinator
- Create, update, and manage college events.
- View registered participants.
- Manage event attendance.
- Access event-related notifications.

### 🎓 Student
- Secure login.
- Browse available college events.
- Register for events.
- View registration details.
- Access attendance and certificate information.

## 🛠️ Technologies Used

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Axios
- Vite

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- Maven
- REST API

**Database**
- MySQL
- Railway

**Deployment & Tools**
- Vercel
- Render
- Git
- GitHub
- Resend Email API

## 🏗️ Project Architecture

```text
EventHub
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── mvnw
│
└── .gitignore
```

## 🔄 Application Workflow

1. Users access the EventHub website.
2. Users log in using their credentials.
3. Email OTP verification provides an additional authentication step.
4. The system identifies the user's role.
5. Students register for events.
6. Coordinators manage events and participants.
7. Admins manage users and system activities.
8. Event attendance and certificate information are managed through the platform.

## 🚀 Run Locally

### Prerequisites
- Java JDK
- Node.js and npm
- MySQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/monikasree-19/college-event-management.git
cd college-event-management
```

### 2. Start the Backend

```bash
cd backend
```

Configure your MySQL database and required environment variables.

Run:

```bash
.\mvnw.cmd spring-boot:run
```

Backend runs at:

`http://localhost:8080`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the backend API URL in your frontend environment file:

```env
VITE_API_URL=http://localhost:8080/api
```

Run:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🔐 Security

- Role-based access control.
- Email OTP verification.
- Environment variables for sensitive configuration.
- Duplicate event registration prevention.

## 🔮 Future Enhancements

- Improved QR-based attendance verification.
- Enhanced reporting and analytics.
- Additional event management features.

## 👩‍💻 Developer

**Monika Sree**

GitHub: [@monikasree-19](https://github.com/monikasree-19)

---

⭐ If you find this project interesting, consider giving the repository a star!
