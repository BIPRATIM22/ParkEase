CREATE DATABASE IF NOT EXISTS car_parking_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE car_parking_db;

CREATE TABLE IF NOT EXISTS parking_slots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slot_number VARCHAR(12) NOT NULL UNIQUE,
  slot_type ENUM('regular','accessible','electric') NOT NULL DEFAULT 'regular',
  status ENUM('available','occupied','maintenance') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS parking_records (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  vehicle_number VARCHAR(20) NOT NULL,
  vehicle_type ENUM('car','bike','van','other') NOT NULL DEFAULT 'car',
  driver_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NULL,
  slot_id INT NOT NULL,
  check_in TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  check_out TIMESTAMP NULL,
  fee DECIMAL(10,2) NULL,
  status ENUM('active','completed') NOT NULL DEFAULT 'active',
  CONSTRAINT fk_record_slot FOREIGN KEY (slot_id) REFERENCES parking_slots(id),
  INDEX idx_record_vehicle (vehicle_number),
  INDEX idx_record_status (status),
  INDEX idx_record_checkin (check_in)
);

INSERT IGNORE INTO parking_slots (slot_number, slot_type) VALUES
('A-01','regular'),('A-02','regular'),('A-03','regular'),('A-04','regular'),('A-05','regular'),
('B-01','regular'),('B-02','regular'),('B-03','regular'),('B-04','regular'),('B-05','regular'),
('C-01','accessible'),('C-02','accessible'),('C-03','regular'),('C-04','regular'),('C-05','regular'),
('E-01','electric'),('E-02','electric'),('E-03','electric'),('E-04','electric'),('E-05','electric');
