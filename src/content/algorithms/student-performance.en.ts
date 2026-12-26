import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'student-performance', language: 'en', title: 'Student Performance Predictor', subtitle: 'Multiple linear regression and honest evaluation', intro: 'Predict a score from study hours, attendance and prior score, using synthetic data only.', chapters: [
 { id: 'idea', title: 'Framing the problem', kind: 'fundamentals', blocks: [
  p('Objectives: fit a multiple regression, compare actual with predicted values and read error metrics. Prerequisites: matrices and derivatives.'),
  p('Features must be known before the outcome, otherwise information leaks. Fit on training students and report errors on others.') ] },
 { id: 'math', title: 'Derivation and metrics', kind: 'math', blocks: [
  e('Objective', r`J(w)=\lVert y-Xw\rVert^2`),
  e('Setting the gradient to zero', r`-2X^{\top}(y-Xw)=0\ \Rightarrow\ X^{\top}Xw=X^{\top}y`),
  e('Metrics', r`\mathrm{MAE}=\tfrac1n\sum|y_i-\hat y_i|,\quad\mathrm{RMSE}=\sqrt{\tfrac1n\sum(y_i-\hat y_i)^2},\quad R^2=1-\frac{\sum(y_i-\hat y_i)^2}{\sum(y_i-\bar y)^2}`),
  p('X has a column of ones for the intercept, and the solution is unique when its columns are independent. A coefficient is an association with other features held fixed, not proof of cause.') ] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'Three students', problem: 'Actual 60, 70, 80; predicted 62, 69, 75.', given: ['mean actual 70'], formula: r`e_i=y_i-\hat y_i`, steps: ['Errors are -2, 1, 5', 'MAE = 8/3 ≈ 2.666667', 'RMSE = √10 ≈ 3.162278', 'R² = 1 - 30/200 = 0.85'], answer: 'MAE 2.67, RMSE 3.16, R² 0.85', interpretation: 'RMSE weights the large error more.' },
  { t: 'chart', chart: { title: 'Actual against predicted', xLabel: 'predicted', yLabel: 'actual', caption: 'Points on the line are exact.', series: [{ name: 'students', kind: 'scatter', pts: [[62, 60], [69, 70], [75, 80]] }, { name: 'perfect', pts: [[60, 60], [80, 80]], dashed: true }] } },
  p('Real use would need consent, fairness checks across groups and human judgement. A prediction must not limit a student’s opportunities.') ] },
 lab('The lab draws 120 synthetic students from a known linear rule plus noise, trains on 90 and tests on 30. It breaks one prediction into its terms, compares two profiles and shows training and test errors with residuals. Because the rule is linear, results are optimistic compared with real data.'),
 practice('A test R² below 0 means', ['a coding error always', 'worse than predicting the test mean', 'perfect fit'], 1, 'The squared error exceeds that baseline.', 'If all errors are 4, what are MAE and RMSE?', 'Both are 4.', ['James, G., Witten, D., Hastie, T. and Tibshirani, R. (2021). An Introduction to Statistical Learning, 2nd ed. Springer. https://www.statlearning.com', 'Cortez, P. and Silva, A. (2008). Using data mining to predict secondary school student performance. Proceedings of FUBUTEC 2008, 5–12.']) ] }
export default content
