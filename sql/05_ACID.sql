CREATE TABLE IF NOT EXISTS accounts(
    id      INT PRIMARY KEY,
    name    TEXT NOT NULL,
    balance INT CHECK (balance >= 0)
    );

INSERT INTO accounts (id, name, balance) VALUES 
(1, 'A', 1000),
(2, 'B', 500);

BEGIN;
UPDATE accounts SET balance = balance - 500 WHERE name = 'A';
UPDATE accounts SET balance = balance + 500 WHERE name = 'B';
SELECT * FROM accounts;
COMMIT;