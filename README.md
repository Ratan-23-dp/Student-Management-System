# Student Management System

A full-stack assignment implementation using React + Vite, Node.js + Express, MongoDB, JWT and bcrypt.

## Features
- Register/login with email and password; passwords hashed with bcrypt.
- JWT-protected API routes.
- Admin and Student roles. Public registration always creates a Student account.
- Admin can create, view, update and delete student records.
- Student users can view records but cannot modify them.
- Search by name/email, filter by city or department, marks threshold and age range.
- Sort by marks ascending/descending.
- Pagination using `page` and `limit`.

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas connection string

## 1. Configure and run the backend
```bash
cd server
cp .env.example .env
# Edit MONGO_URI and JWT_SECRET in .env
npm install
npm run dev
```
The API runs at http://localhost:5000.

### Create the first admin
Public registration intentionally cannot grant admin access. After registering a normal account, promote it using MongoDB Compass/shell:
```javascript
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```
Or use the optional seed command:
```bash
npm run seed:admin
```
Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env` first.

## 2. Run the frontend
Open another terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown (normally http://localhost:5173).

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/students?page=1&limit=10&search=&city=&department=&minMarks=&minAge=&maxAge=&sort=marks_asc`
- `GET /api/students/:id`
- `POST /api/students` (Admin)
- `PUT /api/students/:id` (Admin)
- `DELETE /api/students/:id` (Admin)

## Notes
Student records are separate from login accounts. The Student role is read-only; Admin has full record management access. Do not expose your `.env` file or commit secrets.
