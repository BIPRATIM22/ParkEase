<<<<<<< HEAD
# Car Parking Management System

A full-stack college project using **React + Vite** for the frontend, **Node.js + Express** for the backend, and **MySQL** for persistent storage.

## Features
- Dashboard with total, available, occupied, and maintenance slots
- View and manage parking slots
- Check in a vehicle and automatically assign an available slot
- Check out a vehicle and calculate the parking fee
- Search/filter active and completed parking records
- MySQL database with foreign keys and transactions
- Input validation and centralized error handling

## Requirements
- Node.js 18+
- MySQL 8+
- npm

## 1. Create the database
Open MySQL Workbench or the MySQL command line and run:

```sql
SOURCE /full/path/to/car-parking-management/server/sql/schema.sql;
```

Alternatively, copy/paste `server/sql/schema.sql` into MySQL Workbench and execute it.

The schema creates the `car_parking_db` database and its tables.

## 2. Configure the backend
Open a terminal in `server/`:

```bash
npm install
```

Copy `.env.example` to `.env` and set your MySQL username/password.

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Start the API:
```bash
npm run dev
```

API runs at `http://localhost:5000`.

## 3. Configure the frontend
Open another terminal in `client/`:

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

## Default slot data
The SQL schema inserts 20 demo slots. You can change these in `server/sql/schema.sql`.

## API overview
- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/slots`
- `POST /api/slots`
- `PATCH /api/slots/:id/status`
- `GET /api/parking?status=active|completed|all&search=ABC`
- `POST /api/parking/check-in`
- `POST /api/parking/:id/check-out`

## Notes
- Demo rate is ₹30 for the first hour and ₹20 for each additional started hour. Update `calculateFee()` in `server/src/utils/parking.js` to change the policy.
- This is a college-project starter. Before real-world deployment, add authentication/roles, audit logs, HTTPS, rate limiting, and stronger operational monitoring.
=======
# ParkEase
Car Parking Management System using React, Node.js and MySQL

