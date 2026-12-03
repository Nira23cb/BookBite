-- Demo data. Both demo accounts use the password: password123
USE bookbite;

INSERT INTO users (name, email, phone, password_hash, role) VALUES
('Demo Owner',    'owner@bookbite.com',    '9876543210', '$2a$10$Kc.eVWuop7DsEi/.n4ULh.AO/KpFhrIkRHTUjY.Hb270MO.0/kwMC', 'owner'),
('Demo Customer', 'customer@bookbite.com', '9123456780', '$2a$10$Kc.eVWuop7DsEi/.n4ULh.AO/KpFhrIkRHTUjY.Hb270MO.0/kwMC', 'customer');

INSERT INTO restaurants (owner_id, name, location, cuisine, description) VALUES
(1, 'Rooftop Spice',  'Anna Nagar, Chennai',  'South Indian', 'Open-air terrace serving Chettinad classics and filter coffee after dark.'),
(1, 'The Food Court', 'Dindigul',             'Multi-cuisine', 'Family dining with Italian, Indian and Chinese menus under one roof.'),
(1, 'Bella Pasta',    'Coimbatore',           'Italian',       'Hand-rolled pasta, wood-fired pizza and a small wine list.');

INSERT INTO restaurant_tables (restaurant_id, table_name, capacity) VALUES
(1, 'T1', 2), (1, 'T2', 2), (1, 'T3', 4), (1, 'T4', 6),
(2, 'T1', 2), (2, 'T2', 4), (2, 'T3', 4), (2, 'T4', 8),
(3, 'T1', 2), (3, 'T2', 4), (3, 'T3', 6);

INSERT INTO menu_items (restaurant_id, name, description, price, category) VALUES
(1, 'Chettinad Chicken',  'Pepper-forward dry curry with fresh ground masala', 320.00, 'Mains'),
(1, 'Ghee Podi Idli',     'Mini idlis tossed in gunpowder and ghee',           140.00, 'Starters'),
(1, 'Filter Coffee',      'Decoction coffee served in a tumbler',               60.00, 'Drinks'),
(2, 'Veg Fried Rice',     'Wok-tossed rice with seasonal vegetables',          180.00, 'Mains'),
(2, 'Paneer Butter Masala','Creamy tomato gravy with soft paneer',             240.00, 'Mains'),
(2, 'Brownie with Ice Cream','Warm brownie, vanilla scoop',                    150.00, 'Desserts'),
(3, 'Penne Arrabbiata',   'Spicy tomato sauce with garlic and basil',          290.00, 'Mains'),
(3, 'Margherita Pizza',   'Tomato, mozzarella, basil',                         330.00, 'Mains'),
(3, 'Tiramisu',           'Classic coffee-soaked layers',                      210.00, 'Desserts');
