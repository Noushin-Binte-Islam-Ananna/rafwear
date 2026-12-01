SET NAMES utf8mb4;
-- DEMO DATA ONLY. Products are flagged is_demo=1. Prices are placeholders.
-- Import AFTER schema.sql:  mysql -u root -p rafwear < database/seed.sql
USE rafwear;

INSERT INTO categories (id, slug, name_bn, name_en, sort_order) VALUES
 (1,'shirts','শার্ট','Shirts',1),
 (2,'t-shirts','টি-শার্ট','T-Shirts',2),
 (3,'jackets','জ্যাকেট','Jackets',3),
 (4,'hoodies','হুডি','Hoodies',4)
ON DUPLICATE KEY UPDATE name_bn = VALUES(name_bn), name_en = VALUES(name_en);

INSERT INTO products (id, category_id, slug, name_bn, name_en, description_bn, description_en, price, sale_price, is_featured, is_new, is_demo, status) VALUES
 (1,2,'demo-black-tee','ডেমো ব্ল্যাক টি-শার্ট','Demo Black Tee','এটি একটি ডেমো পণ্য।','This is a demo product.',850,NULL,1,1,1,'published'),
 (2,2,'demo-white-tee','ডেমো হোয়াইট টি-শার্ট','Demo White Tee','এটি একটি ডেমো পণ্য।','This is a demo product.',850,750,1,0,1,'published'),
 (3,4,'demo-black-hoodie','ডেমো ব্ল্যাক হুডি','Demo Black Hoodie','এটি একটি ডেমো পণ্য।','This is a demo product.',1800,NULL,1,1,1,'published'),
 (4,4,'demo-grey-hoodie','ডেমো গ্রে হুডি','Demo Grey Hoodie','এটি একটি ডেমো পণ্য।','This is a demo product.',1800,1500,1,0,1,'published'),
 (5,1,'demo-black-shirt','ডেমো ব্ল্যাক শার্ট','Demo Black Shirt','এটি একটি ডেমো পণ্য।','This is a demo product.',1400,NULL,1,0,1,'published'),
 (6,1,'demo-beige-shirt','ডেমো বেইজ শার্ট','Demo Beige Shirt','এটি একটি ডেমো পণ্য।','This is a demo product.',1400,NULL,0,1,1,'published'),
 (7,3,'demo-black-jacket','ডেমো ব্ল্যাক জ্যাকেট','Demo Black Jacket','এটি একটি ডেমো পণ্য।','This is a demo product.',2800,NULL,1,1,1,'published'),
 (8,3,'demo-grey-jacket','ডেমো গ্রে জ্যাকেট','Demo Grey Jacket','এটি একটি ডেমো পণ্য।','This is a demo product.',2800,2400,0,0,1,'published')
ON DUPLICATE KEY UPDATE name_bn = VALUES(name_bn), description_bn = VALUES(description_bn);

INSERT IGNORE INTO product_variants (product_id, size, color, stock) VALUES
 (1,'M','Black',10),(1,'L','Black',10),(1,'XL','Black',5),
 (2,'M','White',10),(2,'L','White',8),(2,'XL','White',0),
 (3,'M','Black',6),(3,'L','Black',6),(3,'XL','Black',3),
 (4,'M','Grey',6),(4,'L','Grey',6),(4,'XL','Grey',2),
 (5,'M','Black',8),(5,'L','Black',8),
 (6,'M','Beige',8),(6,'L','Beige',8),
 (7,'M','Black',4),(7,'L','Black',4),
 (8,'M','Grey',4),(8,'L','Grey',4);

-- Delivery fees below are PLACEHOLDERS. Change them in Admin > Website Settings.
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
 ('delivery_fee_dhaka','60'),
 ('delivery_fee_outside','120'),
 ('free_delivery_over','0');
