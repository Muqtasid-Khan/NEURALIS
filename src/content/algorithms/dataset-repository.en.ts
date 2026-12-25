import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  DATASET_CARDS, DEFAULT_REQUIREMENT, DOC_KEYS, DOC_LABELS, LICENSE_LABEL, provenanceChecks, suitability, rankDatasets,
  type DatasetCard, type Requirement, type LicenseType,
} from '../../ml/prep'
import { fnv1aHex } from '../../ml/datasci'
import { REAL_DATASETS, VERIFIED_ON } from '../../ml/realDatasets'
import type { PlanetContent } from '../types'

const f = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))
const pc = (x: number, d = 1) => (x * 100).toFixed(d) + '%'

const card = (id: string): DatasetCard => DATASET_CARDS.find(c => c.id === id)!
const fingerprint = (c: DatasetCard) => fnv1aHex(c.id + '|' + c.version + '|' + c.rows)

const DEFAULT = DEFAULT_REQUIREMENT
const STRICT: Requirement = { task: 'classification', minRows: 5000, maxMissingPct: 10, licenses: ['cc0', 'mit'], allowPersonalData: false, maxMajorityShare: 0.75 }
const LENIENT: Requirement = { task: 'any', minRows: 500, maxMissingPct: 25, licenses: ['cc0', 'mit', 'cc-by', 'odbl', 'cc-by-nc', 'research-only'], allowPersonalData: true, maxMajorityShare: 0.75 }

const suitDefault = DATASET_CARDS.map(c => suitability(c, DEFAULT))
const suitStrict = DATASET_CARDS.map(c => suitability(c, STRICT))
const suitLenient = DATASET_CARDS.map(c => suitability(c, LENIENT))
const at = (list: ReturnType<typeof rankDatasets>, id: string) => list.find(x => x.id === id)!
const prov = DATASET_CARDS.map(c => provenanceChecks(c))
const rankDefault = rankDatasets(DATASET_CARDS, DEFAULT)
const rankStrict = rankDatasets(DATASET_CARDS, STRICT)
const rankLenient = rankDatasets(DATASET_CARDS, LENIENT)

const overallChart = chart({
  title: 'Weighted suitability score of the seven dataset cards under the default requirement',
  xLabel: 'dataset card', yLabel: 'weighted suitability score (0–1)', xCats: DATASET_CARDS.map(c => c.name.split(' ')[0]),
  caption: `Weighted score under the default requirement (any task, at least 1000 rows, at most 15% missing, open licences, no personal data, majority class at most 70%): ${DATASET_CARDS.map((c, i) => `${c.id} ${f(suitDefault[i].overall, 4)} (${suitDefault[i].verdict})`).join(', ')}. The housing listings score ${f(suitDefault[4].overall, 4)} yet are unsuitable because they fail two hard checks; the score orders the cards, the verdict decides.`,
  series: [{ name: 'weighted score', kind: 'bar' as const, pts: DATASET_CARDS.map((_, i) => [i, suitDefault[i].overall] as [number, number]) }],
})
const docsChart = chart({
  title: 'Documentation items present on each card (out of seven)',
  xLabel: 'dataset card', yLabel: 'documentation items present', xCats: DATASET_CARDS.map(c => c.name.split(' ')[0]),
  caption: `Number of the seven documentation items present: ${DATASET_CARDS.map((c, i) => `${c.id} ${suitDefault[i].docsPresent}/7`).join(', ')}. Two cards have all seven items (air quality sensor and housing listings); the support ticket export has three and fails the licence check as well.`,
  series: [{ name: 'documentation items', kind: 'bar' as const, pts: DATASET_CARDS.map((_, i) => [i, suitDefault[i].docsPresent] as [number, number]) }],
})
const provChart = chart({
  title: 'Provenance check score of each card (weighted, 0–1)',
  xLabel: 'dataset card', yLabel: 'provenance score', xCats: DATASET_CARDS.map(c => c.name.split(' ')[0]),
  caption: `Weighted provenance score from the eight fixed-weight checks: ${DATASET_CARDS.map((c, i) => `${c.id} ${f(prov[i].score, 4)}`).join(', ')}. The support ticket export scores ${f(prov[2].score, 4)} because it fails four checks: no documented provenance (2), no citation (1), no recognised licence (2) and no documented schema (1), losing 6 of the total 12.`,
  series: [{ name: 'provenance score', kind: 'bar' as const, pts: DATASET_CARDS.map((_, i) => [i, prov[i].score] as [number, number]) }],
})

const compTable = table('Component scores, weights and contributions under the default requirement', ['Component', 'Weight', ...DATASET_CARDS.map(c => c.name.split(' ')[0])], suitDefault[0].components.map((comp, k) => [comp.label, f(comp.weight, 2), ...suitDefault.map(s => f(s.components[k].score, 3))]))
const verdictTable = table('Verdict, score, hard failures and warnings under the default requirement', ['Card', 'Score', 'Verdict', 'Hard failures', 'Warnings'], DATASET_CARDS.map((c, i) => [c.name, f(suitDefault[i].overall, 4), suitDefault[i].verdict, String(suitDefault[i].failures.length), String(suitDefault[i].warnings.length)]))
const failureList = table('Hard failures and warnings of each card under the default requirement', ['Card', 'Hard failures', 'Warnings'], DATASET_CARDS.map((c, i) => [c.name, suitDefault[i].failures.join(' ') || 'none', suitDefault[i].warnings.join(' ') || 'none']))
const hashTable = table('Version fingerprint of each card: FNV-1a of id | version | rows', ['Card', 'Version', 'Rows', 'Published checksum', 'Fingerprint of id | version | rows'], DATASET_CARDS.map(c => [c.name, c.version, c.rows.toLocaleString('en-US'), c.checksum, fingerprint(c)]))

const chapters = [
  { id: 'fundamentals', title: 'What a Dataset Repository Is and Why Suitability Is a Decision', kind: 'fundamentals' as const, blocks: [
    p(r`A dataset repository is a catalogue of datasets described by cards: where each dataset came from, who published it, under which licence, how large it is, which target it carries, how much is missing and what is known to be wrong with it. The card is a summary written for someone who has not seen the data yet. Its purpose is to let a person decide, before downloading anything, whether a dataset is fit for a stated purpose — a task, a size floor, a missing-value ceiling, a licence policy and a privacy policy.`),
    def('Dataset card', r`A structured description of a dataset: its source and publisher, year, version and content checksum, licence and reuse terms, schema, size, task, target, missingness, class balance, collection method, documentation items and known limitations.`),
    p(r`Suitability is not a property of a dataset on its own. A clinical appointment table is a reasonable teaching dataset for a health course and an unacceptable one for a public benchmark, because the requirement differs: the first may allow personal data with consent, the second may not. The same table therefore receives different verdicts under different requirements. This planet scores seven synthetic cards against explicit requirements, separates hard failures from soft warnings, and ranks the cards so that the ordering can be read next to the verdict.`),
    table('The seven synthetic dataset cards', ['Card', 'Domain', 'Rows', 'Features', 'Task', 'Missing', 'Majority', 'Licence', 'Personal', 'Collection'], DATASET_CARDS.map(c => [c.name, c.domain, c.rows.toLocaleString('en-US'), String(c.features), c.task, c.missingPct + '%', c.majorityShare === null ? 'n/a' : pc(c.majorityShare, 0), c.license, c.personalData ? 'yes' : 'no', c.collection])),
    p(r`The seven cards are invented for teaching. They are modelled on the documentation fields that real repositories such as the UCI Machine Learning Repository, Kaggle Datasets, OpenML, the UK Data Service and government open-data portals ask publishers to provide — name, source, year, licence, rows, features, target, missingness, documentation, checksum, version, personal-data flag and limitations — but the names, numbers, sources and checksums are not claims about any real dataset. Every score in this guide is computed from the same card fields by the same functions the laboratory calls.`),
    note('info', 'Synthetic data in this planet', r`The catalogue is fixed in the shared numeric core (seven cards) so that every score, verdict and ranking can be reproduced by hand from the fields in the first table. The checksums are eight hexadecimal digits chosen for the example, not hashes of real files.`),
    example('Reading one card',
      'For the City Bike Trips card, list the fields that decide whether it can be used in the default course project, and state the verdict with its reason.',
      [`rows 48210, features 11, target trip_duration_min, task regression`, `missing 1.8%, licence CC BY 4.0, personal data no`, `documentation: six of seven items, preprocessing and cleaning steps missing`],
      r`S = \sum_{k} w_k s_k,\qquad \text{verdict} = \begin{cases} \text{unsuitable} & \text{any hard failure} \\ \text{caveats} & \text{any warning or } S < 0.85 \\ \text{suitable} & \text{otherwise} \end{cases}`,
      [r`Task fit: the default requirement accepts any task, score 1. Size: ${'48210'} rows against a minimum of 1000, score 1.`, r`Completeness: 1 − 1.8/100 = 0.982. Licence: CC BY 4.0 is in the permitted list, score 1. Privacy: no personal data, score 1.`, r`Documentation: 6 of 7 items, score 0.857. Provenance: all eight checks pass, score 1.`, r`Weighted score: 0.20 + 0.10 + 0.10 × 0.982 + 0.10 + 0.15 + 0.15 × 0.857 + 0.10 + 0.10 = ${f(suitDefault[0].overall, 4)}.`],
      r`Score ${f(suitDefault[0].overall, 4)}, no hard failure, one warning: documentation gaps — preprocessing and cleaning steps. The verdict is ${suitDefault[0].verdict}, not suitable.`,
      r`A single missing documentation item is enough to move the verdict from suitable to caveats even when the score is close to one, because the verdict is a decision rule, not a threshold on the score alone. The laboratory shows the same card as caveats until the missing item is checked.`),
    p(r`The remainder of this planet is organised as follows. Chapter two describes provenance and the documentation items. Chapter three derives the weighted suitability score and the size, completeness and balance formulas. Chapter four treats ranking under requirements, licence compatibility, personal data and the limits of a score. Chapter five gives the practical workflow for evaluating a dataset before use. Every number quoted comes from the cards and the shared functions.`),
  ] },
  { id: 'catalogue', title: 'Eight Real Datasets and Their Sources', kind: 'concepts' as const, blocks: [
    p(r`These datasets are real. Each entry was checked against the linked source on ${VERIFIED_ON}. Where the source did not state a value, or stated two that disagree, the card says so. Sources change, so read the licence again before you reuse anything.`),
    table('Real datasets: size, task and licence', ['Dataset', 'Instances', 'Features', 'Task', 'Target', 'Licence'], REAL_DATASETS.map(d => [d.name, d.rows.toLocaleString('en-US'), String(d.features), d.task, d.target, d.license])),
    table('Real datasets: publisher, uses and limitations', ['Dataset', 'Publisher', 'Suitable for', 'Limitations', 'Not verified'], REAL_DATASETS.map(d => [d.name, d.source, d.applications, d.limitations.join('; '), d.unverified.join(', ') || 'nothing listed'])),
    refs(REAL_DATASETS.map(d => `${d.source}. ${d.name}. ${d.url}`)),
    p(r`Two cases are worth studying. The Air Quality page carries a CC BY 4.0 label and also a statement that the data is for research only, with commercial use excluded. The CIFAR-10 publisher page states no licence. In both cases the cautious choice is to ask before going beyond study use.`),
  ] },
  { id: 'concepts', title: 'Provenance, Documentation, Licences and Personal Data', kind: 'concepts' as const, blocks: [
    p(r`Provenance is the record of where data came from and how it was produced. A card documents provenance when it names the publisher or source, gives a plausible publication year, a version identifier and a content checksum, describes the collection method, documents the schema and the preprocessing steps, states the licence and gives a citation or contact. Each item answers a question that a user will ask before trusting the data: who collected it, when, from whom, with what method, under which terms and with what known defects.`),
    eq('Provenance score', r`\mathrm{prov} = \frac{\sum_{k=1}^{8} w_k \, \mathbf 1[\text{check}_k \text{ passes}]}{\sum_{k=1}^{8} w_k},\qquad \sum_k w_k = 12`),
    p(r`The eight provenance checks have fixed weights: a named source (2), a plausible year between 1990 and 2026 (1), a version identifier (1), a checksum of eight or more hexadecimal digits (2), provenance documented on the card (2), a documented schema (1), a citation or contact (1) and a recognised licence (2). The score is the share of the total weight 12 that passes. The card for Support Ticket Categories scores ${f(prov[2].score, 4)} because it fails four of the eight checks: no documented provenance (2), no documented schema (1), no citation (1) and no recognised licence (2), losing 6 of the 12 points.`),
    table('Provenance checks: fixed weights totalling 12 and the result for each card', ['Check', 'Weight', ...DATASET_CARDS.map(c => c.name.split(' ')[0])], prov[0].checks.map((k, ki) => [k.label, String(k.weight), ...DATASET_CARDS.map((_, ci) => (prov[ci].checks[ki].pass ? 'pass' : 'fail'))])),
    provChart,
    p(r`A checksum pins the exact bytes of a dataset version: if the publisher replaces the file without changing the version, the checksum no longer matches and the change is visible. The card's published checksum is an eight-digit hexadecimal string; for the guide and the laboratory the identity of a card (its id, version and row count) is also fingerprinted with FNV-1a, a 32-bit hash, so that two cards with the same identity hash to the same value. The fingerprints are shown in chapter three; they are not cryptographic hashes and are used only to illustrate pinning.`),
    p(r`Documentation is scored as the fraction of seven items present: description and intended use, schema and data dictionary, provenance and collection method, licence and reuse terms, preprocessing and cleaning steps, known limitations and biases, and citation and contact. The cards for Air Quality Sensor Hourly and Housing Listings have all seven; the Student Wellbeing Survey has four (no schema, no preprocessing, no citation) and the Support Ticket Categories card has three (no provenance, no licence, no limitations, no citation).`),
    eq('Documentation score', r`s_{\text{doc}} = \frac{1}{7}\sum_{k=1}^{7} \mathbf 1[\text{item}_k \text{ is documented}]`),
    table('Documentation items present on each card (yes / missing)', ['Card', ...DOC_KEYS.map(k => DOC_LABELS[k].split(' ')[0])], DATASET_CARDS.map(c => [c.name, ...DOC_KEYS.map(k => (c.docs[k] ? 'yes' : 'missing'))])),
    docsChart,
    p(r`Licences decide what may be done with the data. The synthetic and real catalogues together use seven licence types: CC0 1.0 (public-domain dedication, no conditions), MIT (a permissive software licence), CC BY 4.0 (attribution required), ODbL (share-alike database licence: derived databases must be released under compatible terms), CC BY-NC 4.0, research-only custom terms, and unknown or internal-only terms. CC BY-NC 4.0 allows copying and adaptation for non-commercial purposes, requires credit, a link to the licence and a note of any changes, and forbids commercial use. It is not limited to research: non-commercial teaching or a hobby project can also qualify. A requirement lists the licence types it accepts. CC BY 4.0 is accepted by the default requirement, the CC BY-NC licence of the clinic card and the research-only terms of the survey card are not (a choice made by that profile, which wants data that could later be used commercially), and internal-only terms are never accepted without a separate agreement.`),
    table('Licence types used by the catalogue and what each permits', ['Licence type', 'Label used in the checks', 'Cards'], [
      ['cc0', LICENSE_LABEL.cc0, DATASET_CARDS.filter(c => c.licenseType === 'cc0').map(c => c.name).join(', ')],
      ['mit', LICENSE_LABEL.mit, DATASET_CARDS.filter(c => c.licenseType === 'mit').map(c => c.name).join(', ')],
      ['cc-by', LICENSE_LABEL['cc-by'], DATASET_CARDS.filter(c => c.licenseType === 'cc-by').map(c => c.name).join(', ')],
      ['odbl', LICENSE_LABEL.odbl, 'none of the seven cards'],
      ['cc-by-nc', LICENSE_LABEL['cc-by-nc'], DATASET_CARDS.filter(c => c.licenseType === 'cc-by-nc').map(c => c.name).join(', ')],
      ['research-only', LICENSE_LABEL['research-only'], DATASET_CARDS.filter(c => c.licenseType === 'research-only').map(c => c.name).join(', ')],
      ['unknown', LICENSE_LABEL.unknown, DATASET_CARDS.filter(c => c.licenseType === 'unknown').map(c => c.name).join(', ')],
    ]),
    p(r`Personal data is treated as a hard failure when the requirement forbids it, whatever the licence says. Two cards carry a personal-data flag: Clinic Appointment Attendance (sensitive health attributes) and Student Wellbeing Survey (free-text comments that may identify respondents). When a requirement allows personal data, the privacy component scores 0.6 rather than 1 and a warning is raised asking for consent, purpose limitation and anonymisation before modelling.`),
    details('What a good dataset card contains', [
      list([
        'Identity: name, version, publication year, content checksum and a stable identifier.',
        'Source and provenance: who collected the data, from whom, with which instrument or method, and when.',
        'Schema: every column, its type, its unit, its allowed range and whether it is a target, a feature or an identifier.',
        'Licence and reuse: the exact licence name, a link to its text and any attribution or share-alike obligations.',
        'Preprocessing: every cleaning step already applied, including rows removed, values clipped and labels merged.',
        'Limitations: known biases, coverage gaps, sampling frame, collection period and measurement error.',
        'Privacy: whether the data contains personal or sensitive attributes, and the legal basis for sharing it.',
      ]),
    ]),
  ] },
  { id: 'math', title: 'The Weighted Suitability Score', kind: 'math' as const, blocks: [
    p(r`Suitability is a weighted sum of eight component scores, each in the interval from zero to one. The weights are fixed and sum to one: task fit 0.20, size against the minimum 0.10, completeness 0.10, class balance 0.10, licence compatibility 0.15, documentation 0.15, provenance 0.10 and privacy policy fit 0.10. Task fit, licence and documentation carry the largest weights because a mismatch on any of them cannot be repaired by preprocessing.`),
    eq('Weighted suitability score', r`S = w_{\text{task}} s_{\text{task}} + w_{\text{size}} s_{\text{size}} + w_{\text{comp}} s_{\text{comp}} + w_{\text{bal}} s_{\text{bal}} + w_{\text{lic}} s_{\text{lic}} + w_{\text{doc}} s_{\text{doc}} + w_{\text{prov}} s_{\text{prov}} + w_{\text{priv}} s_{\text{priv}}`),
    p(r`Each component is defined by a formula. Task fit is 1 when the requirement accepts any task or the card's task matches it, and 0 otherwise. Licence compatibility is 1 when the card's licence type is in the permitted list, and 0 otherwise. Privacy is 1 when the card has no personal data, 0.6 when it has personal data and the requirement allows it, and 0 when it has personal data and the requirement forbids it. Documentation is the number of the seven items present divided by seven, and provenance is the weighted check score of the previous chapter.`),
    eq('Size against the minimum', r`s_{\text{size}} = \min\!\Big(1,\ \frac{\ln(\max(n, 1))}{\ln(\max(n_{\min}, 10))}\Big)`),
    p(r`The size score is logarithmic: a card exactly at the minimum scores 1, with a minimum of 100 rows a card with 10 rows scores $\ln 10 / \ln 100 = 0.50$, and a card far above the minimum cannot exceed 1. The logarithm means that going from 1000 to 10,000 rows is worth as much as going from 100 to 1000, because sample size has diminishing returns. On the default requirement with a minimum of 1000 rows the City Bike Trips card with 48,210 rows scores 1, and the Housing Listings card with 520 rows scores $\ln 520 / \ln 1000 = ${f(Math.log(520) / Math.log(1000), 4)}$.`),
    eq('Completeness and class balance', r`s_{\text{comp}} = 1 - \frac{\text{missing}\%}{100},\qquad s_{\text{bal}} = \begin{cases} 1 & m \le 0.5 \\ 1 - \dfrac{m - 0.5}{0.5} & m > 0.5 \end{cases}`),
    p(r`Completeness is one minus the percentage of missing values. Class balance uses the majority-class share $m$ for classification cards; a regression card has no majority class and scores 1. Balance is 1 up to a 50% majority share, falls linearly to 0 at 100%, so a card with a 79% majority class scores $1 - (0.79 - 0.5)/0.5 = 0.42$. The linear form is a choice: it makes the penalty visible and monotone, and the laboratory lets you change the requirement's maximum share to see where the hard failure begins.`),
    compTable,
    overallChart,
    p(r`The score is the sum of the contributions, each a component score times its weight. For the Air Quality Sensor Hourly card the components are all near or at one: completeness 0.935, everything else 1, giving ${f(suitDefault[3].overall, 4)}. For the Housing Listings card the components are high as well — task 1, size ${f(suitDefault[4].components[1].score, 3)}, completeness ${f(suitDefault[4].components[2].score, 3)}, documentation 1, provenance 1, privacy 1 — giving ${f(suitDefault[4].overall, 4)}, the second highest score in the catalogue, and yet the verdict is unsuitable because the card fails two hard checks: it has 520 rows against a minimum of 1000 and 22.7% missing values against a maximum of 15%.`),
    verdictTable,
    example('Scoring the Clinic Appointment Attendance card',
      'Compute the weighted score of the Clinic Appointment Attendance card under the default requirement and state the verdict, the hard failures and the warnings.',
      ['rows 1840, features 9, task classification, missing 12.4%, majority class 79%, licence CC BY-NC 4.0 (no commercial use), personal data yes', 'documentation: 5 of 7 items (no preprocessing, no citation); provenance score 11/12'],
      r`S = 0.20(1) + 0.10(1) + 0.10(0.876) + 0.10(0.42) + 0.15(0) + 0.15(0.714) + 0.10(0.917) + 0.10(0)`,
      [r`Task: classification matches the default requirement's any task, score 1. Size: 1840 rows against 1000, score 1. Completeness: 1 − 0.124 = 0.876.`, r`Balance: 1 − (0.79 − 0.5)/0.5 = 0.42. Licence: CC BY-NC is not in the default list, score 0.`, r`Documentation: 5/7 = 0.714. Provenance: 11/12 = 0.917. Privacy: personal data with personal data not allowed, score 0.`, r`Sum: 0.200 + 0.100 + 0.0876 + 0.042 + 0 + 0.1071 + 0.0917 + 0 = ${f(suitDefault[1].overall, 4)}.`],
      r`Score ${f(suitDefault[1].overall, 4)}; verdict ${suitDefault[1].verdict}. Hard failures: ${suitDefault[1].failures.length} — class imbalance (79% against a maximum of 70%), licence not permitted (CC BY-NC 4.0, no commercial use), contains personal data which the requirement does not allow. Warning: documentation gaps (preprocessing and cleaning steps; citation and contact).`,
      r`Three of the eight components are zero because of the licence, the privacy flag and — in part — the imbalance. The score collapses to about 0.63 even though the card is well documented, and the failures list names the three mismatches. Under the lenient profile the same card scores ${f(suitLenient[1].overall, 4)} and is still unsuitable, but only on the class imbalance: the 79% majority class exceeds the 75% cap. The licence and personal-data failures disappear because both are allowed, and the balance component rises to ${f(suitLenient[1].components[3].score, 3)} because the balance penalty is measured against a majority share of 50% to 100%.`),
    failureList,
    p(r`The verdict rule separates the score from the decision. A card is unsuitable if any hard failure is present, whatever its score; a card with no failure but at least one warning, or with a score below 0.85, is a caveat; a card with no failure, no warning and a score of at least 0.85 is suitable. The hard failures are a task mismatch, fewer rows than the minimum, more missing values than the maximum, a majority-class share above the maximum, a licence outside the permitted list, and personal data when it is not allowed. The soft warnings are documentation gaps, no valid checksum, scraped data, personal data when it is allowed, and a share-alike licence that propagates to derived datasets.`),
    eq('Privacy policy fit', r`s_{\text{priv}} = \begin{cases} 1 & \text{no personal data} \\ 0.6 & \text{personal data and the requirement allows it} \\ 0 & \text{personal data and the requirement forbids it} \end{cases}`),
    eq('Verdict rule', r`\text{verdict} = \begin{cases} \text{unsuitable} & \text{any hard failure} \\ \text{caveats} & \text{no failure and (any warning or } S < 0.85) \\ \text{suitable} & \text{no failure, no warning and } S \ge 0.85 \end{cases}`),
  ] },
  { id: 'advanced', title: 'Ranking, Requirement Profiles and the Limits of a Score', kind: 'advanced' as const, blocks: [
    p(r`Ranking the catalogue means evaluating every card against the same requirement and sorting by score, with ties broken by identifier. The ordering is only as meaningful as the requirement: under the default profile the top card is Air Quality Sensor Hourly at ${f(rankDefault[0].overall, 4)} (suitable), followed by City Bike Trips at ${f(rankDefault[1].overall, 4)} (caveats), Housing Listings at ${f(rankDefault[2].overall, 4)} (unsuitable) and Retail Order Lines at ${f(rankDefault[3].overall, 4)} (caveats). The three cards that carry a hard failure or a personal-data flag fill the bottom: Support Ticket Categories at ${f(rankDefault[4].overall, 4)}, Clinic Appointment Attendance at ${f(rankDefault[5].overall, 4)} and Student Wellbeing Survey at ${f(rankDefault[6].overall, 4)}.`),
    table('Ranking of the seven cards under three requirement profiles', ['Rank', 'Default', 'Strict classification', 'Lenient'], [0, 1, 2, 3, 4, 5, 6].map(k => [String(k + 1), `${rankDefault[k].id} (${f(rankDefault[k].overall, 4)}, ${rankDefault[k].verdict})`, `${rankStrict[k].id} (${f(rankStrict[k].overall, 4)}, ${rankStrict[k].verdict})`, `${rankLenient[k].id} (${f(rankLenient[k].overall, 4)}, ${rankLenient[k].verdict})`])),
    p(r`The strict classification profile asks for a classification task, at least 5000 rows, at most 10% missing, only CC0 or MIT licences, no personal data and a majority class of at most 75%. Under it the best-scoring card is Retail Order Lines at ${f(rankStrict[0].overall, 4)}, and it is still a caveat rather than suitable because it has no documented limitations and no citation, and because its majority class holds 62% of rows, above the 50% at which the balance component starts to fall. The air-quality sensor card drops from first to second: it is a regression dataset, so task fit is 0 and the task mismatch alone makes it unsuitable, even though its missingness of 6.5% is within the 10% maximum.`),
    p(r`The lenient profile allows non-commercial and research licences and personal data, accepts 500 rows or more, up to 25% missing and a majority class of up to 75%. Under it the air-quality sensor card is suitable, the city-bike, housing, retail and clinic cards are caveats, and the survey and ticket cards are still unsuitable. The clinic card rises from last to sixth: the licence and personal-data failures disappear, leaving only the class imbalance (79% against the 75% cap), plus warnings for its documentation gaps and for the personal data it contains. The ranking table shows the same three orderings side by side.`),
    eq('Ranking and tie-break', r`\mathrm{rank}(c) = 1 + \big|\{c' : S(c') > S(c)\}\big|,\qquad \text{ties broken by ascending card identifier}`),
    p(r`Each card carries a version and a published checksum. To illustrate pinning, the table fingerprints the card's identity — its id, version and row count — with FNV-1a, a 32-bit non-cryptographic hash that mixes each byte into a register and multiplies by a fixed prime. Two versions of the same card that differ only in row count fingerprint to different values, which is the point: a reference to "the card as of v2.1" is a reference to a specific fingerprint. FNV-1a is not suitable for security, because collisions can be constructed, but it is enough to detect accidental drift.`),
    hashTable,
    p(r`The score has limits that the laboratory makes visible. First, the weights are a policy choice: changing the weight of licence compatibility from 0.15 to 0.30 would change the ranking even though no card changed. Second, a weighted sum is compensatory: a very high documentation score can partly offset a low completeness score, which is why the hard failures and warnings are listed separately and the verdict does not rely on the score alone. Third, the components are not independent: a scraped dataset is more likely to have missing values and a documentation gap, and a card that documents its limitations is more likely to score well on provenance. Fourth, the score says nothing about whether the data measures what the task needs — the Housing Listings card has a high score but its prices are asking prices, not sale prices, a limitation recorded on the card but not scored.`),
    p(r`The laboratory also shows how sensitive the ranking is to a single requirement. Raise the minimum rows above 87,600 and every synthetic card fails the size check: the size component falls smoothly as the logarithm of the ratio, while the hard failure switches the verdict to unsuitable at the threshold. Lower the maximum majority share below 62% and Retail Order Lines fails on balance; raise it above 79% and the clinic card stops failing on balance but still fails on licence and privacy.`),
    note('warn', 'A score is not a licence to use', r`A high suitability score never overrides the licence terms or the privacy rules. The score is a summary of the card fields for a stated requirement; the failures list and the licence text are the binding conditions. If the card and the licence disagree, the licence text wins.`),
    example('Which card for a classification project with a strict licence policy?',
      'A course project needs a classification dataset with at least 5000 rows, no more than 10% missing values, a CC0 or MIT licence and no personal data. Which of the seven cards is usable, and what must the student check before using it?',
      ['strict profile: classification, minRows 5000, maxMissing 10, licences CC0 and MIT, no personal data, majority class at most 75%'],
      r`\text{usable} \iff \text{failures} = \emptyset`,
      [r`Retail Order Lines: classification, 24,000 rows, 4.2% missing, MIT licence, no personal data, majority class 62%. No hard failure; score ${f(rankStrict[0].overall, 4)}.`, r`Air Quality Sensor Hourly: regression, so task mismatch, score ${f(at(rankStrict, 'sensor-air').overall, 4)} → unsuitable. City Bike Trips: regression and CC BY 4.0, two failures.`, r`Support Ticket Categories: internal licence, failure. Housing Listings: regression, 520 rows, 22.7% missing, CC BY 4.0, three failures (task, size, missingness) and a warning for scraped data. Clinic and survey: personal data, non-commercial or research-only terms, too small.`],
      r`Retail Order Lines is the only card with no hard failure under the strict profile (score ${f(rankStrict[0].overall, 4)}), but it is a caveat, not suitable: its limitations and citation are undocumented and its majority class is 62%.`,
      r`The student must still read the limitations on the card — returns are recorded only for orders with a registered account, and prices are nominal — and check the licence text before reusing the data. The score orders the candidates; the failures and the limitations decide.`),
  ] },
  { id: 'applications', title: 'Evaluating a Dataset Before Use', kind: 'applications' as const, blocks: [
    p(r`The evaluation workflow has five steps. First, state the requirement explicitly: task, minimum rows, maximum missing values, permitted licences, whether personal data is allowed, and the maximum majority-class share. Second, read the card: source, year, version, checksum, licence, rows, features, target, missingness, majority class, personal data flag, collection method and limitations. Third, run the provenance checks and the documentation count. Fourth, compute the weighted score, the hard failures and the warnings, and read the verdict. Fifth, compare candidates by ranking them under the same requirement, and record the decision with the requirement and the card version so that it can be audited later.`),
    list([
      'Task fit: does the card declare the task the project needs (classification, regression, clustering)?',
      'Size: is the number of rows at least the minimum, and is the logarithm of the ratio large enough to score well?',
      'Completeness: is the percentage of missing values below the maximum, and are the missing values random or structured?',
      'Balance: for classification, does the majority class hold more than the allowed share?',
      'Licence: is the licence type in the permitted list, and what obligations does it carry (attribution, share-alike)?',
      'Privacy: does the card carry personal or sensitive data, and does the requirement allow it?',
      'Documentation and provenance: which of the seven items are missing, and which provenance checks fail?',
      'Limitations: what does the publisher say is wrong with the data, and does that matter for the task?',
    ], true),
    code('typescript', `import { DATASET_CARDS, DEFAULT_REQUIREMENT, suitability, rankDatasets, provenanceChecks } from './ml/prep'

// Evaluate every card against the default course-project requirement.
const ranked = rankDatasets(DATASET_CARDS, DEFAULT_REQUIREMENT)
for (const row of ranked) {
  const card = DATASET_CARDS.find(c => c.id === row.id)!
  const s = suitability(card, DEFAULT_REQUIREMENT)
  console.log(row.id, row.overall.toFixed(4), row.verdict, s.failures.length, 'failures', s.warnings.length, 'warnings')
}

// A stricter requirement changes both the scores and the verdicts.
const strict = { ...DEFAULT_REQUIREMENT, task: 'classification' as const, minRows: 5000, maxMissingPct: 10, licenses: ['cc0', 'mit'] as const }
for (const row of rankDatasets(DATASET_CARDS, strict)) console.log(row.id, row.overall.toFixed(4), row.verdict)

// Provenance checks are independent of the requirement.
console.log(provenanceChecks(DATASET_CARDS[2]).score.toFixed(4)) // support ticket export: 0.5833`, 'Evaluating the seven cards with the shared functions.'),
    p(r`The workflow is deliberately mechanical so that the decision is reproducible. The same card, the same requirement and the same functions give the same score, verdict and ranking. What the functions cannot do is decide whether the requirement is the right one: a project that forbids personal data because of its ethics approval and a project that allows it with consent will reach different verdicts on the same card, and both may be correct for their purpose.`),
    example('Choosing between two candidate cards',
      'A regression project with a minimum of 1000 rows, at most 15% missing values and open licences must choose between City Bike Trips and Housing Listings. Compare their scores, verdicts and limitations.',
      ['City Bike Trips: 48,210 rows, 1.8% missing, CC BY 4.0, six of seven documentation items', 'Housing Listings: 520 rows, 22.7% missing, CC BY 4.0, all seven documentation items, scraped'],
      r`\text{score}: \text{city-bikes} = ${f(suitDefault[0].overall, 4)},\qquad \text{house-listing} = ${f(suitDefault[4].overall, 4)}`,
      [r`City Bike Trips: no hard failure, one warning (preprocessing undocumented), score ${f(suitDefault[0].overall, 4)}, verdict caveats.`, r`Housing Listings: two hard failures (520 rows < 1000; 22.7% missing > 15%), one warning (scraped data), score ${f(suitDefault[4].overall, 4)}, verdict unsuitable.`, r`Limitations: bikes — trips under one minute removed, only stations inside the ring road, weather not included; housing — asking prices not sale prices, duplicate removal unverified, one month and one city.`],
      r`City Bike Trips is the usable card: its score is slightly higher and it has no hard failure. Housing Listings must not be used under this requirement despite its high score.`,
      r`The housing card illustrates why the score alone is not a decision: the size and completeness penalties reduce its score by only a few points, but the two hard failures make the verdict unsuitable. The bikes card is a caveat because the publisher did not document its preprocessing, so the student should ask what was cleaned before use.`),
  ] },
  { id: 'lab', title: 'Dataset Repository Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory presents the seven cards as a catalogue. Choose a card and a requirement profile — default, classification, regression, strict or lenient — or adjust the task, minimum rows, maximum missing percentage, maximum majority-class share, permitted licences and personal-data policy by hand. The laboratory shows the card's fields next to the requirement, the eight component scores and weights, the weighted score, the verdict, and the list of hard failures and warnings. A bar chart ranks all seven cards under the current requirement, and a second panel shows the provenance checks and documentation items of the selected card.`),
    list([
      'Set the Catalogue to synthetic teaching cards. Start with the default profile and City Bike Trips: the score is 0.977 and the verdict is caveats because the preprocessing step is undocumented.',
      'Select Clinic Appointment Attendance: the score falls to 0.628 and the verdict is unsuitable, with three hard failures listed (imbalance, licence, personal data).',
      'Switch the profile to lenient: the licence and personal-data failures disappear, but the clinic card remains unsuitable because its 79% majority class exceeds the 75% cap; the other cards become caveats or stay suitable.',
      'Switch to strict: only Retail Order Lines has no hard failure, yet it is a caveat because its majority class is 62% and its limitations and citation are missing.',
      'Raise the minimum rows above 87,600: every synthetic card fails the size check and the verdict of every card becomes unsuitable, while the size component falls smoothly.',
      'Read the provenance panel for Support Ticket Categories: four checks fail and the provenance score is 0.5833.',
    ]),
  ] },
  { id: 'practice', title: 'Practice', kind: 'practice' as const, blocks: [
    h3('Check your understanding'),
    quiz([
      { q: 'What makes a dataset suitable for a project?', options: ['A high weighted score', 'No hard failure, no warning and a score of at least 0.85', 'A recognised licence only', 'A large number of rows'], correct: 1, why: 'Suitability is a decision rule: no hard failure, no warning, and a weighted score of at least 0.85.' },
      { q: 'Under the default requirement, what is the verdict of the Housing Listings card?', options: ['Suitable, because its score is 0.968', 'Caveats, because it is scraped', 'Unsuitable, because it fails on size and missingness', 'Unsuitable, because its licence is not permitted'], correct: 2, why: 'It has 520 rows against a minimum of 1000 and 22.7% missing against a maximum of 15%; both are hard failures, so the verdict is unsuitable whatever the score.' },
      { q: 'How is the size component scored?', options: ['Rows divided by the minimum', 'min(1, ln(rows) / ln(minRows))', '1 if rows ≥ minimum and 0 otherwise', 'The square root of the ratio'], correct: 1, why: 'The score is logarithmic and capped at 1: a card at the minimum scores 1 and with a minimum of 100, a card with 10 rows scores ln 10 / ln 100 = 0.5.' },
      { q: 'Which provenance checks have weight 2 in the provenance score?', options: ['Year, version, schema and citation', 'Source, checksum, documented provenance and licence', 'Source, year, version and checksum', 'Documentation, limitations, citation and contact'], correct: 1, why: 'The eight checks total 12: source 2, checksum 2, provenance documented 2 and licence 2; year, version, schema and citation have weight 1 each.' },
      { q: 'A card has personal data and the requirement allows personal data. What happens?', options: ['The privacy component is 0.6 and a warning is raised', 'The privacy component is 1 and there is no warning', 'The verdict is unsuitable', 'The licence component is set to 0'], correct: 0, why: 'When personal data is allowed the privacy component scores 0.6 and the card receives a warning to confirm consent, purpose limitation and anonymisation.' },
      { q: 'Under the strict classification profile, which card is the only one with no hard failure?', options: ['Air Quality Sensor Hourly', 'Retail Order Lines', 'City Bike Trips', 'Support Ticket Categories'], correct: 1, why: 'Retail Order Lines is a classification dataset with 24,000 rows, 4.2% missing, an MIT licence and no personal data; it is a caveat, not suitable.' },
      { q: 'Why does the air-quality sensor card drop from first place under the default profile to second under the strict profile?', options: ['Its score falls because its missingness is 6.5%', 'It is a regression dataset, so the task fit component becomes 0', 'Its licence is no longer accepted', 'It has personal data'], correct: 1, why: 'The strict profile requires a classification task; the card is regression, so task fit is 0 and the task mismatch is a hard failure.' },
      { q: 'What is the documentation score of a card with five of the seven items present?', options: ['0.5', '0.714', '0.8', '5'], correct: 1, why: 'Five of seven items give 5/7 = 0.714.' },
      { q: 'Which statement about the suitability score is correct?', options: ['It is independent of the requirement', 'It is a policy-weighted sum whose weights and thresholds are choices', 'It is a licence to use the data', 'It replaces the failures list'], correct: 1, why: 'The weights are a policy choice, the sum is compensatory and the score orders the cards; the failures list and the licence text are the binding conditions.' },
      { q: 'A regression card has no majority class. How is its balance component scored?', options: ['0', '0.5', '1', 'It is omitted from the sum'], correct: 2, why: 'When majorityShare is null the card is a regression card and the balance component scores 1.' },
    ]),
    exercises([
      { level: 'basic', q: 'Compute the size component for a card with 500 rows when the minimum is 1000.', hint: 'ln 500 / ln 1000.', answer: 'ln 500 / ln 1000 = 0.8999. The card also fails the size check as a hard failure because 500 < 1000.' },
      { level: 'basic', q: 'A classification card has a majority class of 0.62. Compute its balance component.', hint: '1 − (0.62 − 0.5)/0.5.', answer: '1 − 0.12/0.5 = 0.76.' },
      { level: 'intermediate', q: 'For the Retail Order Lines card under the default requirement, compute the weighted score from its components: task 1, size 1, completeness 0.958, balance 0.76, licence 1, documentation 5/7, provenance 11/12, privacy 1.', hint: 'Multiply each component by its weight and sum.', answer: '0.20 + 0.10 + 0.0958 + 0.076 + 0.15 + 0.1071 + 0.0917 + 0.10 = 0.9206. Verdict caveats: no hard failure, warnings for missing limitations and citation.' },
      { level: 'intermediate', q: 'Compute the provenance score of the Student Wellbeing Survey card: it fails the checksum (2), schema (1) and citation (1) checks out of the total weight 12.', hint: 'Passed weight = 12 − (2 + 1 + 1).', answer: '8/12 = 0.6667.' },
      { level: 'challenge', q: 'A colleague argues that because Housing Listings scores 0.968 it should be preferred to City Bike Trips at 0.977. Explain why the score cannot be compared across different requirement profiles and what the verdict adds.', hint: 'The score is a weighted sum under one requirement; the verdict is a decision rule.', answer: 'Scores are only comparable under the same requirement: the weights and the hard checks depend on the profile. Under the default profile the housing card is unsuitable because it fails size and missingness, so it cannot be preferred whatever its score; the verdict records the hard failures that the compensatory score cannot express. The comparison should be made between cards that have no hard failure.' },
      { level: 'challenge', q: 'Design a requirement profile for a clustering project on anonymous data with at least 3000 rows and at most 8% missing values, where CC0, MIT and CC BY licences are acceptable. Which cards pass with no hard failure and what are their verdicts?', hint: 'The task field accepts only any, classification or regression; a clustering project can use any task.', answer: 'Task any, minRows 3000, maxMissingPct 8, licences cc0/mit/cc-by, allowPersonalData false, maxMajorityShare 0.7. Air Quality Sensor Hourly: 87,600 rows, 6.5% missing, CC0, no personal data — no failure, no warning, score 0.9935, suitable. City Bike Trips: 48,210 rows, 1.8% missing, CC BY — no failure, one documentation warning, caveats. Retail Order Lines: 24,000 rows, 4.2% missing, MIT, majority class 62% — no failure, two documentation warnings, caveats. All other cards fail on rows, missingness, licence, personal data or task.' },
    ]),
    refs([
      'Gebru, T., Morgenstern, J., Vecchione, B., Vaughan, J. W., Wallach, H., Daumé III, H., & Crawford, K. (2021). Datasheets for datasets. Communications of the ACM, 64(12), 86–92. https://doi.org/10.1145/3458723',
      'Mitchell, M., Wu, S., Zaldivar, A., Barnes, P., Vasserman, L., Hutchinson, B., Spitzer, E., Raji, I. D., & Gebru, T. (2019). Model cards for model reporting. Proceedings of the Conference on Fairness, Accountability, and Transparency, 220–229. https://doi.org/10.1145/3287560.3287596',
      'Bender, E. M., & Friedman, B. (2018). Data statements for natural language processing: Toward mitigating system bias and enabling better science. Transactions of the Association for Computational Linguistics, 6, 587–604. https://doi.org/10.1162/tacl_a_00041',
      'Dua, D., & Graff, C. UCI Machine Learning Repository. University of California, Irvine, School of Information and Computer Sciences. https://archive.ics.uci.edu/',
      'Vanschoren, J., van Rijn, J. N., Bischl, B., & Torgo, L. (2014). OpenML: Networked science in machine learning. ACM SIGKDD Explorations Newsletter, 15(2), 49–60. https://doi.org/10.1145/2641190.2641198',
      'Wilkinson, M. D., et al. (2016). The FAIR Guiding Principles for scientific data management and stewardship. Scientific Data, 3, 160018. https://doi.org/10.1038/sdata.2016.18',
      'Creative Commons. About CC Licenses. https://creativecommons.org/share-your-work/cclicenses/',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'dataset-repository',
  title: 'Dataset Repository',
  subtitle: 'Dataset cards, provenance checks, licence and privacy policies, weighted suitability scores and ranking under requirements',
  intro: r`Before a dataset is downloaded it must be judged: who published it, under which licence, how large it is, what is missing, what is known to be wrong with it, and whether it fits the purpose. This planet documents eight real datasets with their sources and licences, builds a catalogue of seven synthetic teaching cards, scores each one against an explicit requirement with a weighted sum of eight components, separates hard failures from soft warnings, and ranks the cards under default, strict and lenient profiles. It derives the size, completeness and balance formulas, the provenance check weights and the verdict rule, and shows why a high score does not make a card usable. The interactive laboratory lets you pick a card and a requirement profile and watch the score, verdict, failures and ranking change together.`,
}, chapters)

export default content
