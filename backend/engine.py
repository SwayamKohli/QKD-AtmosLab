import numpy as np
from config import load_config
from channel import get_attenuation_db_km, channel_transmissivity
from protocols import bb84_rate, cow_rate, plob_bound
from models import SimulationRequest, SimulationResult

class QKDEngine:
    def __init__(self):
        self.cfg = load_config()
        self.eta = self.cfg.system.detector_efficiency
        self.fixed_attenuator_db = 10.0  # Table 2: Optical Attenuator setting

    def _model_qber(self, loss_db: float) -> float:
        """Idealized QBER vs Loss (matches paper's Fig. 12 trend)"""
        return 1e-6 + 0.029 * (1 - 10 ** (-loss_db / 30.0))

    def simulate(self, req: SimulationRequest) -> SimulationResult:
        # 1. Atmospheric Loss
        att_db_km = get_attenuation_db_km(req.weather, req.visibility_km, req.rain_rate_mmhr)
        L_atm = channel_transmissivity(att_db_km, req.distance_m)
        
        # 2. Total Loss: Atmospheric + Fixed Attenuator (or override for figures)
        if req.channel_loss_override_db is not None:
            total_loss_db = req.channel_loss_override_db
        else:
            loss_atm_db = -10 * np.log10(L_atm) if L_atm > 0 else 0.0
            total_loss_db = loss_atm_db + self.fixed_attenuator_db

        L_total = 10 ** (-total_loss_db / 10.0)
        
        Q = L_total * self.eta
        qber = self._model_qber(total_loss_db)

        # 3. Protocol Rates (theoretical per pulse)
        r_bb84 = bb84_rate(Q, qber)
        r_cow = cow_rate(Q, qber)
        r_plob = plob_bound(L_total)

        # 4. Scale to kbps + Apply OptiSystem calibration factor
        base_scale = self.cfg.system.pulse_repetition_rate_ghz * 1e9 / 1000.0
        net_scale = base_scale * self.cfg.system.net_rate_scaling_factor

        return SimulationResult(
            channel_loss_db=round(total_loss_db, 2),
            transmissivity=round(L_total, 6),
            qber=round(qber, 6),
            skr_bb84_kbps=round(r_bb84 * net_scale, 2),
            skr_cow_kbps=round(r_cow * net_scale, 2),
            skr_plob_kbps=round(r_plob * net_scale, 2),
            received_power_dbm=round(self.cfg.system.tx_power_dbm - total_loss_db, 2)
        )