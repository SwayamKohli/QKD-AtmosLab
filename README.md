# QKD-AtmosLab
**Deterministic Simulation of Quantum Key Distribution over Free-Space Optics**

Replicates the Amity University research paper: *"Performance investigation of quantum key distribution system through free-space optics"* (Optik, 2025).

## Tech Stack
- **Backend:** FastAPI, NumPy, SciPy, Pydantic
- **Frontend:** React 18, TypeScript, Recharts, MUI
- **Validation:** Pytest (paper-matched tolerance <2%)

## Core Equations Implemented
- FSO Path Loss: `L_P = (λ / 4πL)²`
- Fog Attenuation (Kruse): `α = (3.912/V)·(λ/550)^(-q)`
- Rain Attenuation (Marshall-Palmer): `A = 0.365·R^0.63`
- BB84 Secure Key Rate: `R = Q·(1 - 2·H(QBER))`

## Quick Start
```bash
# Backend
cd backend && source venv/bin/activate && pip install -r requirements.txt && uvicorn main:app --reload

# Frontend
cd frontend && npm run dev
```