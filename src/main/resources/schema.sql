CREATE TABLE IF NOT EXISTS inventory (
 id INT PRIMARY KEY, stock INT NOT NULL CHECK(stock >= 0)
);
CREATE TABLE IF NOT EXISTS orders (
 id UUID PRIMARY KEY, email VARCHAR(254), address VARCHAR(500),
 total INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
 order_id UUID REFERENCES orders(id), product_id INT REFERENCES inventory(id),
 units INT NOT NULL, price INT NOT NULL, PRIMARY KEY(order_id, product_id)
);
