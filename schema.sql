-- BookBite database schema (MySQL 8+ / MariaDB 10.5+)
CREATE DATABASE IF NOT EXISTS bookbite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bookbite;

DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS restaurant_tables;
DROP TABLE IF EXISTS restaurants;
DROP TABLE IF EXISTS users;

-- Customers and restaurant owners share one login table; "role" tells them apart
CREATE TABLE users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  phone         VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('customer', 'owner') NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE restaurants (
  restaurant_id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id      INT NOT NULL,
  name          VARCHAR(120) NOT NULL,
  location      VARCHAR(200) NOT NULL,
  cuisine       VARCHAR(60)  NOT NULL,
  description   TEXT,
  status        ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE restaurant_tables (
  table_id      INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  table_name    VARCHAR(50) NOT NULL,
  capacity      INT NOT NULL CHECK (capacity > 0),
  status        ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

CREATE TABLE menu_items (
  item_id       INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name          VARCHAR(120) NOT NULL,
  description   VARCHAR(300),
  price         DECIMAL(8,2) NOT NULL,
  category      VARCHAR(50) NOT NULL DEFAULT 'Mains',
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

CREATE TABLE reservations (
  reservation_id   INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  restaurant_id    INT NOT NULL,
  table_id         INT NOT NULL,
  reservation_time DATETIME NOT NULL,
  no_of_guests     INT NOT NULL CHECK (no_of_guests > 0),
  special_request  VARCHAR(300),
  status           ENUM('confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'confirmed',
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)       REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  FOREIGN KEY (table_id)      REFERENCES restaurant_tables(table_id),
  INDEX idx_table_time (table_id, reservation_time)
);
