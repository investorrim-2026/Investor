# ERD — نموذج بيانات مبدئي

## جداول رئيسية

### users
- id (PK)
- name
- email (unique)
- phone
- password_hash
- kyc_status (pending/verified/rejected)
- created_at

### accounts
- id (PK)
- user_id (FK users.id)
- currency
- balance
- available_balance
- created_at

### portfolios
- id (PK)
- user_id (FK users.id)
- name
- type
- created_at

### products
- id (PK)
- type (fund/real-estate/p2p/fixed/auto)
- issuer
- terms_json
- risk_profile
- metadata

### investments
- id (PK)
- portfolio_id (FK portfolios.id)
- product_id (FK products.id)
- amount
- entry_date
- status
- returns_json

### transactions
- id (PK)
- account_id (FK accounts.id)
- type (deposit/withdraw/invest/redeem)
- amount
- status
- ref
- created_at

---

## مثال SQL (مبدئي)
CREATE TABLE users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  password_hash TEXT NOT NULL,
  kyc_status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE accounts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  currency TEXT,
  balance NUMERIC DEFAULT 0,
  available_balance NUMERIC DEFAULT 0,
  created_at TIMESTAMP DEFAULT now()
);

(مزيد من الجداول في النسخة التفصيلية عند الطلب)
