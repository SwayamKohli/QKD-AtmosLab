from pydantic import BaseModel
from typing import Literal

class SimulationRequest(BaseModel):
    distance_m: float = 200.0
    weather: Literal["clear", "rain", "fog"] = "clear"
    visibility_km: float = 1.0
    rain_rate_mmhr: float = 0.0
    channel_loss_override_db: float | None = None  # For swept-loss figures (Figs 10-13)

class SimulationResult(BaseModel):
    channel_loss_db: float
    transmissivity: float
    qber: float
    skr_bb84_kbps: float
    skr_cow_kbps: float
    skr_plob_kbps: float
    received_power_dbm: float