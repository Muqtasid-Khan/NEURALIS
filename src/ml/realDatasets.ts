// Real datasets, each checked against the linked source page on the date below.
// A value that could not be confirmed is null and named in `unverified`; scoring never treats it as a pass.
import type { DatasetCard, DocKey } from './prep'

export const VERIFIED_ON = '2026-12-25'

export interface RealDataset extends DatasetCard {
  url: string
  featureTypes: string
  applications: string
  unverified: string[]
}

const docs = (present: DocKey[]): DatasetCard['docs'] => ({
  description: present.includes('description'), schema: present.includes('schema'), provenance: present.includes('provenance'),
  license: present.includes('license'), preprocessing: present.includes('preprocessing'), limitations: present.includes('limitations'), citation: present.includes('citation'),
})

export const REAL_DATASETS: RealDataset[] = [
  {
    id: 'wine-quality', name: 'Wine Quality', domain: 'Food science', source: 'Cortez et al., UCI Machine Learning Repository', year: 2009,
    url: 'https://archive.ics.uci.edu/dataset/186/wine+quality', license: 'CC BY 4.0', licenseType: 'cc-by',
    rows: 4898, features: 11, featureTypes: 'real-valued physicochemical measurements', target: 'quality (sensory score, 0–10)', task: 'regression', missingPct: 0, majorityShare: null,
    docs: docs(['description', 'schema', 'provenance', 'license', 'limitations', 'citation']), version: '', checksum: '', personalData: false, collection: 'observed',
    applications: 'Regression, ordinal classification, outlier detection, feature selection',
    limitations: ['Only Portuguese vinho verde wines', 'No grape type, brand or price', 'The page lists 4898 instances but ships separate red and white files; count rows after download'],
    warnings: ['The listed instance count needs checking against the two files.'],
    summary: 'Physicochemical tests and sensory quality scores for red and white vinho verde wines.', unverified: ['version', 'checksum', 'combined row count of both files'],
  },
  {
    id: 'bike-sharing', name: 'Bike Sharing', domain: 'Mobility', source: 'Fanaee-T, UCI Machine Learning Repository', year: 2013,
    url: 'https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset', license: 'CC BY 4.0', licenseType: 'cc-by',
    rows: 17389, features: 13, featureTypes: 'date, categorical, binary and continuous', target: 'cnt (rental count)', task: 'regression', missingPct: 0, majorityShare: null,
    docs: docs(['description', 'schema', 'provenance', 'license', 'preprocessing', 'citation']), version: '', checksum: '', personalData: false, collection: 'observed',
    applications: 'Count regression, time series, event detection',
    limitations: ['One bike-share system, years 2011 and 2012 only', 'Weather variables are stored normalised', 'casual + registered equals cnt, so using them as features leaks the target'],
    summary: 'Hourly and daily rental counts from Capital Bikeshare with weather and calendar fields.', unverified: ['version', 'checksum'],
  },
  {
    id: 'adult', name: 'Adult (Census Income)', domain: 'Social science', source: 'Becker and Kohavi, UCI Machine Learning Repository', year: 1996,
    url: 'https://archive.ics.uci.edu/dataset/2/adult', license: 'CC BY 4.0', licenseType: 'cc-by',
    rows: 48842, features: 14, featureTypes: 'categorical and integer', target: 'income above 50K', task: 'classification', missingPct: null, majorityShare: 0.7607,
    docs: docs(['description', 'schema', 'provenance', 'license', 'citation']), version: '', checksum: '', personalData: true, collection: 'survey',
    applications: 'Binary classification, categorical encoding, fairness analysis',
    limitations: ['Extracted from the 1994 US census, so incomes and demographics are dated', 'Includes race and sex, so models can reproduce social bias', 'Has missing values'],
    summary: 'Census records used to predict whether annual income exceeds 50K.', unverified: ['cell-level missing share', 'version', 'checksum'],
  },
  {
    id: 'sms-spam', name: 'SMS Spam Collection', domain: 'Text', source: 'Almeida and Hidalgo, UCI Machine Learning Repository', year: 2012,
    url: 'https://archive.ics.uci.edu/dataset/228/sms+spam+collection', license: 'CC BY 4.0', licenseType: 'cc-by',
    rows: 5574, features: 1, featureTypes: 'raw message text', target: 'ham or spam', task: 'classification', missingPct: null, majorityShare: 4827 / 5574,
    docs: docs(['description', 'provenance', 'license', 'citation']), version: '', checksum: '', personalData: true, collection: 'observed',
    applications: 'Text classification, naive Bayes, imbalanced learning',
    limitations: ['Imbalanced: 4827 legitimate against 747 spam', 'English messages collected before 2012', 'Real messages may contain personal details'],
    summary: 'Labelled SMS messages for spam filtering research.', unverified: ['missing share', 'version', 'checksum'],
  },
  {
    id: 'air-quality', name: 'Air Quality (Italian city)', domain: 'Environment', source: 'S. De Vito, UCI Machine Learning Repository', year: 2008,
    url: 'https://archive.ics.uci.edu/dataset/360/air+quality', license: 'Conflicting: CC BY 4.0 label, research-only note', licenseType: 'research-only',
    rows: 9358, features: 15, featureTypes: 'date, time and sensor readings', target: 'reference gas concentrations', task: 'regression', missingPct: null, majorityShare: null,
    docs: docs(['description', 'schema', 'provenance', 'license', 'limitations', 'citation']), version: '', checksum: '', personalData: false, collection: 'observed',
    applications: 'Sensor calibration, time series, missing-data handling, drift detection',
    limitations: ['One device in one city, March 2004 to February 2005', 'Missing values are coded as -200', 'Sensor drift and cross-sensitivity are reported'],
    warnings: ['The source page shows both CC BY 4.0 and a research-only, no-commercial-use statement; it is treated as the stricter one.'],
    summary: 'Hourly responses of a gas multisensor device next to reference analyser readings.', unverified: ['which licence statement governs', 'missing share', 'version', 'checksum'],
  },
  {
    id: 'palmer-penguins', name: 'Palmer Penguins', domain: 'Ecology', source: 'Horst, Hill and Gorman (palmerpenguins)', year: 2020,
    url: 'https://github.com/allisonhorst/palmerpenguins', license: 'CC0', licenseType: 'cc0',
    rows: 344, features: 7, featureTypes: 'numeric and categorical', target: 'species', task: 'classification', missingPct: 0.69, majorityShare: 152 / 344,
    docs: docs(['description', 'schema', 'provenance', 'license', 'preprocessing', 'citation']), version: 'v0.1.0', checksum: 'f204db2c753b0937', personalData: false, collection: 'observed',
    applications: 'Multiclass classification, visualisation, mixed-type preprocessing',
    limitations: ['Small: 344 penguins', 'Three species from one Antarctic archipelago'],
    summary: 'Size measurements of three penguin species.', unverified: [],
  },
  {
    id: 'fashion-mnist', name: 'Fashion-MNIST', domain: 'Computer vision', source: 'Xiao, Rasul and Vollgraf, Zalando Research', year: 2017,
    url: 'https://github.com/zalandoresearch/fashion-mnist', license: 'MIT', licenseType: 'mit',
    rows: 70000, features: 784, featureTypes: '28×28 grayscale pixels', target: 'clothing class (10)', task: 'classification', missingPct: 0, majorityShare: 0.1,
    docs: docs(['description', 'schema', 'provenance', 'license', 'citation']), version: '', checksum: '8d4fb7e6c68d591d4c3dfef9ec88bf0d', personalData: false, collection: 'derived',
    applications: 'Image classification, convolutional networks, dimensionality reduction',
    limitations: ['Small grayscale product images', 'One retailer'],
    summary: 'Zalando article images in 10 classes, 60,000 training and 10,000 test.', unverified: ['version'],
  },
  {
    id: 'cifar-10', name: 'CIFAR-10', domain: 'Computer vision', source: 'Krizhevsky, Nair and Hinton, University of Toronto', year: 2009,
    url: 'https://www.cs.toronto.edu/~kriz/cifar.html', license: 'Not specified by the publisher', licenseType: 'unknown',
    rows: 60000, features: 3072, featureTypes: '32×32 colour pixels', target: 'object class (10)', task: 'classification', missingPct: null, majorityShare: 0.1,
    docs: docs(['description', 'schema', 'provenance', 'citation']), version: 'python version', checksum: 'c58f30108f718f92721af3b95e74349a', personalData: false, collection: 'derived',
    applications: 'Image classification, transfer learning',
    limitations: ['Subset of Tiny Images, a collection that has since been withdrawn', 'Very low resolution'],
    warnings: ['No licence is stated on the publisher page; get clarification before reuse beyond study.'],
    summary: 'Labelled colour images in 10 classes, 6000 per class.', unverified: ['licence', 'missing share'],
  },
]
