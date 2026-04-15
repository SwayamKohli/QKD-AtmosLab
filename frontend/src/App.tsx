import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Grid,
  Card,
  CardContent
} from '@mui/material';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

import { Activity, Cloud, Droplets, Sun, Zap } from 'lucide-react';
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

function App() {

  const [distance, setDistance] = useState(450);
  const [weather, setWeather] = useState<'clear' | 'rain' | 'fog'>('clear');
  const [visibility, setVisibility] = useState(1.0);
  const [rainRate, setRainRate] = useState(0.0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/simulate`, {
        distance_m: distance,
        weather,
        visibility_km: weather === 'fog' ? visibility : undefined,
        rain_rate_mmhr: weather === 'rain' ? rainRate : undefined
      });

      setResult(res.data);
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Auto update when inputs change (optional live behavior)
  useEffect(() => {
    // runSimulation();  // keep commented to avoid API spam
  }, [distance, weather, visibility, rainRate]);


  // WEATHER-AWARE CHART MODEL
  const generateChartData = () => {

    const data = [];

    const getAttenuation = () => {

      if (weather === 'clear') return 0.14;

      if (weather === 'fog') {
        const V = visibility;
        const q =
          V > 50
            ? 1.6
            : V > 6
            ? 1.3
            : 0.16 * V + 0.34;

        return (3.912 / V) * Math.pow(700 / 550, -q);
      }

      if (weather === 'rain') {
        const R = rainRate;
        return 0.365 * Math.pow(R, 0.63);
      }

      return 0.14;
    };

    const alpha = getAttenuation();

    for (let d = 200; d <= 700; d += 50) {

      const L_atm = Math.pow(10, -alpha * (d / 1000) / 10);
      const loss_atm_db = -10 * Math.log10(L_atm);

      const totalLoss = loss_atm_db + 10;
      const L_total = Math.pow(10, -totalLoss / 10);

      const qber =
        1e-6 +
        0.029 *
          (1 - Math.pow(10, -totalLoss / 30));

      const Q = L_total * 0.2;

      const H = (q: number) =>
        q <= 0 || q >= 1
          ? 0
          : -q * Math.log2(q) -
            (1 - q) * Math.log2(1 - q);

      const bb84_raw =
        Math.max(0, Q * (1 - 2 * H(qber)));

      const bb84 =
        (bb84_raw * 1e9 * 0.0037) / 1000;

      data.push({
        distance: d,
        BB84: Number(bb84.toFixed(2)),
        COW: Number((bb84 * 0.9).toFixed(2)),
        PLOB: Number((bb84 * 0.1).toFixed(2))
      });
    }

    return data;
  };

  const chartData = generateChartData();


  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>

      <Typography
        variant="h3"
        component="h1"
        gutterBottom
        align="center"
        sx={{ fontWeight: 600 }}
      >
        🌌 QKD-AtmosLab
      </Typography>

      <Typography
        variant="subtitle1"
        align="center"
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Deterministic Simulation of Quantum Key Distribution over Free-Space Optics
      </Typography>

      <Grid container spacing={3}>

        {/* CONTROLS */}

        <Grid item xs={12} md={4}>
          <Paper elevation={2} sx={{ p: 3 }}>

            <Typography variant="h6" gutterBottom>
              ⚙️ Simulation Controls
            </Typography>

            <Box sx={{ mb: 3 }}>
              <Typography gutterBottom>
                Distance: {distance} m
              </Typography>

              <Slider
                value={distance}
                onChange={(_, v) => setDistance(v as number)}
                min={200}
                max={700}
                step={10}
                valueLabelDisplay="auto"
              />
            </Box>

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Weather Condition</InputLabel>

              <Select
                value={weather}
                label="Weather Condition"
                onChange={(e) =>
                  setWeather(e.target.value as any)
                }
              >

                <MenuItem value="clear">
                  <Sun size={16} style={{ marginRight: 8 }} />
                  Clear
                </MenuItem>

                <MenuItem value="rain">
                  <Droplets size={16} style={{ marginRight: 8 }} />
                  Rain
                </MenuItem>

                <MenuItem value="fog">
                  <Cloud size={16} style={{ marginRight: 8 }} />
                  Fog
                </MenuItem>

              </Select>
            </FormControl>

            {weather === 'fog' && (
              <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>
                  Visibility: {visibility} km
                </Typography>

                <Slider
                  value={visibility}
                  onChange={(_, v) => setVisibility(v as number)}
                  min={0.1}
                  max={10}
                  step={0.1}
                  valueLabelDisplay="auto"
                />
              </Box>
            )}

            {weather === 'rain' && (
              <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>
                  Rain Rate: {rainRate} mm/hr
                </Typography>

                <Slider
                  value={rainRate}
                  onChange={(_, v) => setRainRate(v as number)}
                  min={0}
                  max={100}
                  step={1}
                  valueLabelDisplay="auto"
                />
              </Box>
            )}

            <Box sx={{ display: 'flex', gap: 2 }}>

              <button
                onClick={runSimulation}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#1976d2',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: loading ? 'wait' : 'pointer'
                }}
              >
                {loading ? 'Running...' : '▶ Run Simulation'}
              </button>

              <button
                onClick={() => {
                  setDistance(450);
                  setWeather('clear');
                  setVisibility(1);
                  setRainRate(0);
                  runSimulation();
                }}
                style={{
                  padding: '12px 16px',
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                ↺ Reset
              </button>

            </Box>

          </Paper>
        </Grid>


        {/* RESULTS */}

        <Grid item xs={12} md={8}>

          {result && (

            <Grid container spacing={2} sx={{ mb: 3 }}>

              <Grid item xs={6} sm={3}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>

                    <Activity size={24} color="#1976d2" />

                    <Typography variant="h6" sx={{ mt: 1 }}>
                      {result.qber.toFixed(4)}
                    </Typography>

                    <Typography variant="caption">
                      QBER
                    </Typography>

                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>

                    <Zap size={24} color="#2e7d32" />

                    <Typography variant="h6" sx={{ mt: 1 }}>
                      {result.skr_bb84_kbps}
                    </Typography>

                    <Typography variant="caption">
                      BB84 Key Rate (kbps)
                    </Typography>

                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>

                    <Zap size={24} color="#ed6c02" />

                    <Typography variant="h6" sx={{ mt: 1 }}>
                      {result.skr_cow_kbps}
                    </Typography>

                    <Typography variant="caption">
                      COW Key Rate (kbps)
                    </Typography>

                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>

                    <Zap size={24} color="#9c27b0" />

                    <Typography variant="h6" sx={{ mt: 1 }}>
                      {result.received_power_dbm}
                    </Typography>

                    <Typography variant="caption">
                      Rx Power (dBm)
                    </Typography>

                  </CardContent>
                </Card>
              </Grid>

            </Grid>

          )}

          <Paper elevation={2} sx={{ p: 3 }}>

            <Typography variant="h6" gutterBottom>
              📊 Secure Key Rate vs Distance
            </Typography>

            <ResponsiveContainer width="100%" height={300}>

              <LineChart data={chartData}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="distance"
                  label={{
                    value: 'Distance (m)',
                    position: 'insideBottom',
                    offset: -5
                  }}
                />

                <YAxis
                  label={{
                    value: 'Key Rate (kbps)',
                    angle: -90,
                    position: 'insideLeft'
                  }}
                />

                <Tooltip />
                <Legend />

                <Line type="monotone" dataKey="BB84" stroke="#1976d2" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="COW" stroke="#ed6c02" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="PLOB" stroke="#9c27b0" strokeDasharray="5 5" strokeWidth={2} dot={false} />

              </LineChart>

            </ResponsiveContainer>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 1, display: 'block' }}
            >
              *Chart shows theoretical trends. Weather conditions affect attenuation model.
            </Typography>

          </Paper>

        </Grid>

      </Grid>

    </Container>
  );
}

export default App;