# BookBite – Online Table Reservation and Restaurant Management System

BookBite lets customers browse restaurants, see which tables are free at a chosen date and time, and reserve one.
Restaurant owners manage their tables, menu and incoming reservations from a dashboard.

Built during a Full Stack Development internship at AlphaV Cloud Solutions Private Limited.

## Tech stack

| Layer     | Technology                                   |
| --------- | -------------------------------------------- |
| Frontend  | React.js (Vite), React Router, plain CSS     |
| Backend   | Node.js, Express.js, REST APIs (JSON)        |
| Database  | MySQL (mysql2 driver)                        |
| Auth      | JWT tokens, bcrypt password hashing          |
| Tools     | Postman, Git and GitHub                      |

```
React (frontend)  --REST/JSON-->  Express (backend)  --SQL-->  MySQL
```

## Features

- Sign up and log in as a **customer** or a **restaurant owner** (role-based access)
- Search restaurants by name, cuisine or area
- Check free tables for a date, time and party size
- Booking conflict protection: a booked table is blocked for 2 hours, and the booking runs in a database transaction so two people cannot take the same slot
- Customers view and cancel their reservations
- Owners add, edit and delete restaurants, tables and menu items, and mark reservations completed or cancelled
- Input validation and clear error messages on both the form and the API

## Project structure

```
bookbite/
├── backend/
│   ├── server.js              # starts the API
│   ├── scripts/setup-db.js    # creates tables and demo data
│   └── src/
│       ├── app.js             # Express app and routes
│       ├── config.js, db.js   # settings and MySQL pool
│       ├── middleware/        # auth (JWT) and error handling
│       ├── routes/            # auth, restaurants, reservations
│       └── utils/validate.js  # input validation helpers
├── database/
│   ├── schema.sql             # tables
│   └── seed.sql               # demo restaurants and accounts
└── frontend/
    └── src/
        ├── pages/             # Home, Restaurants, RestaurantDetail, Login, Register,
        │                      # MyReservations, Dashboard, ManageRestaurant
        ├── components/        # Navbar, RestaurantCard, Seats, ProtectedRoute
        ├── context/           # AuthContext
        └── api.js             # fetch wrapper
```

## Run it locally

You need Node.js 18+ and MySQL 8+ (or MariaDB 10.5+).

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env        # then edit .env: set DB_PASSWORD and JWT_SECRET
npm run db:setup            # creates the "bookbite" database, tables and demo data
npm run dev                 # API on http://localhost:5000
```

**2. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173. In development the frontend proxies `/api` calls to port 5000.

### Demo accounts (password for both: `password123`)

| Role     | Email                    |
| -------- | ------------------------ |
| Customer | customer@bookbite.com    |
| Owner    | owner@bookbite.com       |

## Database

| Table               | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `users`             | Customers and owners (name, email, phone, role)   |
| `restaurants`       | Restaurant details, linked to its owner           |
| `restaurant_tables` | Tables and seat capacity for each restaurant      |
| `menu_items`        | Dishes for each restaurant                        |
| `reservations`      | Who booked which table, when, and the status      |

## API reference

Base URL: `/api`. Routes marked 🔒 need the header `Authorization: Bearer <token>`.

| Method | Endpoint                                   | Who       | What it does                           |
| ------ | ------------------------------------------ | --------- | -------------------------------------- |
| POST   | `/auth/register`                           | public    | Create an account                      |
| POST   | `/auth/login`                              | public    | Log in, returns a token                |
| GET    | `/auth/me` 🔒                               | any       | Current user                           |
| GET    | `/restaurants?search=&cuisine=`            | public    | List active restaurants                |
| GET    | `/restaurants/cuisines`                    | public    | Cuisine names for the filter           |
| GET    | `/restaurants/:id`                         | public    | Restaurant with tables and menu        |
| GET    | `/restaurants/:id/availability?date=&time=&guests=` | public | Free tables for a time         |
| GET    | `/restaurants/mine` 🔒                      | owner     | The owner's restaurants                |
| POST   | `/restaurants` 🔒                           | owner     | Add a restaurant                       |
| PUT    | `/restaurants/:id` 🔒                       | owner     | Edit a restaurant                      |
| DELETE | `/restaurants/:id` 🔒                       | owner     | Delete a restaurant                    |
| POST   | `/restaurants/:id/tables` 🔒                | owner     | Add a table                            |
| PUT    | `/restaurants/:id/tables/:tableId` 🔒       | owner     | Edit a table                           |
| DELETE | `/restaurants/:id/tables/:tableId` 🔒       | owner     | Delete a table                         |
| POST   | `/restaurants/:id/menu` 🔒                  | owner     | Add a dish                             |
| DELETE | `/restaurants/:id/menu/:itemId` 🔒          | owner     | Delete a dish                          |
| GET    | `/restaurants/:id/reservations` 🔒          | owner     | Bookings for a restaurant              |
| POST   | `/reservations` 🔒                          | customer  | Book a table                           |
| GET    | `/reservations/mine` 🔒                     | customer  | The customer's bookings                |
| PATCH  | `/reservations/:id/status` 🔒               | both      | Cancel (customer) or update (owner)    |

Example, book a table:

```http
POST /api/reservations
Authorization: Bearer <token>
Content-Type: application/json

{ "table_id": 1, "date": "2026-12-20", "time": "19:00", "no_of_guests": 2 }
```

Test the API in Postman by logging in first, then pasting the token under **Authorization → Bearer Token**.

## Deployment

1. **Database**: create a hosted MySQL (Railway, Aiven, PlanetScale-compatible MySQL, or your cloud provider). Run `database/schema.sql` and optionally `database/seed.sql` against it.
2. **Backend** (Render, Railway, AWS, etc.): root directory `backend`, build command `npm install`, start command `npm start`. Set the environment variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` and `CORS_ORIGIN` (your frontend URL).
3. **Frontend** (Vercel, Netlify, etc.): root directory `frontend`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to your API address, for example `https://your-api.onrender.com/api`. Add a rewrite of all paths to `/index.html` so React Router links work on refresh.

## Notes

- Never commit `.env`. Only `.env.example` belongs in the repository.
- Times are stored exactly as entered (no timezone conversion), which suits a restaurant in a single timezone.
- The two demo accounts and sample restaurants come from `database/seed.sql`; remove that file's data before going live.

## Author

Niranjana Devi N – B.Tech Computer Science and Business Systems, PSNA College of Engineering and Technology, Dindigul.
