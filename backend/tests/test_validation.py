import sys
from pathlib import Path
import pytest
import numpy as np

# Allow imports from backend root
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from engine import QKDEngine
from models import SimulationRequest
from config import load_config

cfg = load_config()
engine = QKDEngine()


def test_bb84_skr_at_10db_loss():
    """Validate against Fig. 13: ~56 kbps at 10 dB loss"""
    req = SimulationRequest(distance_m=450, weather="clear")
    res = engine.simulate(req)

    tol = cfg.validation.tolerance_percent / 100
    expected = cfg.validation.target_bb84_skr_10db_kbps

    assert abs(res.channel_loss_db - 10.0) < 1.5, f"Loss mismatch: {res.channel_loss_db}"
    assert abs(res.skr_bb84_kbps - expected) / expected < tol, f"SKR mismatch: {res.skr_bb84_kbps}"


def test_qber_at_30db_loss():
    """Validate against Fig. 12: ~3% QBER at 30 dB loss"""
    req = SimulationRequest(channel_loss_override_db=30.0)
    res = engine.simulate(req)

    assert res.channel_loss_db == 30.0
    assert abs(res.qber - cfg.validation.target_qber_30db) < 0.005


def test_weather_impact():
    """Fog/Rain should increase attenuation vs Clear"""
    clear = engine.simulate(SimulationRequest(distance_m=300, weather="clear"))
    fog = engine.simulate(SimulationRequest(distance_m=300, weather="fog", visibility_km=0.5))
    rain = engine.simulate(SimulationRequest(distance_m=300, weather="rain", rain_rate_mmhr=25.0))

    assert fog.channel_loss_db > clear.channel_loss_db
    assert rain.channel_loss_db > clear.channel_loss_db


def test_protocol_ranking():
    """BB84 should outperform COW and PLOB at high loss (Fig. 10)"""
    req = SimulationRequest(channel_loss_override_db=30.0)
    res = engine.simulate(req)

    assert res.skr_bb84_kbps > res.skr_cow_kbps > res.skr_plob_kbps


def test_qber_threshold():
    """QBER must remain below 11% for secure key distillation"""
    for loss in [10, 20, 30]:
        req = SimulationRequest(channel_loss_override_db=float(loss))
        res = engine.simulate(req)

        assert res.qber < 0.11, f"QBER {res.qber} exceeds 11% threshold at {loss} dB"


def test_received_power_range():
    """
    Received power validation (Fig. 18 trend)

    Rx power should:
    - decrease with distance
    - be around ~ -27 dBm at ~700 m
    """

    short = engine.simulate(SimulationRequest(distance_m=200, weather="clear"))
    long = engine.simulate(SimulationRequest(distance_m=700, weather="clear"))

    assert short.received_power_dbm > long.received_power_dbm

    # Paper reports roughly -27 to -30 dBm at 700 m
    # Our simplified model allows slightly wider tolerance
    assert -32 <= long.received_power_dbm <= -24