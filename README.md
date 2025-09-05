
# Rate Limiter Service

A **distributed rate-limiting backend service** built with **Express, Redis, and Postgres**, fully containerized using **Docker Compose**.  
This service prevents API abuse by enforcing configurable request limits per user/route and stores metrics for monitoring blocked requests.

---

## Features
-  **Configurable rate limits** (e.g., `100 requests/min` or `5 requests/10s`)
- **High-performance counters** using Redis
- **Persistent metrics** stored in Postgres
- Blocked request tracking for analytics (`/metrics/blocked-24h`)
- Fully containerized with Docker Compose (API + Redis + Postgres)

---

## Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/your-username/rate-limiter-service.git
cd rate-limiter-service
````

### 2. Create `.env` file

```env
POSTGRES_USER=admin
POSTGRES_PASSWORD=secret
POSTGRES_DB=ratelimiter
```

### 3. Start services

```bash
docker compose up --build
```

API runs on: [http://localhost:8080](http://localhost:8080)

---

## 🔍 API Endpoints

### Health Check

```bash
curl http://localhost:8080/health
# -> "ok"
```

### Rate-Limited Route (100/min default)

```bash
for i in {1..105}; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/test; done
# Expect ~100 "200", then "429 Too Many Requests"
```

### Stricter Route (5 requests / 10s)

```bash
for i in {1..7}; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/burst; done
# Expect ~5 "200", then "429"
```

### Metrics (blocked requests in last 24h)

```bash
curl http://localhost:8080/metrics/blocked-24h
# Example response:
# {
#   "window": "24h",
#   "data": [
#     { "route": "/burst", "blocks": 10 },
#     { "route": "/test", "blocks": 10 }
#   ]
# }
```

---

## Tech Stack

* **Express.js** – REST API
* **Redis** – Fast in-memory counters
* **Postgres** – Persistent analytics storage
* **Docker Compose** – Container orchestration

---

## Project Structure

```
.
├── src/               # Express API source code
├── dist/              # Compiled output
├── docker-compose.yml # Multi-service setup (API + Redis + Postgres)
├── Dockerfile         # API build instructions
├── .env               # Environment variables (not committed)
└── README.md          # Project docs
```

---

## Author

Built by [Divyam Sirswal](https://github.com/Divyamsirswal) 
