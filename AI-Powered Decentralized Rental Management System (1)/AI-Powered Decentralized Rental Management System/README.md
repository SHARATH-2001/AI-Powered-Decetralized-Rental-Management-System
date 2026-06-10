# 🏠 ResiRent — AI-Powered Decentralized Rental Management System

> A production-ready, full-stack rental platform combining FastAPI, React + Vite, Hardhat smart contracts, and an AI tenant scoring engine.

---

## 📐 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React + Vite)                 │
│  Login / Register → Dashboard → PropertyList → RentalRequests  │
│  Services: Axios (REST) + ethers.js (MetaMask / blockchain)     │
└───────────────────────┬────────────────────────┬────────────────┘
                        │ HTTP REST              │ ethers.js
              ┌─────────▼──────────┐   ┌────────▼────────────────┐
              │   FastAPI Backend   │   │  Ethereum (Hardhat)      │
              │   SQLite + JWT      │   │  RentalAgreement.sol     │
              │   AI Scoring Model  │   │  payRent()               │
              └─────────────────────┘   │  terminateAgreement()    │
                                        └─────────────────────────┘
```

---

## 🗂️ Project Structure

```
AI-Powered Decentralized Rental Management System/
├── backend/
│   ├── main.py              # FastAPI app, CORS, router registration
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # ORM models: User, Property, Rental
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── auth.py              # JWT utils, password hashing, role guards
│   ├── routes/
│   │   ├── user.py          # /register, /login, /me
│   │   ├── property.py      # /property CRUD
│   │   └── rental.py        # /rental apply/approve/pay
│   ├── ai/
│   │   └── model.py         # predict_tenant_score() ML function
│   ├── requirements.txt
│   └── .env
│
├── blockchain/
│   ├── contracts/
│   │   └── RentalAgreement.sol   # Solidity contract
│   ├── scripts/
│   │   └── deploy.js             # Hardhat deploy script
│   ├── test/
│   │   └── RentalAgreement.test.js
│   ├── hardhat.config.js
│   ├── package.json
│   └── .env
│
└── frontend/
    ├── src/
    │   ├── App.jsx               # Router + route guards
    │   ├── main.jsx
    │   ├── index.css             # Tailwind + glass-morphism design system
    │   ├── context/
    │   │   └── AuthContext.jsx   # JWT + user state provider
    │   ├── services/
    │   │   ├── api.js            # Axios instance + all API calls
    │   │   └── blockchain.js     # ethers.js: connect, deploy, pay
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── PropertyCard.jsx
    │   │   ├── ScoreBadge.jsx    # Circular AI score ring
    │   │   └── Modal.jsx
    │   └── pages/
    │       ├── Login.jsx
    │       ├── Register.jsx
    │       ├── Dashboard.jsx     # Role-aware landlord / tenant view
    │       ├── PropertyList.jsx  # Browse + apply / manage listings
    │       ├── AddProperty.jsx   # Landlord: create listing
    │       └── RentalRequests.jsx # Approve, pay rent, terminate
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    └── .env
```

---

## 🚀 Setup Instructions

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | ≥ 3.10 | https://python.org |
| Node.js | ≥ 18 | https://nodejs.org |
| MetaMask | any | Browser extension |
| Git | any | https://git-scm.com |

---

### 1️⃣ Backend Setup

```bash
# Navigate to backend
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Review and edit environment variables
# backend/.env is pre-configured for local dev — no changes needed

# Start the FastAPI server
uvicorn main:app --reload --port 8000
```

✅ API is now running at **http://localhost:8000**
📖 Swagger docs at **http://localhost:8000/docs**

---

### 2️⃣ Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

✅ Frontend is now running at **http://localhost:5173**

---

### 3️⃣ Blockchain Setup

```bash
cd blockchain

# Install Hardhat + tooling
npm install

# Compile the smart contract
npx hardhat compile

# Terminal 1 — Start local Ethereum node
npx hardhat node

# Terminal 2 — Deploy contract to local node
npx hardhat run scripts/deploy.js --network localhost

# Run contract unit tests
npx hardhat test
```

> After deployment, copy the contract address printed in the console to `frontend/.env`:
> ```
> VITE_CONTRACT_ADDRESS=0xYourContractAddressHere
> ```

---

### 4️⃣ Connect MetaMask to Local Hardhat Network

1. Open MetaMask → **Add Network**
2. Fill in:
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
3. Import a test account using one of the private keys printed by `npx hardhat node`

---

## 🔌 API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/register` | ❌ | Register tenant or landlord |
| `POST` | `/login` | ❌ | Login, receive JWT |
| `GET`  | `/me` | ✅ | Get current user profile |
| `PUT`  | `/me/wallet` | ✅ | Update Ethereum wallet address |

### Properties

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST`   | `/property` | 🏠 Landlord | Create new listing |
| `GET`    | `/property` | ✅ | List all (available) properties |
| `GET`    | `/property/mine` | 🏠 Landlord | Get own properties |
| `GET`    | `/property/{id}` | ✅ | Get property by ID |
| `PUT`    | `/property/{id}/toggle` | 🏠 Landlord | Toggle availability |
| `DELETE` | `/property/{id}` | 🏠 Landlord | Delete listing |

### Rentals

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/rental/apply` | 🧑 Tenant | Apply + run AI score |
| `POST` | `/rental/approve` | 🏠 Landlord | Approve or reject |
| `POST` | `/rental/pay-rent` | 🧑 Tenant | Record rent payment |
| `GET`  | `/rental/my-applications` | 🧑 Tenant | Tenant's applications |
| `GET`  | `/rental/incoming-requests` | 🏠 Landlord | All applications for landlord's properties |
| `POST` | `/rental/{id}/terminate` | 🏠 Landlord | Terminate active lease |

### AI

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/ai/score` | ✅ | Standalone AI score calculation |

---

## 🤖 AI Tenant Scoring Model

The scoring model in `backend/ai/model.py` computes a 0–100 reliability score from:

| Feature | Weight | Range |
|---------|--------|-------|
| Monthly Income | 40% | $0 – $20,000 |
| Credit Score | 40% | 300 – 850 (FICO) |
| Rental History | 20% | 0 – 10 years |

**Recommendation thresholds:**

| Score | Label | Meaning |
|-------|-------|---------|
| 70–100 | ✅ **Approved** | Low-risk tenant |
| 45–69  | ⚠️ **Risky**    | Proceed with caution |
| 0–44   | ❌ **Reject**   | High-risk, not recommended |

**Example:**
```python
from ai.model import predict_tenant_score

result = predict_tenant_score({
    "income": 6000,
    "credit_score": 700,
    "rental_history_years": 4
})
# → {"score": 71.5, "recommendation": "Approved", "details": {...}}
```

---

## ⛓️ Smart Contract

**`RentalAgreement.sol`** — deployed per approved rental.

### Constructor
```solidity
constructor(address _tenant, uint256 _rentAmount, uint256 _durationMonths)
```

### Key Functions

| Function | Access | Description |
|----------|--------|-------------|
| `payRent()` | Tenant | Pay monthly rent in ETH. Auto-completes when all months paid. |
| `terminateAgreement(string reason)` | Landlord | Early termination |
| `getAgreementDetails()` | Public | View all agreement fields |
| `remainingMonths()` | Public | Months left unpaid |
| `withdrawStuckFunds()` | Landlord | Emergency ETH withdrawal |

### Events
- `AgreementCreated(landlord, tenant, rentAmount, durationMonths, startTime)`
- `RentPaid(tenant, amount, monthNumber, timestamp)`
- `AgreementTerminated(terminatedBy, timestamp, reason)`

---

## 🔐 Security Notes

- Passwords are hashed with **bcrypt** (passlib)
- JWTs expire after **60 minutes** (configurable in `.env`)
- Smart contract uses **state-change-before-transfer** pattern (reentrancy protection)
- Role guards (`require_landlord`, `require_tenant`) on all sensitive routes
- CORS restricted to `localhost:5173` and `localhost:3000` in dev

---

## 🎨 UI Features

- **Dark glassmorphism** design with indigo/purple palette
- **Circular AI score ring** with colour-coded recommendation
- **Role-aware dashboard** — different views for landlord/tenant
- **MetaMask wallet integration** — connect, deploy contract, pay rent
- **Toast notifications** for all async actions
- **Responsive** — works on mobile and desktop

---

## 🧪 Running Tests

```bash
# Backend (manual — no pytest configured, add as needed)
cd backend && python -c "from ai.model import predict_tenant_score; print(predict_tenant_score({'income':5000,'credit_score':700,'rental_history_years':3}))"

# Smart contract tests (Mocha + Chai via Hardhat)
cd blockchain && npx hardhat test
```

---

## 🔮 Production Checklist

- [ ] Replace SQLite with PostgreSQL
- [ ] Deploy backend to a cloud provider (Railway, Render, EC2)
- [ ] Deploy frontend with `npm run build` + Vercel/Netlify
- [ ] Deploy contract to Sepolia testnet or Ethereum mainnet
- [ ] Set strong `SECRET_KEY` in backend `.env`
- [ ] Copy compiled contract bytecode into `frontend/src/services/blockchain.js`
- [ ] Set `VITE_CONTRACT_ADDRESS` in `frontend/.env`
- [ ] Enable HTTPS everywhere

---

## 📄 License

MIT — feel free to use, modify, and distribute.
