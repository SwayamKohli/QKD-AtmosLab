from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from engine import QKDEngine
from models import SimulationRequest, SimulationResult
import uvicorn

app = FastAPI(
    title="QKD-AtmosLab API",
    description="Deterministic simulation of Quantum Key Distribution over Free-Space Optics",
    version="1.0.0"
)

# CORS Middleware (Allows React frontend on localhost:5173 to call this API)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to ["http://localhost:5173"] in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Engine once
engine = QKDEngine()

@app.get("/health")
def health_check():
    return {"status": "ok", "message": "QKD-AtmosLab API is running"}

@app.post("/simulate", response_model=SimulationResult)
def run_simulation(req: SimulationRequest):
    try:
        if req.distance_m < 0:
            raise HTTPException(status_code=400, detail="Distance must be positive")
        return engine.simulate(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")

@app.get("/protocols")
def get_protocols():
    return {
        "BB84": "Bennett-Brassard 1984. Uses rectilinear & diagonal polarization. Formula: R = Q(1 - 2H(QBER))",
        "COW": "Coherent One-Way. Uses time-bin encoding with decoy states. Formula: R = Q(1-f_leak)(1-2H(QBER))",
        "PLOB": "Pirandola-Laurenza-Ottaviani-Banchi bound. Theoretical max key rate. Formula: K ≤ -log2(1-η)"
    }


@app.get("/simulate/range")
def simulate_range(
    weather: str = "clear",
    visibility_km: float = 1.0,
    rain_rate_mmhr: float = 0.0,
    start_m: int = 200,
    end_m: int = 700,
    step_m: int = 50
):
    """Generate key rate vs distance curve for charting."""
    results = []
    for d in range(start_m, end_m + 1, step_m):
        req = SimulationRequest(
            distance_m=float(d),
            weather=weather,
            visibility_km=visibility_km,      # always a float, never None
            rain_rate_mmhr=rain_rate_mmhr,     # always a float, never None
        )
        res = engine.simulate(req)
        results.append({
            "distance": d,
            "BB84": res.skr_bb84_kbps,
            "COW": res.skr_cow_kbps,
            "PLOB": res.skr_plob_kbps,
        })
    return {"data": results}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)