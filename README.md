# COMP3322 — Modern Technologies on the World Wide Web (HKU)

Coursework for **COMP3322B** at the University of Hong Kong, covering the
progression from static markup to a full client/server web stack. The repo
holds the four assignments (A1–A4) plus a Dockerized PHP/MySQL development
environment used to run them locally.

## Tech stack

| Area        | Technologies                                        |
| ----------- | --------------------------------------------------- |
| Front end   | HTML5, CSS3 (responsive), vanilla JavaScript, AJAX  |
| Back end    | PHP 8.3 (Apache), Node.js, Express 5                |
| Databases   | MySQL, MongoDB (Mongoose)                           |
| Tooling     | Docker, Docker Compose, phpMyAdmin                  |

## Assignments

### A1 — Responsive static page
Hand-written **HTML/CSS** page with a responsive layout (desktop / iPhone X /
iPhone 5 breakpoints). See `A1/Assignment1/` for the solution and
`A1/ASS1/screencapture/` for the target renderings.

### A2 — Client-side flight lookup
A flight-information search UI (`A2/index.html`, `flight.js`, `flight.css`)
that issues **AJAX** requests to a PHP proxy (`flight.php`) which forwards the
query (language, cargo, arrival, date) and returns JSON. IATA airport data is
bundled in `iata.json`.

### A3 — AJAX chat application
A login + real-time-style chat app backed by **PHP and MySQL**:
- `login.php` / `login.js` / `login.css` — registration & login restricted to
  `@connect.hku.hk` emails, sessions via PDO.
- `chat.php` / `chatmsg.php` / `chat.js` — posting and polling messages.
- `account.sql`, `message.sql` — schema for the user and message tables.

### A4 — REST API over MongoDB
An **Express 5 + Mongoose** service (`A4/comp3322_ass4_solution/`) exposing a
read-only Cities API over a MongoDB collection imported from `cities5000.csv`:

| Method | Endpoint                                   | Purpose                          |
| ------ | ------------------------------------------ | -------------------------------- |
| GET    | `/cities/v1/all`                           | All cities                       |
| GET    | `/cities/v1/alpha`                         | List by Alpha-2 country code     |
| GET    | `/cities/v1/alpha/:code`                   | Cities in a given country        |
| GET    | `/cities/v1/timezone`                      | List timezones                   |
| GET    | `/cities/v1/timezone/:zone`                | Cities in a timezone             |
| GET    | `/cities/v1/:city`                         | Look up a city by name           |

See `A4/comp3322_ass4_solution/README_submit_steps.txt` for the
`mongoimport` / `mongoexport` workflow.

## Local development environment

`docker-compose.yml` brings up a three-container stack:

| Service    | Image                  | Port (host) | Notes                          |
| ---------- | ---------------------- | ----------- | ------------------------------ |
| `www`      | `php:8.3-rc-apache`    | `9080`      | Serves `./public_html`, mysqli |
| `mydb`     | `mysql`                | `3306`      | Database `db3322`              |
| `dbadmin`  | `phpmyadmin`           | `9000`      | Web DB admin                   |

```bash
# start the stack
docker compose up -d

# web root      -> http://localhost:9080
# phpMyAdmin    -> http://localhost:9000   (host: mydb)
```

Drop the PHP assignments (A2/A3) into `public_html/` to serve them. The A4
Express app runs separately against its own MongoDB instance (see its submit
steps).

## Repository layout

```
.
├── A1/   Responsive HTML/CSS page
├── A2/   AJAX flight lookup (JS + PHP proxy)
├── A3/   AJAX chat app (PHP + MySQL)
├── A4/   Cities REST API (Express + MongoDB)
├── public_html/        Apache web root (mounted into the www container)
├── docker-compose.yml  PHP + MySQL + phpMyAdmin dev stack
└── Dockerfile          PHP 8.3 / Apache image with mysqli
```

## Notes

Course materials and assignment specs (the bundled PDFs) belong to HKU and are
included here for reference only. This repository is for personal coursework
and learning.
