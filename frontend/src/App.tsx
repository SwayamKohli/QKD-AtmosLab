import { useState, useEffect, useRef, useCallback } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Activity, Cloud, Droplets, Sun, Zap, Ruler, Play, RotateCcw, Radio } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

interface SimulationResult {
  channel_loss_db: number;
  transmissivity: number;
  qber: number;
  skr_bb84_kbps: number;
  skr_cow_kbps: number;
  skr_plob_kbps: number;
  received_power_dbm: number;
}

type Weather = 'clear' | 'rain' | 'fog';

// ─── Weather Background ─────────────────────────────────────────────────────

function WeatherBackground({ weather }: { weather: Weather }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };
    window.addEventListener('resize', resize);

    // Particles for clear sky
    const stars = Array.from({ length: 120 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.2 + 0.2,
      a: Math.random(),
      speed: Math.random() * 0.003 + 0.001,
      phase: Math.random() * Math.PI * 2,
    }));

    // Rain drops
    const drops = Array.from({ length: 180 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: Math.random() * 18 + 8,
      speed: Math.random() * 4 + 6,
      a: Math.random() * 0.35 + 0.1,
    }));

    // Fog wisps
    const wisps = Array.from({ length: 8 }, (_, i) => ({
      x: (i / 8) * w,
      y: Math.random() * h,
      r: Math.random() * 200 + 120,
      speedX: (Math.random() - 0.5) * 0.25,
      a: Math.random() * 0.06 + 0.02,
    }));

    let t = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      t += 0.016;

      if (weather === 'clear') {
        // Deep space gradient
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0a0c10');
        grad.addColorStop(1, '#0e1218');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle horizontal light beam
        const beam = ctx.createLinearGradient(0, h * 0.4, 0, h * 0.6);
        beam.addColorStop(0, 'rgba(120,220,210,0)');
        beam.addColorStop(0.5, 'rgba(120,220,210,0.025)');
        beam.addColorStop(1, 'rgba(120,220,210,0)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, w, h);

        // Stars
        stars.forEach((s) => {
          s.phase += s.speed;
          const alpha = s.a * (0.5 + 0.5 * Math.sin(s.phase));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200,230,240,${alpha})`;
          ctx.fill();
        });
      } else if (weather === 'rain') {
        // Dark stormy gradient
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#080a0d');
        grad.addColorStop(1, '#0b0e14');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Rain drops
        drops.forEach((d) => {
          d.y += d.speed;
          d.x -= 0.5;
          if (d.y > h) { d.y = -20; d.x = Math.random() * w; }
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + 1, d.y + d.len);
          ctx.strokeStyle = `rgba(140,190,210,${d.a})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        });

        // Watery shimmer at bottom
        for (let x = 0; x < w; x += 3) {
          const wave = Math.sin(x * 0.04 + t * 1.5) * 2;
          ctx.beginPath();
          ctx.rect(x, h - 3 + wave, 2, 2);
          ctx.fillStyle = `rgba(100,160,190,${0.04 + Math.random() * 0.02})`;
          ctx.fill();
        }
      } else if (weather === 'fog') {
        // Misty grey base
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0c0d0f');
        grad.addColorStop(1, '#111316');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Drifting fog wisps
        wisps.forEach((wp) => {
          wp.x += wp.speedX;
          if (wp.x > w + wp.r) wp.x = -wp.r;
          if (wp.x < -wp.r) wp.x = w + wp.r;
          const pulse = 0.6 + 0.4 * Math.sin(t * 0.3 + wp.x * 0.005);
          const grad2 = ctx.createRadialGradient(wp.x, wp.y, 0, wp.x, wp.y, wp.r);
          grad2.addColorStop(0, `rgba(160,170,175,${wp.a * pulse})`);
          grad2.addColorStop(1, 'rgba(160,170,175,0)');
          ctx.fillStyle = grad2;
          ctx.fillRect(0, 0, w, h);
        });
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [weather]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}

// ─── Metric Card ────────────────────────────────────────────────────────────

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  accent: string;
  sub?: string;
}

function MetricCard({ icon, label, value, unit, accent, sub }: MetricCardProps) {
  return (
    <div
      style={{
        background: 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 14,
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        transition: 'border-color 0.3s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
        <span style={{ color: accent, display: 'flex', opacity: 0.85 }}>{icon}</span>
        <span
          style={{
            fontSize: 11,
            letterSpacing: '0.12em',
            color: 'rgba(255,255,255,0.38)',
            textTransform: 'uppercase',
            fontFamily: '"IBM Plex Mono", monospace',
          }}
        >
          {label}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
        <span
          style={{
            fontSize: 26,
            fontFamily: '"IBM Plex Mono", monospace',
            fontWeight: 400,
            color: 'rgba(255,255,255,0.9)',
            letterSpacing: '-0.02em',
          }}
        >
          {value}
        </span>
        <span
          style={{
            fontSize: 11,
            color: 'rgba(255,255,255,0.3)',
            fontFamily: '"IBM Plex Mono", monospace',
          }}
        >
          {unit}
        </span>
      </div>
      {sub && (
        <div
          style={{
            fontSize: 11,
            color: 'rgba(255,255,255,0.25)',
            fontFamily: '"IBM Plex Sans", sans-serif',
            letterSpacing: '0.02em',
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

// ─── Custom Chart Tooltip ───────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'rgba(14,15,17,0.95)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 8,
        padding: '10px 14px',
        fontFamily: '"IBM Plex Mono", monospace',
        fontSize: 12,
      }}
    >
      <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>{label} m</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.stroke, display: 'flex', gap: 10, marginBottom: 2 }}>
          <span style={{ opacity: 0.7 }}>{p.dataKey}</span>
          <span>{Number(p.value).toFixed(2)} kbps</span>
        </div>
      ))}
    </div>
  );
}

// ─── Range Slider ───────────────────────────────────────────────────────────

function LabSlider({
  label,
  icon,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ marginBottom: 22 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ color: 'rgba(255,255,255,0.3)', display: 'flex' }}>{icon}</span>
          <span
            style={{
              fontSize: 12,
              color: 'rgba(255,255,255,0.45)',
              letterSpacing: '0.08em',
              fontFamily: '"IBM Plex Sans", sans-serif',
            }}
          >
            {label}
          </span>
        </div>
        <span
          style={{
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: 13,
            color: 'rgba(255,255,255,0.75)',
          }}
        >
          {value}
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginLeft: 3 }}>{unit}</span>
        </span>
      </div>
      <div style={{ position: 'relative', height: 20, display: 'flex', alignItems: 'center' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 2,
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 2,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            width: `${pct}%`,
            height: 2,
            background: 'rgba(100,220,200,0.5)',
            borderRadius: 2,
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            width: '100%',
            opacity: 0,
            cursor: 'pointer',
            height: 20,
            margin: 0,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: `calc(${pct}% - 6px)`,
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: 'rgba(100,220,200,0.9)',
            border: '2px solid rgba(14,15,17,0.8)',
            pointerEvents: 'none',
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 5,
          fontSize: 10,
          color: 'rgba(255,255,255,0.18)',
          fontFamily: '"IBM Plex Mono", monospace',
        }}
      >
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────

export default function App() {
  const [distance, setDistance] = useState(450);
  const [weather, setWeather] = useState<Weather>('clear');
  const [visibility, setVisibility] = useState(1.0);
  const [rainRate, setRainRate] = useState(0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [chartLoading, setChartLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [chartData, setChartData] = useState<{ distance: number; BB84: number; COW: number; PLOB: number }[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch chart range data from backend ─────────────────────────────────────
  const fetchChartData = useCallback(async (
    w: Weather,
    vis: number,
    rain: number
  ) => {
    setChartLoading(true);
    try {
      const params = new URLSearchParams({
        weather: w,
        visibility_km: String(vis),
        rain_rate_mmhr: String(rain),
        start_m: '200',
        end_m: '700',
        step_m: '50',
      });
      const res = await axios.get(`${API_BASE}/simulate/range?${params}`);
      setChartData(res.data.data);
    } catch (err) {
      console.error('Chart range fetch failed:', err);
    } finally {
      setChartLoading(false);
    }
  }, []);

  // Debounced re-fetch whenever weather params change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchChartData(weather, visibility, rainRate);
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [weather, visibility, rainRate, fetchChartData]);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/simulate`, {
        distance_m: distance,
        weather,
        visibility_km: weather === 'fog' ? visibility : undefined,
        rain_rate_mmhr: weather === 'rain' ? rainRate : undefined,
      });
      setResult(res.data);
      setHasRun(true);
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setDistance(450);
    setWeather('clear');
    setVisibility(1.0);
    setRainRate(0);
    setResult(null);
    setHasRun(false);
    fetchChartData('clear', 1.0, 0);
  };

  const weatherIcons: Record<Weather, React.ReactNode> = {
    clear: <Sun size={15} />,
    rain: <Droplets size={15} />,
    fog: <Cloud size={15} />,
  };

  const weatherLabels: Record<Weather, string> = {
    clear: 'Clear Atmosphere',
    rain: 'Rain',
    fog: 'Fog / Low Visibility',
  };

  return (
    <>
      {/* Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500&family=IBM+Plex+Sans:wght@300;400;500&display=swap"
        rel="stylesheet"
      />

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0e0f11; min-height: 100vh; overflow-x: hidden; }
        #root { position: relative; }

        .weather-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 9px 14px; border-radius: 8px; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.07);
          background: rgba(255,255,255,0.03);
          color: rgba(255,255,255,0.45);
          font-family: 'IBM Plex Sans', sans-serif;
          font-size: 12px; letter-spacing: 0.04em;
          transition: all 0.2s;
        }
        .weather-btn:hover { border-color: rgba(255,255,255,0.15); color: rgba(255,255,255,0.7); }
        .weather-btn.active {
          background: rgba(100,220,200,0.08);
          border-color: rgba(100,220,200,0.25);
          color: rgba(100,220,200,0.9);
        }

        .run-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          width: 100%; padding: 13px;
          background: rgba(100,220,200,0.1);
          border: 1px solid rgba(100,220,200,0.25);
          border-radius: 10px; cursor: pointer;
          color: rgba(100,220,200,0.9);
          font-family: 'IBM Plex Sans', sans-serif;
          font-size: 13px; font-weight: 500; letter-spacing: 0.06em;
          transition: all 0.2s;
        }
        .run-btn:hover:not(:disabled) { background: rgba(100,220,200,0.15); border-color: rgba(100,220,200,0.4); }
        .run-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .reset-btn {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          padding: 13px 16px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 10px; cursor: pointer;
          color: rgba(255,255,255,0.3);
          font-family: 'IBM Plex Sans', sans-serif;
          font-size: 13px;
          transition: all 0.2s;
        }
        .reset-btn:hover { border-color: rgba(255,255,255,0.15); color: rgba(255,255,255,0.5); }

        .glass-panel {
          background: rgba(255,255,255,0.04);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 14px;
        }

        .panel-label {
          font-size: 10px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.22);
          font-family: 'IBM Plex Mono', monospace;
          margin-bottom: 16px;
        }

        @keyframes pulse-dot {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>

      <WeatherBackground weather={weather} />

      {/* Layout */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Nav */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 32px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            background: 'rgba(14,15,17,0.6)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: 'rgba(100,220,200,0.12)',
                border: '1px solid rgba(100,220,200,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Radio size={14} color="rgba(100,220,200,0.9)" />
            </div>
            <div>
              <div
                style={{
                  fontFamily: '"IBM Plex Mono", monospace',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.85)',
                  letterSpacing: '0.04em',
                }}
              >
                QKD-AtmosLab
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: 'rgba(255,255,255,0.25)',
                  letterSpacing: '0.1em',
                  fontFamily: '"IBM Plex Sans", sans-serif',
                  textTransform: 'uppercase',
                }}
              >
                Quantum Free-Space Optical Simulator
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: loading ? '#f6a623' : hasRun ? 'rgba(100,220,200,0.8)' : 'rgba(255,255,255,0.2)',
                animation: loading ? 'pulse-dot 1s infinite' : 'none',
              }}
            />
            <span
              style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.25)',
                fontFamily: '"IBM Plex Mono", monospace',
                letterSpacing: '0.06em',
              }}
            >
              {loading ? 'PROPAGATING' : hasRun ? 'READY' : 'STANDBY'}
            </span>
          </div>
        </header>

        {/* Main content */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '300px 1fr',
            gap: 16,
            padding: '20px 24px 24px',
            flex: 1,
            maxWidth: 1280,
            width: '100%',
            margin: '0 auto',
          }}
        >
          {/* ── Left Panel ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Distance */}
            <div className="glass-panel" style={{ padding: '20px 22px' }}>
              <div className="panel-label">Channel Parameters</div>
              <LabSlider
                label="Link Distance"
                icon={<Ruler size={13} />}
                value={distance}
                min={200}
                max={700}
                step={10}
                unit="m"
                onChange={setDistance}
              />
            </div>

            {/* Weather */}
            <div className="glass-panel" style={{ padding: '20px 22px' }}>
              <div className="panel-label">Atmospheric Condition</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                {(['clear', 'rain', 'fog'] as Weather[]).map((w) => (
                  <button
                    key={w}
                    className={`weather-btn${weather === w ? ' active' : ''}`}
                    onClick={() => setWeather(w)}
                  >
                    {weatherIcons[w]}
                    <span>{weatherLabels[w]}</span>
                  </button>
                ))}
              </div>

              {weather === 'fog' && (
                <LabSlider
                  label="Visibility"
                  icon={<Cloud size={13} />}
                  value={visibility}
                  min={0.1}
                  max={10}
                  step={0.1}
                  unit="km"
                  onChange={setVisibility}
                />
              )}
              {weather === 'rain' && (
                <LabSlider
                  label="Rain Rate"
                  icon={<Droplets size={13} />}
                  value={rainRate}
                  min={0}
                  max={100}
                  step={1}
                  unit="mm/hr"
                  onChange={setRainRate}
                />
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="run-btn" onClick={runSimulation} disabled={loading}>
                <Play size={14} />
                {loading ? 'Simulating…' : 'Run Simulation'}
              </button>
              <button className="reset-btn" onClick={handleReset}>
                <RotateCcw size={13} />
              </button>
            </div>

            {/* Loading state */}
            {loading && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '10px',
                  fontSize: 11,
                  fontFamily: '"IBM Plex Mono", monospace',
                  color: 'rgba(100,220,200,0.5)',
                  letterSpacing: '0.1em',
                }}
              >
                Quantum Channel Propagating…
              </div>
            )}

            {/* Wavelength info */}
            <div className="glass-panel" style={{ padding: '14px 18px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px 0',
                  fontFamily: '"IBM Plex Mono", monospace',
                }}
              >
                {[
                  ['λ', '700 nm'],
                  ['P_tx', '3.0 dBm'],
                  ['η_det', '0.20'],
                  ['f_rep', '1.0 GHz'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', marginBottom: 2 }}>{k}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right Panel ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Metric cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 10,
              }}
            >
              <MetricCard
                icon={<Activity size={14} />}
                label="QBER"
                value={result ? result.qber.toFixed(5) : '—'}
                unit=""
                accent="rgba(100,220,200,0.8)"
                sub="Quantum Bit Error Rate"
              />
              <MetricCard
                icon={<Zap size={14} />}
                label="BB84 Key Rate"
                value={result ? result.skr_bb84_kbps.toFixed(2) : '—'}
                unit="kbps"
                accent="rgba(100,220,200,0.6)"
                sub="Secure key rate"
              />
              <MetricCard
                icon={<Zap size={14} />}
                label="COW Key Rate"
                value={result ? result.skr_cow_kbps.toFixed(2) : '—'}
                unit="kbps"
                accent="rgba(200,170,80,0.7)"
                sub="Coherent one-way"
              />
              <MetricCard
                icon={<Activity size={14} />}
                label="Rx Power"
                value={result ? result.received_power_dbm.toFixed(2) : '—'}
                unit="dBm"
                accent="rgba(160,180,200,0.6)"
                sub="Received optical power"
              />
            </div>

            {/* Secondary metrics row */}
            {result && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <MetricCard
                  icon={<Radio size={14} />}
                  label="Channel Loss"
                  value={result.channel_loss_db.toFixed(2)}
                  unit="dB"
                  accent="rgba(160,180,200,0.5)"
                  sub="Total propagation loss"
                />
                <MetricCard
                  icon={<Activity size={14} />}
                  label="Transmissivity"
                  value={result.transmissivity.toFixed(5)}
                  unit=""
                  accent="rgba(160,180,200,0.5)"
                  sub="Channel η_total"
                />
                <MetricCard
                  icon={<Zap size={14} />}
                  label="PLOB Bound"
                  value={result.skr_plob_kbps.toFixed(2)}
                  unit="kbps"
                  accent="rgba(160,160,160,0.5)"
                  sub="Theoretical maximum"
                />
              </div>
            )}

            {/* Chart */}
            <div className="glass-panel" style={{ padding: '22px 24px', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <div className="panel-label" style={{ marginBottom: 4 }}>
                    Secure Key Rate vs Distance
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'rgba(255,255,255,0.2)',
                      fontFamily: '"IBM Plex Sans", sans-serif',
                      letterSpacing: '0.02em',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    {chartLoading ? (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: 'rgba(100,220,200,0.6)',
                            animation: 'pulse-dot 0.9s infinite',
                          }}
                        />
                        <span style={{ color: 'rgba(100,220,200,0.45)' }}>Fetching channel data…</span>
                      </>
                    ) : (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: 'rgba(100,220,200,0.5)',
                          }}
                        />
                        {weatherLabels[weather]} · {weather === 'clear' ? 'ITU-R' : weather === 'fog' ? 'Kruse model' : 'Marshall-Palmer'} · Log scale · Live from API
                      </>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 14 }}>
                  {[
                    { key: 'BB84', color: 'rgba(100,220,200,0.8)' },
                    { key: 'COW', color: 'rgba(200,170,80,0.8)' },
                    { key: 'PLOB', color: 'rgba(160,170,180,0.6)' },
                  ].map((l) => (
                    <div
                      key={l.key}
                      style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      <div
                        style={{
                          width: l.key === 'PLOB' ? 16 : 20,
                          height: 1.5,
                          background: l.color,
                          borderRadius: 1,
                          ...(l.key === 'PLOB'
                            ? { backgroundImage: `repeating-linear-gradient(90deg, ${l.color} 0px, ${l.color} 4px, transparent 4px, transparent 8px)`, background: 'none' }
                            : {}),
                        }}
                      />
                      <span
                        style={{
                          fontSize: 10,
                          fontFamily: '"IBM Plex Mono", monospace',
                          color: l.color,
                          letterSpacing: '0.06em',
                        }}
                      >
                        {l.key}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                // Manual log10 transform — avoids Recharts scale="log" silently falling back
                // to linear when values span very different orders of magnitude.
                // Strategy: store log10(value) in the chart data, then un-transform in
                // the tick formatter and tooltip so labels always show real kbps values.
                const LOG_FLOOR = 1e-4; // absolute min before we treat a value as zero
                const safeLog = (v: number) => v > LOG_FLOOR ? Math.log10(v) : Math.log10(LOG_FLOOR);

                const logData = chartData.map((pt) => ({
                  distance: pt.distance,
                  BB84: safeLog(pt.BB84),
                  COW:  safeLog(pt.COW),
                  PLOB: safeLog(pt.PLOB),
                  // keep originals for tooltip
                  _BB84: pt.BB84,
                  _COW:  pt.COW,
                  _PLOB: pt.PLOB,
                }));

                // Compute Y axis decade ticks from real data range
                const allLog = logData.flatMap((p) => [p.BB84, p.COW, p.PLOB]);
                const yMin = Math.floor(Math.min(...allLog));
                const yMax = Math.ceil(Math.max(...allLog));
                const logTicks = Array.from(
                  { length: yMax - yMin + 1 },
                  (_, i) => yMin + i
                ); // e.g. [-2, -1, 0, 1, 2, 3]

                const fmtLogTick = (v: number) => {
                  const real = Math.pow(10, v);
                  if (real >= 1000) return `${(real / 1000).toFixed(0)}k`;
                  if (real >= 1)    return real.toFixed(0);
                  if (real >= 0.01) return real.toFixed(2);
                  return `10^${v}`;
                };

                // Custom tooltip — shows original kbps, not log values
                const LogTooltip = ({ active, payload, label }: any) => {
                  if (!active || !payload?.length) return null;
                  const pt = logData.find((d) => d.distance === label);
                  if (!pt) return null;
                  const rows: { key: string; val: number; color: string }[] = [
                    { key: 'BB84', val: pt._BB84, color: 'rgba(100,220,200,0.9)' },
                    { key: 'COW',  val: pt._COW,  color: 'rgba(200,170,80,0.9)'  },
                    { key: 'PLOB', val: pt._PLOB, color: 'rgba(180,185,190,0.8)' },
                  ];
                  return (
                    <div style={{
                      background: 'rgba(12,13,16,0.96)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8, padding: '10px 14px',
                      fontFamily: '"IBM Plex Mono", monospace', fontSize: 12,
                    }}>
                      <div style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 7 }}>{label} m</div>
                      {rows.map((r) => (
                        <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 20, marginBottom: 3 }}>
                          <span style={{ color: r.color }}>{r.key}</span>
                          <span style={{ color: 'rgba(255,255,255,0.75)' }}>
                            {r.val > LOG_FLOOR ? `${r.val.toFixed(3)} kbps` : '< floor'}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                };

                return (
                  <ResponsiveContainer width="100%" height={290}>
                    <LineChart data={logData} margin={{ top: 8, right: 16, bottom: 22, left: 8 }}>
                      {/* Horizontal grid lines at each decade */}
                      <CartesianGrid
                        strokeDasharray="1 5"
                        stroke="rgba(255,255,255,0.055)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="distance"
                        tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: '"IBM Plex Mono", monospace' }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                        tickLine={false}
                        label={{
                          value: 'Distance (m)',
                          position: 'insideBottom',
                          offset: -12,
                          fill: 'rgba(255,255,255,0.2)',
                          fontSize: 10,
                          fontFamily: '"IBM Plex Mono", monospace',
                        }}
                      />
                      <YAxis
                        domain={[yMin, yMax]}
                        ticks={logTicks}
                        tickFormatter={fmtLogTick}
                        tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: '"IBM Plex Mono", monospace' }}
                        axisLine={false}
                        tickLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                        label={{
                          value: 'kbps (log₁₀)',
                          angle: -90,
                          position: 'insideLeft',
                          fill: 'rgba(255,255,255,0.18)',
                          fontSize: 10,
                          fontFamily: '"IBM Plex Mono", monospace',
                          dx: 16,
                        }}
                        width={48}
                      />
                      <Tooltip content={<LogTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.07)', strokeWidth: 1 }} />
                      <Line type="monotone" dataKey="BB84" stroke="rgba(100,220,200,0.85)" strokeWidth={1.8} dot={false} activeDot={{ r: 4, fill: 'rgba(100,220,200,0.95)', stroke: 'none' }} />
                      <Line type="monotone" dataKey="COW"  stroke="rgba(200,170,80,0.8)"  strokeWidth={1.8} dot={false} activeDot={{ r: 4, fill: 'rgba(200,170,80,0.95)',  stroke: 'none' }} />
                      <Line type="monotone" dataKey="PLOB" stroke="rgba(160,170,180,0.55)" strokeWidth={1.6} strokeDasharray="5 5" dot={false} activeDot={{ r: 4, fill: 'rgba(160,170,180,0.85)', stroke: 'none' }} />
                    </LineChart>
                  </ResponsiveContainer>
                );
              })()}

              <div
                style={{
                  marginTop: 10,
                  fontSize: 10,
                  color: 'rgba(255,255,255,0.15)',
                  fontFamily: '"IBM Plex Mono", monospace',
                  letterSpacing: '0.04em',
                }}
              >
                * Live backend data · Y-axis: log₁₀ scale · Fixed attenuator: 10 dB
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}