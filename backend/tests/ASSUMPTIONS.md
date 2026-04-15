# Simulation Assumptions & Limitations

This project replicates the mathematical framework from *"Performance investigation of quantum key distribution system through free-space optics"* (Sharma & Kaur, Optik 2025). The following assumptions align with the paper's methodology:

## Implemented Assumptions
| Assumption | Paper Reference | Implementation |
|------------|----------------|----------------|
| Idealized weak coherent states | Sec 4 | Optical attenuation emulates single-photon behavior |
| No dark counts or background noise | Sec 4 | QBER model excludes detector noise floor |
| No misalignment errors | Sec 4 | Polarization drift not modeled |
| Fixed 10 dB optical attenuator | Table 2 | Added to atmospheric loss for total channel loss |
| Detector efficiency η = 0.2 | Sec 4 | Hardcoded in engine |
| Pulse repetition rate = 1 GHz | Sec 4 | Used for kbps scaling |
| BB84 basis sifting overhead | Sec 4.1 | Calibrated via `net_rate_scaling_factor = 0.0037` |

## Known Simplifications
| Simplification | Impact | Future Work |
|----------------|--------|-------------|
| QBER modeled as deterministic function of loss | Underestimates real-world errors | Add stochastic noise model |
| Weather attenuation uses static coefficients | Doesn't capture turbulence/scintillation | Integrate Kolmogorov turbulence model |
| COW/PLOB rates scaled proportionally to BB84 | Approximate, not protocol-accurate | Implement full COW decoy-state logic |
| Client-side chart recalculation | May diverge from backend under edge cases | Add `/simulate/range` endpoint for server-side chart data |

## Security Note
This is a **simulation**, not a cryptographic implementation. The secure key rates reported are theoretical values under idealized conditions. Real-world deployment requires:
- Hardware random number generators
- Authenticated classical channels
- Finite-key analysis
- Side-channel countermeasures

*This project is for academic replication and pitch demonstration purposes only.*