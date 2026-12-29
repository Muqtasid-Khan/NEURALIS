import { useMemo, useState } from 'react'
import { Bars, LabShell, Range, StatGrid } from './parts'

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
export default function PredictiveMaintenanceLab() {
  const [vibration, setVibration] = useState(3.2)
  const [temperature, setTemperature] = useState(78)
  const [hours, setHours] = useState(2400)
  const [age, setAge] = useState(4)
  const result = useMemo(() => {
    const z = -3.2 + 0.72 * (vibration - 2) + 0.055 * (temperature - 65) + 0.00042 * (hours - 1200) + 0.16 * (age - 2)
    const risk = 1 / (1 + Math.exp(-z))
    const health = 100 * (1 - risk)
    const factors = [
      { label: 'Vibration', value: Math.max(0, 0.72 * (vibration - 2)) },
      { label: 'Temperature', value: Math.max(0, 0.055 * (temperature - 65)) },
      { label: 'Operating hours', value: Math.max(0, 0.00042 * (hours - 1200)) },
      { label: 'Equipment age', value: Math.max(0, 0.16 * (age - 2)) },
    ]
    const action = risk >= 0.7 ? 'Schedule an inspection promptly' : risk >= 0.4 ? 'Plan maintenance in the next service window' : 'Continue monitoring and record the next reading'
    return { risk, health, factors, action }
  }, [vibration, temperature, hours, age])
  return <LabShell title="Predictive maintenance & equipment health" lead="Explore how sensor readings and asset history can feed a transparent failure-risk model. Coefficients and data are synthetic for learning; they are not an industrial safety threshold." math="P(\text{failure}) = \sigma(\beta_0 + \beta^T x)" controls={<>
    <Range label="Vibration (mm/s RMS)" v={vibration} set={setVibration} min={0.5} max={9} step={0.1} />
    <Range label="Bearing temperature (°C)" v={temperature} set={setTemperature} min={35} max={115} step={1} />
    <Range label="Operating hours" v={hours} set={setHours} min={100} max={9000} step={100} />
    <Range label="Equipment age (years)" v={age} set={setAge} min={0} max={15} step={1} />
  </>}>
    <StatGrid items={[
      ['Estimated failure risk', (result.risk * 100).toFixed(1) + '%'],
      ['Health index', result.health.toFixed(1) + ' / 100'],
      ['Risk band', result.risk >= 0.7 ? 'High' : result.risk >= 0.4 ? 'Elevated' : 'Lower'],
      ['Recommended action', result.action],
    ]} />
    <Bars aria="Positive contributions to the illustrative failure-risk logit" yLabel="Logit contribution" items={result.factors.map(x => ({ label: x.label, value: x.value }))} />
    <div className="edu-callout" style={{ marginTop: 12 }}>
      <b>Decision support</b>
      <p>{result.action}. Compare the reading with the machine's own baseline, sensor calibration and maintenance history before making an operational decision.</p>
    </div>
    <p className="edu-caption">The logistic output is an illustrative score only. A production system needs labelled failure history, time-aware validation, calibration, drift monitoring and engineering sign-off.</p>
  </LabShell>
}
