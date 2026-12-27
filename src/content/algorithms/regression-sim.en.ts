import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'regression-sim', title: 'Regression Simulator', subtitle: 'Fit a line and see what least squares minimises', intro: 'Fit a line and see what least squares minimises.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: derive the least-squares line and judge its fit. Prerequisites: partial derivatives and Linear Regression.`),
  def('Residual', r`The observed value minus the fitted value, $e_i=y_i-a-bx_i$.`),
  p(r`Minimise $S(a,b)=\sum e_i^2$. Setting $\partial S/\partial a=0$ gives $a=\bar y-b\bar x$. Substituting it and setting $\partial S/\partial b=0$ gives the slope below, provided the $x_i$ are not all equal.`),
  eq('Least-squares slope', r`b=\frac{\sum(x_i-\bar x)(y_i-\bar y)}{\sum(x_i-\bar x)^2},\qquad R^2=1-\frac{SSE}{SST}`),
  p(r`Limitations: outliers pull the line, and a high training $R^2$ does not show causation or good prediction on new data. Always inspect residuals. Application: estimating demand from price.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Four points', 'Fit (1,2), (2,3), (3,5), (4,6).', ['mean x = 2.5', 'mean y = 4'], r`b=S_{xy}/S_{xx}`, [r`$S_{xy}=7,\;S_{xx}=5,\;b=1.4$`, r`$a=4-1.4(2.5)=0.5$`, r`Residuals $0.1,-0.3,0.3,-0.1$, so $SSE=0.2$`, r`$R^2=1-0.2/10=0.98$`], 'y = 0.5 + 1.4x, R² = 0.98', 'The line explains most of the variation in these four points.'),
  chart({ title: 'Try a slope', xLabel: 'x', yLabel: 'y', caption: 'The line passes through the mean point. Slope 1.4 gives the least squared error.', params: [{ id: 'b', label: 'slope', min: 0, max: 3, step: 0.2, init: 1 }], build: v => [{ name: 'data', kind: 'scatter', pts: [[1, 2], [2, 3], [3, 5], [4, 6]] }, { name: 'line', pts: [[1, 4 - 1.5 * v.b], [4, 4 + 1.5 * v.b]] }] }),
  quiz([{ q: 'What does least squares minimise?', options: ['Sum of squared residuals', 'Sum of residuals', 'Largest residual', 'Number of outliers'], correct: 0, why: 'By definition of the objective.' }, { q: 'A curved residual pattern suggests what?', options: ['The straight-line form is inadequate', 'The fit is exact', 'R² equals 1', 'x is constant'], correct: 0, why: 'Structure is left unexplained.' }]),
  exercises([{ level: 'basic', q: 'Predict y at x = 5 from the fitted line, and state one risk.', answer: '7.5. It is extrapolation beyond the observed x range.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])
