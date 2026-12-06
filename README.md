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
You can open ```psql``` in its container:
```sh
docker compose exec postgres psql -U expense_tracker -d expense_tracker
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

## Practice database

Compose initializes a separate `practice_db` database with daily Nvidia (NVDA)
and AMD prices from 2025-01-02 through 2026-12-04. The sample includes open,
high, low, close, adjusted close, and volume in `daily_prices`. It is an offline
snapshot sourced from the Yahoo Finance chart API ([NVDA](https://query1.finance.yahoo.com/v8/finance/chart/NVDA?period1=1735689600&period2=1796428800&interval=1d&events=history),
[AMD](https://query1.finance.yahoo.com/v8/finance/chart/AMD?period1=1735689600&period2=1796428800&interval=1d&events=history));
prices may change and the snapshot is not investment advice.

On a new PostgreSQL volume, the seed script runs automatically. On an existing
volume, apply it once manually from the project root:

```sh
docker compose up -d
docker compose exec -T postgres psql -U expense_tracker -d expense_tracker \
  < practice-database/init/01-stock-practice.sql
```

Connect to the practice database:

```sh
docker compose exec postgres psql -U expense_tracker -d practice_db
```

Try a few queries. The first shows the ten latest price rows across both
companies:

```sql
SELECT symbol, trade_date, close_price, volume
FROM daily_prices
ORDER BY trade_date DESC
LIMIT 10;
```

This groups trading days by company and calendar month, then calculates each
company's average closing price for each month:

```sql
SELECT symbol, date_trunc('month', trade_date)::date AS month,
       round(avg(close_price), 2) AS average_close
FROM daily_prices
GROUP BY symbol, month
ORDER BY symbol, month;
```

This filters for rows where the closing price is greater than 200:

```sql
SELECT symbol, trade_date, close_price
FROM daily_prices
WHERE close_price > 200
ORDER BY close_price DESC;
```

The practice database has three related tables: `exchanges` → `companies` →
`daily_prices`. Each company belongs to an exchange, and each price row
references its company by `symbol`. `companies` now includes both NVIDIA and
AMD, so you can compare real prices across two securities. Try joining them:

This inner join matches price rows to their company names for December 4, 2026.
Rows without a matching company or price on that date are excluded:

```sql
SELECT p.trade_date, c.symbol, c.company_name, p.close_price
FROM daily_prices AS p
JOIN companies AS c ON c.symbol = p.symbol
WHERE p.trade_date = DATE '2026-12-04'
ORDER BY c.symbol;
```

This joins exchange, company, and price data, then calculates the average
closing price across the sample period for each company. The `GROUP BY` keeps
AMD and NVIDIA's averages separate:

```sql
SELECT e.exchange_name, c.company_name,
       round(avg(p.close_price), 2) AS average_close
FROM exchanges AS e
JOIN companies AS c ON c.exchange_code = e.exchange_code
JOIN daily_prices AS p ON p.symbol = c.symbol
GROUP BY e.exchange_name, c.symbol, c.company_name
ORDER BY c.symbol;
```

This starts with every company and left-joins its price for the selected date.
Companies remain in the result even if they have no price that day; price
columns would be `NULL` for those rows:

```sql
SELECT c.symbol, p.trade_date, p.close_price
FROM companies AS c
LEFT JOIN daily_prices AS p
  ON p.symbol = c.symbol
 AND p.trade_date = DATE '2026-12-04';
```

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

