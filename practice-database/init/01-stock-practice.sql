\set ON_ERROR_STOP on

SELECT 'CREATE DATABASE practice_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'practice_db')
\gexec

\connect practice_db

CREATE TABLE IF NOT EXISTS exchanges (
  exchange_code TEXT PRIMARY KEY,
  exchange_name TEXT NOT NULL,
  country TEXT NOT NULL
);

INSERT INTO exchanges (exchange_code, exchange_name, country)
VALUES ('XNAS', 'Nasdaq', 'United States')
ON CONFLICT (exchange_code) DO UPDATE SET
  exchange_name = EXCLUDED.exchange_name,
  country = EXCLUDED.country;

CREATE TABLE IF NOT EXISTS companies (
  symbol TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  exchange_code TEXT NOT NULL REFERENCES exchanges(exchange_code),
  currency CHAR(3) NOT NULL
);

INSERT INTO companies (symbol, company_name, exchange_code, currency)
VALUES
  ('NVDA', 'NVIDIA Corporation', 'XNAS', 'USD'),
  ('AMD', 'Advanced Micro Devices, Inc.', 'XNAS', 'USD')
ON CONFLICT (symbol) DO UPDATE SET
  company_name = EXCLUDED.company_name,
  exchange_code = EXCLUDED.exchange_code,
  currency = EXCLUDED.currency;

DO $$
BEGIN
  IF to_regclass('daily_prices') IS NULL
     AND to_regclass('nvda_daily_prices') IS NOT NULL THEN
    ALTER TABLE nvda_daily_prices RENAME TO daily_prices;
    IF EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conname = 'nvda_daily_prices_symbol_fkey'
        AND conrelid = 'daily_prices'::regclass
    ) THEN
      ALTER TABLE daily_prices
        RENAME CONSTRAINT nvda_daily_prices_symbol_fkey
        TO daily_prices_symbol_fkey;
    END IF;
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS daily_prices (
  symbol TEXT NOT NULL,
  trade_date DATE NOT NULL,
  open_price NUMERIC(12, 4) NOT NULL,
  high_price NUMERIC(12, 4) NOT NULL,
  low_price NUMERIC(12, 4) NOT NULL,
  close_price NUMERIC(12, 4) NOT NULL,
  adjusted_close NUMERIC(12, 4) NOT NULL,
  volume BIGINT NOT NULL,
  PRIMARY KEY (symbol, trade_date),
  FOREIGN KEY (symbol) REFERENCES companies(symbol)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'daily_prices_symbol_fkey'
      AND conrelid = 'daily_prices'::regclass
  ) THEN
    ALTER TABLE daily_prices
      ADD CONSTRAINT daily_prices_symbol_fkey
      FOREIGN KEY (symbol) REFERENCES companies(symbol);
  END IF;
END
$$;

CREATE TEMP TABLE daily_prices_import (
  symbol TEXT,
  trade_date DATE,
  open_price NUMERIC(12, 4),
  high_price NUMERIC(12, 4),
  low_price NUMERIC(12, 4),
  close_price NUMERIC(12, 4),
  adjusted_close NUMERIC(12, 4),
  volume BIGINT
);

\copy daily_prices_import FROM '/docker-entrypoint-initdb.d/stock_daily_prices.csv' WITH (FORMAT csv, HEADER true)

INSERT INTO daily_prices (
  symbol,
  trade_date,
  open_price,
  high_price,
  low_price,
  close_price,
  adjusted_close,
  volume
)
SELECT
  symbol,
  trade_date,
  open_price,
  high_price,
  low_price,
  close_price,
  adjusted_close,
  volume
FROM daily_prices_import
ON CONFLICT (symbol, trade_date) DO UPDATE SET
  open_price = EXCLUDED.open_price,
  high_price = EXCLUDED.high_price,
  low_price = EXCLUDED.low_price,
  close_price = EXCLUDED.close_price,
  adjusted_close = EXCLUDED.adjusted_close,
  volume = EXCLUDED.volume;
