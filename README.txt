CAMPUSCONNECT - COLLEGE EVENT MANAGEMENT SYSTEM
================================================

TECHNOLOGIES
------------
Frontend: HTML, CSS, Bootstrap, jQuery, AOS
Backend: Node.js, Express.js
Database: MongoDB with Mongoose
Authentication: JWT + bcryptjs

PROJECT STRUCTURE
-----------------
College-Event-Management/
  public/
    index.html
    admin.html
    css/
    js/
    images/
    data/events.json
  config/
  middleware/
  models/
  routes/
  utils/
  server.js
  package.json
  .env.example

SETUP (WINDOWS / VS CODE)
------------------------
1. Install Node.js (LTS) and MongoDB Community Server, OR create a MongoDB
   Atlas database.
2. Extract this ZIP and open the College-Event-Management folder in VS Code.
3. Open Terminal > New Terminal.
4. Install the project packages:

      npm install
5. Make sure MongoDB is running if you use a local MongoDB installation.
6. Start the project:

      npm run dev

FIRST START
-----------
When the server connects to MongoDB:
- It creates the initial admin account using ADMIN_EMAIL and ADMIN_PASSWORD.
- It imports the sample events from public/data/events.json only if the Events
  collection is empty.
- Students who sign up and event registrations are saved in MongoDB.

ADMIN LOGIN
-----------
Use the ADMIN_EMAIL and ADMIN_PASSWORD values you set in .env.
The admin account is created automatically on first successful server start.

API ENDPOINTS
-------------
Authentication:
  POST /api/auth/register
  POST /api/auth/login
  GET  /api/auth/me

Events:
  GET    /api/events
  POST   /api/events          (Admin only)
  PUT    /api/events/:id      (Admin only)
  DELETE /api/events/:id      (Admin only)

Registrations:
  POST   /api/registrations       (Signed-in student)
  GET    /api/registrations/mine  (Signed-in student)
  GET    /api/registrations       (Admin only)
  DELETE /api/registrations/:id   (Owner or admin)

Admin:
  GET /api/admin/stats
  GET /api/admin/students

IMPORTANT NOTES
---------------
- Open the website through http://localhost:5000 after starting Node.js.
  Do not use VS Code Live Server for this backend-connected version.
- This project is intended as a learning/college demonstration. Before using
  it publicly, configure HTTPS, strict CORS, secure hosting, backups, input
  validation, and production-grade account recovery and monitoring.
- Passwords are hashed with bcryptjs. JWT tokens are stored in the browser's
  localStorage for this student project; for a production system, consider
  secure HttpOnly cookies and additional protections.
- Never use a real personal password as the demo admin password.
- The .env file contains secrets. Never upload it to GitHub.
