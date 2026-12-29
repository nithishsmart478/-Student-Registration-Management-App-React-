# Student Management REST API

Node.js, Express.js, and MySQL REST API with register, retrieve, update, and delete operations.

## Setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env` and update MySQL credentials:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Verify MySQL connectivity and create the database/table:

   ```powershell
   npm run test:connect
   ```

4. Start the API:

   ```powershell
   npm start
   ```

The API runs at `http://localhost:3000` by default.

The server also creates the database/table automatically. `database/schema.sql` is provided for manual setup.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connectivity |
| POST | `/api/students` | Register a student |
| GET | `/api/students` | Retrieve all students |
| GET | `/api/students/:id` | Retrieve one student |
| PUT | `/api/students/:id` | Update one or more fields |
| DELETE | `/api/students/:id` | Delete one student |

Register/update JSON fields:

```json
{
  "name": "Asha Kumar",
  "email": "asha@example.com",
  "age": 20,
  "course": "Computer Science"
}
```

POST requires all four fields. PUT accepts one or more fields.

## Postman

Import `postman/Student-Management-API.postman_collection.json`. Set `baseUrl` to `http://localhost:3000` and `studentId` to the ID returned by Register student.
