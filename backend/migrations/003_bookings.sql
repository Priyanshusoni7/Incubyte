CREATE TABLE bookings (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 event_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 tickets INT NOT NULL CHECK (tickets > 0),
 unit_price DECIMAL(12,2) NOT NULL,
 total_price DECIMAL(22,2) NOT NULL,
 booked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 status ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
 cancelled_at DATETIME(3),
 FOREIGN KEY (user_id) REFERENCES users(id),
 FOREIGN KEY (event_id) REFERENCES events(id),
 INDEX(event_id,status), INDEX(user_id,booked_at,id)
) ENGINE=InnoDB
