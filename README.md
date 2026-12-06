# Expense tracker

## Setup

Install backend dependencies:

```sh
cd backend
npm install
cp .env.default .env
cd ..
```

Start the PostgreSQL server from the project root:

```sh
docker compose up -d
```

Run the backend:

```sh
cd backend
npm start
```

The backend reads `PORT` and `DATABASE_URL` from `backend/.env`.
The tracked `backend/.env.default` provides local defaults; keep any real
credentials in `.env`, which is ignored by Git. PostgreSQL data persists in the
`postgres_data` Docker volume across container restarts.

To shutdown database:
```sh
docker compose down
```
Remove stored data (volumes) also:
```sh
docker compose down -v
```

## View webpage
Open ```index.html```

