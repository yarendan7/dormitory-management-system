# Dormitory Management System

SWE488 course project. A web application that lets an administrator manage students, rooms and maintenance requests in one place.

## Features

- Dashboard with live totals, bed occupancy and recent requests
- Student records: add, search, view, edit and delete
- Room list with capacity, occupancy and availability
- Full-room rule: the server rejects a student if the room has no free place
- Maintenance requests with the statuses Pending, In Progress and Completed

## Technologies

PHP (PDO), MariaDB/MySQL, JavaScript, HTML and CSS

## Installation with XAMPP

1. Copy this folder into `htdocs` and name it `DormitoryManagementSystem`.
2. Start Apache and MySQL in the XAMPP control panel.
3. In phpMyAdmin, create a database called `dormitory_db`.
4. Select the database and import `dormitory_db.sql`.
5. Open `http://localhost/DormitoryManagementSystem/`.

Log in with `admin@dormitory.com` and any password.

The connection settings are in `config.php`. The defaults are user `root` with an empty password.

If the import fails with an unknown collation error, your MariaDB version is older than 10.10. Replace `utf8mb4_uca1400_ai_ci` with `utf8mb4_unicode_ci` in the SQL file and import it again.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Login page |
| `pages/` | One HTML file per page |
| `js/layout.js` | Shared menu, header and messages |
| `js/app.js` | Login and dashboard |
| `js/students-db.js` | Student pages |
| `js/modules-db.js` | Room and maintenance pages |
| `api/` | PHP endpoints for students, rooms and maintenance |
| `config.php` | Database connection |
| `dormitory_db.sql` | Database tables and sample data |

## Limitations

This version is for demonstration and should not be used with real student data.

- The login is a demo, and the API can be called without logging in.
- Foreign keys are not declared in the database.
- Rooms can only be added in phpMyAdmin.

## Team

Azad Dağlar, Duygu Karacan, Yaren Dan, Emir Baltacı, Civan Kelbaş

## License of the font

The Schibsted Grotesk font in `fonts/` has its own license, see `fonts/LICENSE.txt`.
