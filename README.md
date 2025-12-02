# The Iron Pizzeria 🍕

A Game of Thrones themed pizza ordering application with a React frontend, Node.js backend, and PostgreSQL database, deployed on Kubernetes.

## Architecture Overview

```mermaid
flowchart TB
    subgraph Internet
        User[👤 Customer]
        Admin[👨‍💼 Staff]
    end

    subgraph Kubernetes Cluster
        subgraph Ingress Layer
            Traefik[Traefik Ingress Controller]
        end

        subgraph Frontend
            FE1[pizzapp-frontend-1]
            FE2[pizzapp-frontend-2]
        end

        subgraph Backend
            BE1[pizzapp-backend-1]
            BE2[pizzapp-backend-2]
        end

        subgraph Database
            PG[(PostgreSQL)]
        end
    end

    User -->|HTTPS| Traefik
    Admin -->|HTTPS| Traefik
    Traefik -->|pizza.ltu-m7011e-johan.se| FE1
    Traefik -->|pizza.ltu-m7011e-johan.se| FE2
    Traefik -->|api.pizza.ltu-m7011e-johan.se| BE1
    Traefik -->|api.pizza.ltu-m7011e-johan.se| BE2
    FE1 & FE2 -->|API calls| BE1 & BE2
    BE1 & BE2 -->|SQL| PG
```

## Component Diagram

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React)"]
        App[App.jsx<br/>Menu & Order Form]
        Admin[Admin.jsx<br/>Order Management]
    end

    subgraph Backend["Backend (Node.js)"]
        Express[Express Server]
        Routes[API Routes]
        PGClient[PostgreSQL Client]
    end

    subgraph Database["Database"]
        Orders[(orders table)]
    end

    App -->|POST /api/orders| Routes
    Admin -->|GET /api/orders| Routes
    Admin -->|PATCH /api/orders/:id/status| Routes
    Routes --> PGClient
    PGClient --> Orders
```

## Data Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant F as Frontend
    participant B as Backend API
    participant D as PostgreSQL

    C->>F: Select pizzas & enter address
    C->>F: Click "Send the Raven"
    F->>B: POST /api/orders
    B->>D: INSERT INTO orders
    D-->>B: Return order with ID
    B-->>F: Return order JSON
    F-->>C: Show confirmation

    Note over C,D: Staff views orders

    C->>F: Navigate to /admin
    F->>B: GET /api/orders
    B->>D: SELECT * FROM orders
    D-->>B: Return all orders
    B-->>F: Return orders JSON
    F-->>C: Display order list
```

## Database Schema

```mermaid
erDiagram
    ORDERS {
        int id PK
        varchar customer_name
        varchar street
        varchar city
        varchar phone
        jsonb items
        decimal total
        varchar status
        timestamp created_at
    }
```

### Orders Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | SERIAL | Primary key |
| `customer_name` | VARCHAR(255) | Customer's name |
| `street` | VARCHAR(255) | Delivery street address |
| `city` | VARCHAR(255) | Delivery city |
| `phone` | VARCHAR(50) | Contact phone number |
| `items` | JSONB | Array of ordered pizzas |
| `total` | DECIMAL(10,2) | Order total in SEK |
| `status` | VARCHAR(50) | Order status (pending/preparing/ready/delivered) |
| `created_at` | TIMESTAMP | Order creation timestamp |

## Deployment Architecture

```mermaid
flowchart TB
    subgraph Developer
        Code[Source Code]
        Docker[Docker Build]
    end

    subgraph "Docker Hub"
        FEImage[johan/pizza:latest]
        BEImage[johan/pizza-backend:latest]
    end

    subgraph "Kubernetes"
        subgraph "Helm Charts"
            HelmFE[pizzapp]
            HelmBE[pizzapp-backend]
        end

        subgraph "Workloads"
            DeployFE[Frontend Deployment]
            DeployBE[Backend Deployment]
            DeployPG[PostgreSQL Deployment]
        end

        subgraph "Networking"
            SvcFE[Frontend Service]
            SvcBE[Backend Service]
            SvcPG[PostgreSQL Service]
            Ingress[Ingress Resources]
        end

        subgraph "TLS"
            CertManager[cert-manager]
            LetsEncrypt[Let's Encrypt]
        end
    end

    Code --> Docker
    Docker --> FEImage
    Docker --> BEImage
    FEImage --> DeployFE
    BEImage --> DeployBE
    HelmFE --> DeployFE
    HelmBE --> DeployBE
    HelmBE --> DeployPG
    DeployFE --> SvcFE
    DeployBE --> SvcBE
    DeployPG --> SvcPG
    SvcFE & SvcBE --> Ingress
    Ingress --> CertManager
    CertManager --> LetsEncrypt
```

## Project Structure

```
pizzapp/
├── src/                    # Frontend source
│   ├── App.jsx            # Main order page
│   ├── Admin.jsx          # Staff order management
│   ├── App.css            # Styles (GoT theme)
│   └── main.jsx           # React entry point
├── backend/               # Backend source
│   ├── server.js          # Express API server
│   ├── package.json       # Backend dependencies
│   └── Dockerfile         # Backend container
├── helm/
│   ├── pizzapp/           # Frontend Helm chart
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   └── templates/
│   └── pizzapp-backend/   # Backend Helm chart
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
│           ├── deployment.yaml
│           ├── service.yaml
│           ├── ingress.yaml
│           └── postgresql.yaml
├── Dockerfile             # Frontend container
├── nginx.conf             # Nginx config for SPA
├── package.json           # Frontend dependencies
└── .env.production        # Production API URL
```

## API Endpoints

```mermaid
flowchart LR
    subgraph "API Routes"
        Health[GET /health]
        Create[POST /api/orders]
        List[GET /api/orders]
        Get[GET /api/orders/:id]
        Update[PATCH /api/orders/:id/status]
        Delete[DELETE /api/orders/:id]
    end
```

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/api/orders` | Create new order |
| `GET` | `/api/orders` | List all orders |
| `GET` | `/api/orders/:id` | Get single order |
| `PATCH` | `/api/orders/:id/status` | Update order status |
| `DELETE` | `/api/orders/:id` | Delete order |

## Order Status Flow

```mermaid
stateDiagram-v2
    [*] --> pending: Order placed
    pending --> preparing: Staff starts cooking
    preparing --> ready: Pizza ready
    ready --> delivered: Order delivered
    delivered --> [*]
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React Router, Vite |
| Backend | Node.js 20, Express 4 |
| Database | PostgreSQL 16 |
| Container | Docker, nginx |
| Orchestration | Kubernetes, Helm |
| Ingress | Traefik |
| TLS | cert-manager, Let's Encrypt |

## URLs

| Service | URL |
|---------|-----|
| Frontend | https://pizza.ltu-m7011e-johan.se |
| Admin Panel | https://pizza.ltu-m7011e-johan.se/admin |
| Backend API | https://api.pizza.ltu-m7011e-johan.se |

## Local Development

```bash
# Frontend
npm install
npm run dev

# Backend
cd backend
npm install
npm run dev
```

## Build & Deploy

```bash
# Build frontend
docker buildx build --platform linux/amd64 -t johan/pizza:latest --push .

# Build backend
docker buildx build --platform linux/amd64 -t johan/pizza-backend:latest --push ./backend

# Deploy frontend
helm upgrade --install pizzapp ./helm/pizzapp

# Deploy backend + PostgreSQL
helm upgrade --install pizzapp-backend ./helm/pizzapp-backend
```

## Menu

| Pizza | Description | Price |
|-------|-------------|-------|
| The Stark | Tomatsås, ost - Winter is coming | 95 kr |
| The Lannister | Skinka - A Lannister always pays | 100 kr |
| The Targaryen | Skinka, champinjoner - Fire & Blood | 105 kr |
| Khaleesi's Feast | Skinka, ananas - Mother of Dragons | 105 kr |
| Dothraki Rider | Kebab, lök, feferoni | 120 kr |
| The Wall | Calzone - Night gathers | 115 kr |
| Iron Throne | Skinka, räkor, musslor, champinjoner | 125 kr |
| Garden of Highgarden | Vegetarian | 110 kr |
| Greyjoy's Catch | Räkor, musslor - What is dead may never die | 120 kr |
| Wildfire | Kyckling, curry - Burn them all | 115 kr |
| The Night's Watch | Bacon, ägg, lök | 110 kr |
| King's Landing | Oxfilé special - Fit for a king | 135 kr |

---

*"When you play the game of pizzas, you win or you starve."*
