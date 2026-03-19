-- Create tables for Supabase

-- Categories table
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('income', 'expense')),
  icon VARCHAR(50) DEFAULT 'tag',
  color VARCHAR(20) DEFAULT '#4361ee',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Transactions table
CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  user_id UUID DEFAULT 'temp-user-123', -- Will be replaced with auth.users
  category_id INTEGER REFERENCES categories(id),
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  transaction_date DATE NOT NULL,
  type VARCHAR(20) CHECK (type IN ('income', 'expense')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default categories
INSERT INTO categories (name, type, icon, color, is_default) VALUES
  ('Salary', 'income', 'briefcase', '#06d6a0', true),
  ('Freelance', 'income', 'laptop', '#4361ee', true),
  ('Investment', 'income', 'chart-line', '#8338ec', true),
  ('Food & Dining', 'expense', 'utensils', '#ef476f', true),
  ('Transportation', 'expense', 'car', '#fb5607', true),
  ('Shopping', 'expense', 'shopping-bag', '#ff006e', true),
  ('Entertainment', 'expense', 'film', '#3a86ff', true),
  ('Bills & Utilities', 'expense', 'bolt', '#ffbe0b', true),
  ('Healthcare', 'expense', 'heartbeat', '#ef476f', true),
  ('Education', 'expense', 'book', '#8338ec', true);