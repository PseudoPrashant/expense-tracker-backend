# Expense Tracker API (Express + MongoDB)

## Setup
1. Create a `.env` file with:
```
PORT=4000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<db>?retryWrites=true&w=majority
JWT_SECRET=replace_with_strong_secret
FRONTEND_URL=http://localhost:5173
```
2. Install and run:
```
npm install
npm run dev
```

## Endpoints
- `POST /api/auth/signup` { name, email, password }
- `POST /api/auth/login` { email, password }
- `GET /api/health`
- Auth required (Bearer token):
  - `POST /api/transactions`
  - `GET /api/transactions`
  - `PUT /api/transactions/:id`
  - `DELETE /api/transactions/:id`
  - `GET /api/transactions/analytics/summary`
  - `GET /api/transactions/analytics/by-category`
  - `GET /api/transactions/analytics/monthly-trend`
  - `GET /api/transactions/export/csv`

## Deployment
- Render:
  - Create a Web Service from this folder.
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Environment: `PORT`, `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`
- Heroku:
  - `heroku create`
  - `heroku config:set PORT=4000 MONGO_URI=... JWT_SECRET=... FRONTEND_URL=...`
  - `git push heroku main`


