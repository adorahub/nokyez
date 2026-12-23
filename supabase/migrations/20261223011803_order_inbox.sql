CREATE TABLE IF NOT EXISTS innernokyes.order_inbox (
 order_id INTEGER PRIMARY KEY REFERENCES innernokyes.orders(id),
 request_key TEXT UNIQUE NOT NULL,
 created BIGINT NOT NULL,
 email_state TEXT NOT NULL DEFAULT 'queued',
 retry_after BIGINT NOT NULL DEFAULT 0,
 attempts INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS innernokyes.order_reads (
 staff_key TEXT NOT NULL, order_id INTEGER NOT NULL REFERENCES innernokyes.order_inbox(order_id),
 PRIMARY KEY(staff_key,order_id)
);
REVOKE ALL ON innernokyes.order_inbox, innernokyes.order_reads FROM PUBLIC, anon, authenticated;
