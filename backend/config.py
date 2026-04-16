import yaml
from pathlib import Path
from pydantic import BaseModel


class SystemConfig(BaseModel):
    wavelength_nm: float
    tx_power_dbm: float
    detector_efficiency: float
    pulse_repetition_rate_ghz: float
    data_rate_bps: int

    # Calibration factor aligning theoretical SKR with OptiSystem simulation
    net_rate_scaling_factor: float = 0.0037

    # Additional system losses not explicitly modeled
    # (coupling loss, MZM insertion loss, filter loss, polarization mismatch)
    additional_system_loss_db: float = 20.0


class WeatherConfig(BaseModel):
    clear_attenuation_db_km: float
    fog_attenuation_db_km: float
    rain_attenuation_db_km: float


class ValidationConfig(BaseModel):
    target_bb84_skr_10db_kbps: float
    target_qber_30db: float
    tolerance_percent: float


class AppConfig(BaseModel):
    system: SystemConfig
    weather: WeatherConfig
    validation: ValidationConfig


def load_config(path: str = "config.yaml") -> AppConfig:
    file_path = Path(__file__).parent / path

    with open(file_path, "r") as f:
        return AppConfig(**yaml.safe_load(f))