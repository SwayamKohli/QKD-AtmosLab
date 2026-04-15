import numpy as np

def free_space_path_loss(wavelength_nm: float, distance_m: float) -> float:
    """Eq. 2: Geometric path loss (linear scale)"""
    lam = wavelength_nm * 1e-9
    return (lam / (4 * np.pi * distance_m)) ** 2

def kruse_fog_attenuation(wavelength_nm: float, visibility_km: float) -> float:
    """Eq. 4: Fog attenuation coefficient (dB/km)"""
    if visibility_km > 50: q = 1.6
    elif visibility_km > 6: q = 1.3
    else: q = 0.16 * visibility_km + 0.34
    return (3.912 / visibility_km) * ((wavelength_nm / 550) ** (-q))

def marshall_palmer_rain_attenuation(rain_rate_mmhr: float) -> float:
    """Eq. 7: Rain attenuation coefficient (dB/km)"""
    return 0.365 * (rain_rate_mmhr ** 0.63)

def get_attenuation_db_km(weather: str, visibility_km: float = 1.0, rain_rate: float = 0.0) -> float:
    w = weather.lower()
    if w == "clear": return 0.14
    if w == "fog": return kruse_fog_attenuation(700, visibility_km)
    if w == "rain": return marshall_palmer_rain_attenuation(rain_rate)
    raise ValueError(f"Unsupported weather: {weather}")

def channel_transmissivity(attenuation_db_km: float, distance_m: float) -> float:
    """Eq. 21: L_FSO = 10^(-α·d/10)"""
    d_km = distance_m / 1000.0
    return 10 ** (-attenuation_db_km * d_km / 10.0)