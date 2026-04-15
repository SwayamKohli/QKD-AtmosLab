import numpy as np

def binary_entropy(qber: float) -> float:
    """Eq. 20: H(q) = -q·log2(q) - (1-q)·log2(1-q)"""
    if qber <= 0 or qber >= 1: return 0.0
    return -qber * np.log2(qber) - (1 - qber) * np.log2(1 - qber)

def bb84_rate(Q: float, qber: float) -> float:
    """Eq. 19: R_BB84 = Q·(1 - 2·H(QBER))"""
    return max(0.0, Q * (1 - 2 * binary_entropy(qber)))

def cow_rate(Q: float, qber: float, f_leak: float = 0.1) -> float:
    """Eq. 23: R_COW = Q·(1 - f_leak)·(1 - 2·H(QBER))"""
    return max(0.0, Q * (1 - f_leak) * (1 - 2 * binary_entropy(qber)))

def plob_bound(L: float) -> float:
    """Eq. 25: R_PLOB = -log2(1 - L)"""
    L_safe = min(L, 0.999999)
    return max(0.0, -np.log2(1 - L_safe))