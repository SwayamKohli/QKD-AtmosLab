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
        """
        Idealized QBER vs Loss curve.

        Matches the trend shown in the paper's Fig. 12 where
        QBER increases gradually with channel loss.
        """
        return 1e-6 + 0.029 * (1 - 10 ** (-loss_db / 30.0))

    def simulate(self, req: SimulationRequest) -> SimulationResult:
        # --------------------------------------------------
        # 1. Atmospheric Loss
        # --------------------------------------------------
        att_db_km = get_attenuation_db_km(
            req.weather,
            req.visibility_km,
            req.rain_rate_mmhr
        )

        L_atm = channel_transmissivity(att_db_km, req.distance_m)

        # --------------------------------------------------
        # 2. Total Channel Loss
        # --------------------------------------------------
        if req.channel_loss_override_db is not None:
            total_loss_db = req.channel_loss_override_db
        else:
            loss_atm_db = -10 * np.log10(L_atm) if L_atm > 0 else 0.0
            total_loss_db = loss_atm_db + self.fixed_attenuator_db

        # Convert dB loss → transmissivity
        L_total = 10 ** (-total_loss_db / 10.0)

        # --------------------------------------------------
        # 3. Detection + QBER
        # --------------------------------------------------
        Q = L_total * self.eta
        qber = self._model_qber(total_loss_db)

        # --------------------------------------------------
        # 4. Protocol Secret Key Rates (per pulse)
        # --------------------------------------------------
        r_bb84 = bb84_rate(Q, qber)
        r_cow = cow_rate(Q, qber)

        # Apply calibrated PLOB scaling
        r_plob = plob_bound(
            L_total,
            calibration_factor=self.cfg.system.net_rate_scaling_factor
        )

        # --------------------------------------------------
        # 5. Convert to kbps using system scaling
        # --------------------------------------------------
        base_scale = self.cfg.system.pulse_repetition_rate_ghz * 1e9 / 1000.0
        net_scale = base_scale * self.cfg.system.net_rate_scaling_factor

        # --------------------------------------------------
        # 6. Received Power Calculation (includes system loss)
        # --------------------------------------------------
        total_system_loss_db = (
            total_loss_db + self.cfg.system.additional_system_loss_db
        )

        received_power_dbm = (
            self.cfg.system.tx_power_dbm - total_system_loss_db
        )

        return SimulationResult(
            channel_loss_db=round(total_loss_db, 2),
            transmissivity=round(L_total, 6),
            qber=round(qber, 6),
            skr_bb84_kbps=round(r_bb84 * net_scale, 2),
            skr_cow_kbps=round(r_cow * net_scale, 2),
            skr_plob_kbps=round(r_plob * net_scale, 2),
            received_power_dbm=round(received_power_dbm, 2)
        )