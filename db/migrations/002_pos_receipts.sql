-- بالدور / BALDOUR — POS electronic receipt links
ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_url TEXT;
COMMENT ON COLUMN orders.receipt_url IS 'Optional HTTPS electronic invoice URL supplied by the POS';
