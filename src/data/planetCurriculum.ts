import { DETAILS } from './details'
import type { Galaxy, Planet } from './universe'

export interface PlanetUnit {
  id: string
  title: string
  focus: string
  explanation: string
  activity: string
  checkpoint: string
  formula: string
}

const FORMULAS: Record<string, string> = {
  knn: 'd(x, x_i) = sqrt(sum_j (x_j - x_ij)^2)  |  prediction = majority vote',
  'naive-bayes': 'P(C|x) proportional to P(C) product_j P(x_j|C)',
  'linear-regression': 'y_hat = X beta  |  beta_hat = (X^T X)^-1 X^T y  |  MSE = mean((y-y_hat)^2)',
  'logistic-regression': 'P(y=1|x) = sigmoid(w^T x + b)  |  sigmoid(z) = 1/(1+exp(-z))',
  svm: 'minimize 0.5 ||w||^2 subject to y_i(w^T x_i + b) >= 1',
  'decision-trees': 'Gini(S) = 1 - sum_k p_k^2  |  gain = parent impurity - weighted child impurity',
  'random-forests': 'prediction = majority_vote(T_1(x), ..., T_B(x))',
  'k-means': 'J = sum_i ||x_i - mu_cluster(i)||^2',
  pca: 'Sigma v = lambda v  |  Z = X W_k',
  'linear-algebra': 'A x = b  |  A = U Sigma V^T',
  probability: 'P(A|B) = P(A intersection B)/P(B)  |  E[X] = sum_x x P(X=x)',
  statistics: 'mean = sum(x_i)/n  |  sample variance = sum((x_i-mean)^2)/(n-1)',
  calculus: 'derivative = limit_h_to_0 (f(x+h)-f(x))/h  |  gradient = vector of partial derivatives',
  optimization: 'theta* = argmin_theta J(theta)  |  theta_next = theta - eta gradient(J)',
  'gradient-descent': 'theta_next = theta - eta gradient(J(theta))',
  'loss-functions': 'empirical risk = (1/n) sum_i L(f_theta(x_i), y_i)',
  regularization: 'J_regularized(theta) = J_data(theta) + lambda Omega(theta)',
  distance: 'Euclidean distance = sqrt(sum_j (x_j-y_j)^2)  |  Manhattan = sum_j |x_j-y_j|',
  eigen: 'A v = lambda v  |  det(A - lambda I) = 0',
  dactylovox: '21 landmarks × 3 coordinates = 63 features  |  d(x,z) = sqrt(sum_j (x_j-z_j)^2)  |  prediction = majority vote among k nearest labelled examples',
  'fmcg-demand': 'WAPE = sum|y - y_hat| / sum(y)  |  SS = z_alpha * sigma_L  |  ROP = mu_L + SS  |  S = mu_(L+R) + z_alpha * sigma_(L+R)  |  RHS = 100 * [0.40(1 - P_stockout) + 0.25(1 - excess/S) + 0.20(1 - P_expiry) + 0.15(1 - WAPE)]',
  'predictive-maintenance': 'D(t) = sum_k w_k max(0, d_k(t))  |  HI(t) = 100(1 - D/D_fail)  |  ln D(t) = a + b t  |  RUL = ln(D_fail / D_now) / b  |  k* = argmin_k R(k)',
}

const stepNames = [
  ['Orientation', 'Define the problem and the question this topic answers.'],
  ['Core concepts', 'Identify the objects, vocabulary, assumptions and outputs.'],
  ['Mathematical model', 'Translate the idea into notation and relationships that can be checked.'],
  ['Method and workflow', 'Follow the procedure in a reproducible order, from inputs to output.'],
  ['Worked investigation', 'Trace a small, transparent example and explain every step.'],
  ['Visual interpretation', 'Read the geometry, plot, table or diagnostic that reveals behaviour.'],
  ['Experiment and sensitivity', 'Change one input at a time and compare under fixed conditions.'],
  ['Applications and limits', 'Connect the method to a realistic use case and identify its assumptions.'],
  ['Practice and mastery', 'Test understanding and explain the result in your own words.'],
] as const

export function buildPlanetUnits(galaxy: Galaxy, planet: Planet): PlanetUnit[] {
  const detail = DETAILS[planet.id]
  const idea = detail?.idea ?? planet.blurb
  const mechanics = detail?.how ?? 'Study the inputs and outputs of this topic, identify its assumptions, and trace how each stage transforms information.'
  const use = detail?.use ?? 'Place this topic inside a complete machine-learning workflow: justify the choice, prepare suitable data, inspect the result and communicate limitations.'
  const formula = FORMULAS[planet.id] ?? 'inputs -> representation -> method -> output -> evaluation'
  const explanations = [
    'Start with the question: ' + idea + ' Place the topic within ' + galaxy.title + ' and distinguish the problem it solves from neighbouring methods.',
    'The central idea is: ' + idea + ' Define every input, output and technical term before using the method. State assumptions explicitly.',
    'A useful mathematical lens is: ' + formula + '. Connect each symbol to a quantity in the problem. Check dimensions, domains and output meaning.',
    mechanics + ' Write the workflow as a sequence of decisions. At every stage, record what enters, what is calculated and what leaves.',
    'Construct a small, clearly labelled dataset or scenario. Work through the inputs in order, show intermediate quantities, and explain how the final result follows from the stated rule. Do not report a score unless it has actually been computed.',
    'Choose a visual that matches the question: a scatter plot for relationships, a boundary or surface for geometry, a distribution for uncertainty, or a diagnostic table for errors. Explain the axes and state one conclusion and one limitation.',
    'Run a controlled experiment: choose a baseline, change one parameter or data condition, and compare while keeping the split and evaluation protocol fixed. Record the direction of change and explain a plausible mechanism.',
    use + ' Examine failure conditions such as unsuitable features, violated assumptions, data leakage, distribution shift, small samples or misleading evaluation.',
    'You should now be able to define ' + planet.title + ', explain its central rule, trace an example, interpret a visual, and defend when the method should or should not be used.',
  ]
  return stepNames.map(([name, focus], i) => ({
    id: planet.id + '-unit-' + (i + 1),
    title: planet.title + ': ' + name,
    focus,
    explanation: explanations[i],
    activity: i === 6 ? 'Record a baseline, change one factor, and compare under the same evaluation conditions.' : i === 4 ? 'Write down a tiny input example, show the intermediate steps, and annotate the final output.' : i === 5 ? 'Sketch or select a visual, label its axes, and write one evidence-based interpretation.' : 'Create a short note linking the concept to the inputs, operation and output.',
    checkpoint: i === 8 ? 'Can you explain ' + planet.title + ' without relying on its name alone, and identify one limitation?' : 'What is the main decision or idea in this part, and what evidence would support your explanation?',
    formula,
  }))
}
