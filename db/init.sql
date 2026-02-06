-- CloudRetail schema (shared DB for demo)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  category VARCHAR(100),
  description TEXT,
  stock INT NOT NULL DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure category/description/stock exist on existing DBs
ALTER TABLE products ADD COLUMN IF NOT EXISTS category VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INT DEFAULT 99;
UPDATE products SET stock = 99 WHERE stock IS NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent INT DEFAULT 0;

-- Categories (admin-managed, for product assignment)
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  is_visible BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Seed from distinct product categories
INSERT INTO categories (name) SELECT DISTINCT category FROM products WHERE category IS NOT NULL AND category != ''
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS orders (
  order_id VARCHAR(50) PRIMARY KEY,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  username VARCHAR(100) NOT NULL,
  status VARCHAR(50) DEFAULT 'CONFIRMED',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed users
INSERT INTO users (username, password) VALUES
  ('alice', 'password123'),
  ('bob', 'mypassword')
ON CONFLICT (username) DO NOTHING;

-- Seed products: multi-category, Amazon-style (use ON CONFLICT for idempotency)
INSERT INTO products (id, name, price, category, description) VALUES
  -- Electronics
  (1, 'Wireless Bluetooth Headphones', 89.99, 'Electronics', 'Over-ear noise-cancelling headphones with 30hr battery.'),
  (2, 'Mechanical Gaming Keyboard', 129.99, 'Electronics', 'RGB backlit, Cherry MX switches, programmable keys.'),
  (3, '27" 4K Monitor', 349.99, 'Electronics', 'IPS panel, HDR, 60Hz. Ideal for work and media.'),
  (4, 'Wireless Mouse', 34.99, 'Electronics', 'Ergonomic, 16000 DPI, long battery life.'),
  (5, 'USB-C Hub (7-in-1)', 49.99, 'Electronics', 'HDMI, USB 3.0, SD card reader, power delivery.'),
  (6, 'Portable Power Bank 20000mAh', 39.99, 'Electronics', 'Fast charge, dual USB-A and USB-C.'),
  (7, 'Smart Watch', 199.99, 'Electronics', 'Heart rate, GPS, notifications, 7-day battery.'),
  (8, 'Bluetooth Speaker', 59.99, 'Electronics', 'Water-resistant, 12hr playtime, rich bass.'),
  -- Home & Kitchen
  (9, 'Stainless Steel Coffee Maker', 79.99, 'Home & Kitchen', '12-cup programmable, thermal carafe.'),
  (10, 'Air Fryer 5.8L', 89.99, 'Home & Kitchen', 'Digital touchscreen, non-stick basket, easy clean.'),
  (11, 'Stand Mixer', 249.99, 'Home & Kitchen', '5.5qt bowl, 10 speeds, includes dough hook.'),
  (12, 'Cast Iron Skillet Set (2pc)', 44.99, 'Home & Kitchen', 'Pre-seasoned, oven safe, lifetime quality.'),
  (13, 'Cotton Bed Sheet Set', 52.99, 'Home & Kitchen', 'Queen, 400 thread count, breathable.'),
  (14, 'LED Desk Lamp', 29.99, 'Home & Kitchen', 'Dimmable, USB port, adjustable arm.'),
  (15, 'Robot Vacuum', 279.99, 'Home & Kitchen', 'Wi-Fi, app control, auto docking, 2hr runtime.'),
  (16, 'Glass Food Storage Set (12pc)', 32.99, 'Home & Kitchen', 'BPA-free, stackable, microwave safe.'),
  -- Clothing & Accessories
  (17, 'Classic Cotton T-Shirt', 19.99, 'Clothing', '100% cotton, unisex, multiple colors.'),
  (18, 'Running Sneakers', 89.99, 'Clothing', 'Lightweight, cushioned sole, breathable mesh.'),
  (19, 'Leather Belt', 34.99, 'Clothing', 'Genuine leather, adjustable, classic buckle.'),
  (20, 'Winter Wool Scarf', 24.99, 'Clothing', 'Soft wool blend, one size, neutral tones.'),
  (21, 'Backpack (25L)', 54.99, 'Clothing', 'Laptop sleeve, water-resistant, multiple pockets.'),
  (22, 'Sunglasses Polarized', 39.99, 'Clothing', 'UV400, lightweight frame, case included.'),
  (23, 'Yoga Leggings', 29.99, 'Clothing', 'High waist, 4-way stretch, moisture wicking.'),
  (24, 'Denim Jacket', 69.99, 'Clothing', 'Classic fit, medium wash, durable cotton.'),
  -- Books & Stationery
  (25, 'Bestseller Novel (Hardcover)', 18.99, 'Books', 'Award-winning fiction, 400 pages.'),
  (26, 'Cooking Recipe Book', 22.99, 'Books', '100+ recipes with photos, spiral bound.'),
  (27, 'Pocket Notebook 3-Pack', 12.99, 'Books', 'Lined, 80 pages each, durable cover.'),
  (28, 'Ballpoint Pen Set (12)', 9.99, 'Books', 'Smooth writing, assorted colors, retractable.'),
  (29, 'Desk Organizer', 24.99, 'Books', 'Multi-compartment, bamboo, fits pens and clips.'),
  (30, 'Wirebound Planner A5', 16.99, 'Books', '12-month, weekly view, includes stickers.'),
  -- Sports & Outdoors
  (31, 'Yoga Mat 6mm', 24.99, 'Sports & Outdoors', 'Non-slip, eco-friendly, carry strap.'),
  (32, 'Resistance Bands Set', 19.99, 'Sports & Outdoors', '5 levels, includes door anchor and bag.'),
  (33, 'Water Bottle 1L Insulated', 29.99, 'Sports & Outdoors', 'Stainless steel, keeps cold 24hr, BPA-free.'),
  (34, 'Camping Headlamp', 26.99, 'Sports & Outdoors', 'LED, rechargeable, waterproof.'),
  (35, 'Beach Towel Large', 22.99, 'Sports & Outdoors', 'Quick-dry, sand-resistant, vibrant print.'),
  (36, 'Jump Rope Adjustable', 14.99, 'Sports & Outdoors', 'Weighted handles, length adjustable.'),
  -- Beauty & Personal Care
  (37, 'Moisturizing Face Cream', 24.99, 'Beauty', 'SPF 30, fragrance-free, 50ml.'),
  (38, 'Electric Toothbrush', 44.99, 'Beauty', '2-min timer, 3 modes, travel case.'),
  (39, 'Hair Dryer Ionic', 49.99, 'Beauty', '1875W, 2 heat settings, concentrator nozzle.'),
  (40, 'Shampoo & Conditioner Set', 18.99, 'Beauty', 'Sulfate-free, 400ml each, for all hair types.'),
  (41, 'Nail Polish Set (6 colors)', 15.99, 'Beauty', 'Long-lasting, quick dry, vegan.'),
  (42, 'Makeup Brush Set (12pc)', 29.99, 'Beauty', 'Synthetic bristles, soft, easy to clean.'),
  -- Grocery & Pantry
  (43, 'Organic Honey 500g', 12.99, 'Grocery', 'Raw, unfiltered, from local hives.'),
  (44, 'Extra Virgin Olive Oil 1L', 14.99, 'Grocery', 'Cold-pressed, rich flavor, glass bottle.'),
  (45, 'Granola Mix 400g', 8.99, 'Grocery', 'Oats, nuts, dried fruit, no added sugar.'),
  (46, 'Dark Chocolate Bar 100g', 5.99, 'Grocery', '70% cocoa, fair trade, single origin.'),
  (47, 'Green Tea Bags (50)', 9.99, 'Grocery', 'Premium sencha, antioxidant-rich.'),
  (48, 'Peanut Butter 500g', 6.99, 'Grocery', 'Crunchy, no palm oil, high protein.'),
  -- Toys & Games
  (49, 'Board Game Family', 34.99, 'Toys & Games', '2–6 players, 45 min, ages 8+.'),
  (50, 'Building Blocks Set (200pc)', 29.99, 'Toys & Games', 'Compatible with major brands, storage box.'),
  (51, 'Puzzle 1000 Pieces', 19.99, 'Toys & Games', 'Landscape art, sturdy pieces, poster included.'),
  (52, 'Card Game Classic', 8.99, 'Toys & Games', 'Standard deck, plastic-coated, long lasting.'),
  (53, 'Soft Plush Toy', 16.99, 'Toys & Games', 'Machine washable, child-safe, 12".'),
  (54, 'Science Kit for Kids', 39.99, 'Toys & Games', '20 experiments, age 6+, educational.'),
  -- Pet Supplies
  (55, 'Dog Food 5kg Dry', 42.99, 'Pet Supplies', 'Adult, grain-free, high protein.'),
  (56, 'Cat Scratching Post', 34.99, 'Pet Supplies', 'Sisal wrapped, 70cm, stable base.'),
  (57, 'Pet Water Fountain', 44.99, 'Pet Supplies', 'Quiet pump, filter included, 2L capacity.'),
  (58, 'Dog Chew Toys 3-Pack', 18.99, 'Pet Supplies', 'Durable rubber, dental care.'),
  (59, 'Cat Treats 200g', 9.99, 'Pet Supplies', 'Salmon flavor, grain-free, crunchy.'),
  (60, 'Small Animal Cage Accessories', 22.99, 'Pet Supplies', 'Hideaway, tunnel, chew sticks.'),
  -- Baby & Kids
  (61, 'Baby Bottle Set (4pc)', 24.99, 'Baby & Kids', 'BPA-free, anti-colic, 240ml.'),
  (62, 'Kids Toothbrush 3-Pack', 7.99, 'Baby & Kids', 'Soft bristles, fun designs, age 2–6.'),
  (63, 'Stroller Organizer', 19.99, 'Baby & Kids', 'Fits most strollers, pockets for bottles and phone.'),
  (64, 'Baby Wipes 3-Pack', 14.99, 'Baby & Kids', 'Hypoallergenic, fragrance-free, 80 wipes each.'),
  (65, 'Children''s Storybook Set (5)', 21.99, 'Baby & Kids', 'Bedtime stories, illustrated, ages 2–5.'),
  (66, 'Kids Lunch Box', 16.99, 'Baby & Kids', 'Insulated, BPA-free, easy to clean.')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, category = EXCLUDED.category, description = EXCLUDED.description;

-- Ensure stock default on any rows that might have NULL (idempotent)
UPDATE products SET stock = 99 WHERE stock IS NULL;
