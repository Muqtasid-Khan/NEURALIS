import { useMemo, useState } from 'react'
import { LabShell, Range, Picker, StatGrid, DataTable, pct } from './parts'
import { pipeline, DATA, MODELS, type DataKey } from '../../ml/pipeline'
const btn = { minHeight: 44, padding: '0 14px', border: '1px solid currentColor', borderRadius: 10, marginRight: 8, marginBottom: 8 }
export default function ProjectLab() {
  const [key, setKey] = useState<DataKey>('iris'), [feats, setFeats] = useState([0, 1, 2, 3]), [seed, setSeed] = useState(1), [chosen, setChosen] = useState(-1), [tested, setTested] = useState(false), [x, setX] = useState<number[]>([])
  const r = useMemo(() => pipeline(key, feats, seed), [key, feats, seed])
  const d = DATA[key], model = chosen < 0 ? r.best : chosen, reset = () => { setTested(false); setChosen(-1) }
  const value = feats.map((j, i) => x[j] ?? Number(r.mean[i].toFixed(2))), prediction = d.classes[r.predict(model, value)]
  const report = () => [`NOESITARA classification report`, `Dataset: ${d.name} (${d.y.length} rows)`, `Features: ${feats.map(j => d.features[j]).join(', ')}`, `Split seed ${seed}: ${r.s.train.length} train, ${r.s.val.length} validation, ${r.s.test.length} test`, `Scaling fitted on training rows only`, ...MODELS.map((m, i) => `Validation ${m}: ${pct(r.validation[i])}`), `Chosen model: ${MODELS[model]}`, tested ? `Test accuracy: ${pct(r.accuracy(model, r.s.test))}` : 'Test set not yet evaluated', `New input: ${value.join(', ')} -> ${prediction}`, 'Limitation: small classic dataset and a single split; a teaching result only.'].join('\n')
  return <LabShell title="End-to-end classification project" lead="Choose data and features, compare models on validation data, then open the test set once and predict." note="Real data: UCI Iris and Wine, loaded from scikit-learn." controls={<>
    <Picker label="Dataset" value={key} options={[{ id: 'iris' as DataKey, name: 'Iris' }, { id: 'wine' as DataKey, name: 'Wine' }]} onChange={k => { setKey(k); setFeats([0, 1, 2, 3]); setX([]); reset() }} />
    <fieldset style={{ marginBottom: 12 }}><legend>Features</legend>{d.features.map((f, j) => <label key={f} style={{ display: 'block', minHeight: 32 }}><input type="checkbox" checked={feats.includes(j)} disabled={feats.length === 1 && feats[0] === j} onChange={() => { setFeats(p => p.includes(j) ? p.filter(v => v !== j) : [...p, j].sort()); reset() }} /> {f}</label>)}</fieldset>
    <Range label="Split seed" v={seed} set={n => { setSeed(n); reset() }} min={1} max={20} step={1} />
    <Picker label="Model" value={String(model)} options={MODELS.map((name, i) => ({ id: String(i), name }))} onChange={m => { setChosen(Number(m)); setTested(false) }} />
  </>}>
    <h4>1. Inspect</h4>
    <DataTable head={['feature', 'min', 'max']} rows={d.features.map((f, j) => [f, Math.min(...d.X.map(p => p[j])), Math.max(...d.X.map(p => p[j]))])} caption={`${d.y.length} rows; classes: ${d.classes.map((c, i) => `${c} (${d.y.filter(v => v === i).length})`).join(', ')}`} />
    <h4>2. Compare on validation data</h4>
    <DataTable head={['model', 'val. acc.']} rows={MODELS.map((m, i) => [m + (i === r.best ? ' (best)' : ''), pct(r.validation[i])])} caption="Ties go to the first model listed." />
    <h4>3. Test</h4>
    <button type="button" style={btn} onClick={() => setTested(true)}>Evaluate {MODELS[model]} on test data</button>
    {tested && <><StatGrid items={[['test accuracy', pct(r.accuracy(model, r.s.test))]]} /><DataTable head={['actual \\ predicted', ...d.classes]} rows={r.confusion(model).map((row, i) => [d.classes[i], ...row])} caption="Changing settings after seeing this would bias the estimate." /></>}
    <h4>4. Predict</h4>
    {feats.map((j, i) => <Range key={key + j} label={d.features[j]} v={value[i]} set={n => setX(p => { const q = [...p]; q[j] = n; return q })} min={Math.min(...d.X.map(p => p[j]))} max={Math.max(...d.X.map(p => p[j]))} step={0.01} />)}
    <StatGrid items={[['predicted class', prediction]]} />
    <a style={{ ...btn, display: 'inline-flex', alignItems: 'center' }} download={`noesitara-${key}-report.txt`} href={'data:text/plain;charset=utf-8,' + encodeURIComponent(report())}>Download report</a>
  </LabShell>
}
