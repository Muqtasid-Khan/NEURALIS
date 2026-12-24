import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, StatGrid, num, pct } from './parts'
import {
  DATASET_CARDS, DEFAULT_REQUIREMENT, DOC_KEYS, DOC_LABELS, LICENSE_LABEL, provenanceChecks, suitability, rankDatasets,
  type LicenseType, type Requirement,
} from '../../ml/prep'
import { fnv1aHex } from '../../ml/datasci'

type ProfileId = 'default' | 'classification' | 'regression' | 'strict' | 'lenient' | 'custom'

const PROFILES: Record<Exclude<ProfileId, 'custom'>, Requirement> = {
  default: DEFAULT_REQUIREMENT,
  classification: { task: 'classification', minRows: 1000, maxMissingPct: 15, licenses: ['cc0', 'mit', 'cc-by', 'odbl'], allowPersonalData: false, maxMajorityShare: 0.7 },
  regression: { task: 'regression', minRows: 1000, maxMissingPct: 15, licenses: ['cc0', 'mit', 'cc-by', 'odbl'], allowPersonalData: false, maxMajorityShare: 0.7 },
  strict: { task: 'classification', minRows: 5000, maxMissingPct: 10, licenses: ['cc0', 'mit'], allowPersonalData: false, maxMajorityShare: 0.75 },
  lenient: { task: 'any', minRows: 500, maxMissingPct: 25, licenses: ['cc0', 'mit', 'cc-by', 'odbl', 'research-only'], allowPersonalData: true, maxMajorityShare: 0.75 },
}

const PROFILE_OPTIONS: { id: ProfileId; name: string }[] = [
  { id: 'default', name: 'default course project (any task, ≥ 1000 rows, ≤ 15% missing, open licences, no personal data, majority class ≤ 70%)' },
  { id: 'classification', name: 'classification task, otherwise default' },
  { id: 'regression', name: 'regression task, otherwise default' },
  { id: 'strict', name: 'strict: classification, ≥ 5000 rows, ≤ 10% missing, CC0 or MIT only, majority class ≤ 75%' },
  { id: 'lenient', name: 'lenient: ≥ 500 rows, ≤ 25% missing, research licences and personal data allowed, majority class ≤ 75%' },
]

const LICENSES: { id: LicenseType; name: string }[] = [
  { id: 'cc0', name: 'CC0' }, { id: 'mit', name: 'MIT' }, { id: 'cc-by', name: 'CC BY' }, { id: 'odbl', name: 'ODbL' },
  { id: 'research-only', name: 'research only' }, { id: 'unknown', name: 'unknown / internal' },
]

const VERDICT_COLOR: Record<string, string> = { suitable: '#13B8A6', caveats: '#E8B45B', unsuitable: '#e07a8f' }

export default function DatasetRepositoryLab() {
  const [cardId, setCardId] = useState(DATASET_CARDS[0].id)
  const [profile, setProfile] = useState<ProfileId>('default')
  const [minRows, setMinRows] = useState(1000)
  const [maxMissing, setMaxMissing] = useState(15)
  const [maxMajority, setMaxMajority] = useState(70)
  const [allowPersonal, setAllowPersonal] = useState(false)
  const [licenses, setLicenses] = useState<LicenseType[]>(['cc0', 'mit', 'cc-by', 'odbl'])
  const [task, setTask] = useState<'any' | 'classification' | 'regression'>('any')

  const applyProfile = (id: ProfileId) => {
    setProfile(id)
    if (id === 'custom') return
    const r = PROFILES[id]
    setTask(r.task); setMinRows(r.minRows); setMaxMissing(r.maxMissingPct); setMaxMajority(Math.round(r.maxMajorityShare * 100))
    setAllowPersonal(r.allowPersonalData); setLicenses([...r.licenses])
  }
  const touch = () => { if (profile !== 'custom') setProfile('custom') }

  const req: Requirement = { task, minRows, maxMissingPct: maxMissing, licenses, allowPersonalData: allowPersonal, maxMajorityShare: maxMajority / 100 }
  const card = DATASET_CARDS.find(c => c.id === cardId)!
  const suit = useMemo(() => suitability(card, req), [card, task, minRows, maxMissing, licenses.join(','), allowPersonal, maxMajority])
  const prov = useMemo(() => provenanceChecks(card), [card])
  const ranking = useMemo(() => rankDatasets(DATASET_CARDS, req), [task, minRows, maxMissing, licenses.join(','), allowPersonal, maxMajority])
  const rankIndex = ranking.findIndex(r => r.id === cardId) + 1
  const checksum = fnv1aHex(card.id + '|' + card.version + '|' + card.rows)

  const statItems: [string, string][] = [
    ['dataset', card.name],
    ['domain', card.domain],
    ['task', card.task],
    ['rows × features', card.rows.toLocaleString('en-US') + ' × ' + card.features],
    ['missing values', card.missingPct + '%'],
    ['majority class share', card.majorityShare === null ? 'not applicable (regression)' : pct(card.majorityShare, 0)],
    ['licence', card.license],
    ['personal data', card.personalData ? 'yes' : 'no'],
    ['documentation present', suit.docsPresent + ' of ' + DOC_KEYS.length],
    ['provenance score', pct(prov.score, 1)],
    ['suitability (weighted)', num(suit.overall, 4)],
    ['verdict', suit.verdict],
    ['rank under current requirement', rankIndex + ' of ' + DATASET_CARDS.length],
  ]

  const compBars = suit.components.map((c, i) => ({ label: c.label.split(' ')[0], value: c.score, color: c.score >= 0.85 ? '#13B8A6' : c.score >= 0.5 ? '#E8B45B' : '#e07a8f' }))
  const weightBars = suit.components.map(c => ({ label: c.label.split(' ')[0], value: c.weight * 100, color: '#7aa7ff' }))
  const rankBars = ranking.map(r => ({ label: r.id.split('-')[0], value: r.overall, color: r.id === cardId ? VERDICT_COLOR[r.verdict] : '#91A4B5' }))

  const toggleLicense = (l: LicenseType) => { touch(); setLicenses(prev => (prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l])) }

  return <LabShell
    title="Dataset repository laboratory"
    lead="Seven synthetic dataset cards, modelled on the documentation fields of real repositories (names, numbers and sources are invented and are not claims about any real dataset). Choose a card and a requirement profile to score its suitability, inspect its provenance checks and documentation gaps, and rank all seven cards against the requirement."
    math={String.raw`S=\sum_{k} w_k s_k,\qquad \mathrm{prov}=\frac{\sum_k w_k\,\mathbf 1[\text{check}_k\text{ passes}]}{\sum_k w_k}`}
    note="Suitability is a weighted sum of eight components: task fit 0.20, size against the minimum 0.10, completeness 0.10, class balance 0.10, licence compatibility 0.15, documentation 0.15, provenance 0.10 and privacy policy fit 0.10. Hard failures (wrong task, too few rows, too much missingness, imbalance above the limit, a licence outside the list, personal data when not allowed) make the verdict unsuitable whatever the score; soft warnings (documentation gaps, no checksum, scraped data, personal data when allowed, share-alike licence) give the verdict caveats; suitable needs no failure, no warning and a score of at least 0.85. A high score with a failure means the card is well documented but does not meet the requirement — read the failures list, not just the number."
    controls={<>
      <Picker label="Dataset card" value={cardId} onChange={setCardId} options={DATASET_CARDS.map(c => ({ id: c.id, name: c.name + ' — ' + c.domain }))} />
      <Picker label="Requirement profile" value={profile} onChange={applyProfile} options={PROFILE_OPTIONS} />
      <Picker label="Task" value={task} onChange={v => { touch(); setTask(v) }} options={[{ id: 'any', name: 'any' }, { id: 'classification', name: 'classification' }, { id: 'regression', name: 'regression' }]} />
      <Range label="Minimum rows" v={minRows} set={v => { touch(); setMinRows(v) }} min={100} max={10000} step={100} />
      <Range label="Maximum missing (%)" v={maxMissing} set={v => { touch(); setMaxMissing(v) }} min={0} max={30} step={1} />
      <Range label="Maximum majority-class share (%)" v={maxMajority} set={v => { touch(); setMaxMajority(v) }} min={50} max={100} step={1} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { touch(); setAllowPersonal(v => !v) }} aria-pressed={allowPersonal}>{allowPersonal ? 'Personal data: allowed' : 'Personal data: not allowed'}</button>
      </div>
      <div className="edu-lab-actions" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
        {LICENSES.map(l => <button key={l.id} type="button" onClick={() => toggleLicense(l.id)} aria-pressed={licenses.includes(l.id)}>{l.name}{licenses.includes(l.id) ? ' ✓' : ''}</button>)}
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Start with the default profile and City Bike Trips: a score of 0.977 but a verdict of caveats because the preprocessing step is undocumented. Choose Clinic Appointment Attendance: the score collapses because it carries personal health data, a research-only licence and a 79% majority class. Switch to the lenient profile to see which failures disappear and which remain. Then pick a card and raise the minimum rows above its size: the size component falls smoothly while the hard failure switches the verdict to unsuitable.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Requirement evaluated for ' + card.name} head={['requirement', 'value', 'card']} rows={[
          ['task', task, card.task],
          ['rows', String(minRows), card.rows.toLocaleString('en-US')],
          ['missing %', '≤ ' + maxMissing, String(card.missingPct)],
          ['majority class %', '≤ ' + maxMajority, card.majorityShare === null ? 'n/a' : String(Math.round(card.majorityShare * 100))],
          ['licence', licenses.length ? licenses.map(l => LICENSE_LABEL[l].split(' (')[0]).join(', ') : 'none permitted', card.license],
          ['personal data', allowPersonal ? 'allowed' : 'not allowed', card.personalData ? 'present' : 'none'],
        ]} />
        <DataTable caption="Component scores and weights of the weighted suitability score" head={['component', 'score', 'weight', 'contribution']} rows={suit.components.map(c => [c.label, num(c.score, 4), num(c.weight, 2), num(c.score * c.weight, 4)])} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The score is the sum of the contributions: {suit.components.map(c => num(c.score * c.weight, 4)).join(' + ')} = {num(suit.overall, 4)}. Size is scored as min(1, ln rows / ln minRows): a card exactly at the minimum scores 1, a card with a tenth of the minimum scores ln 0.1 / ln 100 = 0.50, and a card far above the minimum cannot score more than 1. Completeness is 1 − missing% / 100. Balance is 1 for a majority share of 50% or less, falling linearly to 0 at 100%.</p>
      </div>
      <div>
        <Bars aria="Component scores of the selected dataset card" yLabel="component score (0–1)" height={220} max={1} items={compBars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Component scores from 0 to 1: teal at 0.85 or above, gold between 0.5 and 0.85, pink below 0.5. Each bar is multiplied by its weight (right) to form the weighted score.</p>
        <Bars aria="Component weights" yLabel="weight (%)" height={200} items={weightBars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Weights in percent; they sum to 100. Task fit, licence and documentation carry the most weight because a mismatch on any of them cannot be repaired by preprocessing.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Verdict: ' + suit.verdict.toUpperCase() + ' — hard failures (' + suit.failures.length + ') and warnings (' + suit.warnings.length + ')'} head={['type', 'message']} rows={[
          ...suit.failures.map(f => ['failure', f]),
          ...suit.warnings.map(w => ['warning', w]),
          ...(suit.failures.length + suit.warnings.length === 0 ? [['none', 'no failure and no warning: the card meets the requirement cleanly']] : []),
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Hard failures are requirement mismatches: the dataset cannot be used for the stated purpose without changing the requirement. Warnings are risks to manage: missing documentation, no checksum to pin the version, scraped data whose terms must be checked, personal data that needs consent and anonymisation, or a share-alike licence that propagates to derived datasets.</p>
      </div>
      <div>
        <Bars aria="Suitability score of all seven cards under the current requirement" yLabel="weighted score (0–1)" height={240} max={1} items={rankBars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>All seven cards ranked by score under the current requirement; the selected card is highlighted in its verdict colour (teal suitable, gold caveats, pink unsuitable). Ranking by score alone can put an unsuitable card (a hard failure) above one with no failure, as the default profile shows: the housing listings score 0.968 yet fail on size and missingness; the verdict column in the table is the decision, the score is the ordering.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Ranking of all seven cards: ' + ranking.map((r, i) => (i + 1) + '. ' + r.id + ' (' + num(r.overall, 4) + ', ' + r.verdict + ')').join('; ')} head={['rank', 'dataset', 'score', 'verdict', 'failures', 'warnings']} rows={ranking.map((r, i) => {
          const c = DATASET_CARDS.find(d => d.id === r.id)!
          const s = suitability(c, req)
          return [String(i + 1), r.name, num(r.overall, 4), r.verdict, String(s.failures.length), String(s.warnings.length)]
        })} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Recomputing the full ranking after every change shows how sensitive the ordering is to the requirement: under the strict classification profile only the retail order lines remain free of hard failures, while the air-quality sensor data (regression) fails on task alone.</p>
      </div>
      <div>
        <DataTable caption={'Documentation and provenance of ' + card.name + ' (source: ' + card.source + ', year ' + card.year + ', version ' + card.version + ', checksum ' + card.checksum + ')'} head={['documentation item', 'present']} rows={DOC_KEYS.map(k => [DOC_LABELS[k], card.docs[k] ? 'yes' : 'missing'])} />
        <DataTable caption={'Provenance checks: score ' + pct(prov.score, 1) + ' (weights total ' + prov.checks.reduce((s, c) => s + c.weight, 0) + ')'} head={['check', 'weight', 'pass', 'detail']} rows={prov.checks.map(c => [c.label, String(c.weight), c.pass ? 'yes' : 'no', c.detail])} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Provenance is more than a URL: a named publisher, a plausible year, a version and a content checksum, a documented collection method, schema, citation and a recognised licence. Checksums pin the exact bytes; the card lists {card.checksum} and a fingerprint of the card's identity (id | version | rows) hashes to {checksum} under FNV-1a. Limitations recorded by the publisher: {card.limitations.join('; ')}.</p>
      </div>
    </div>
  </LabShell>
}
