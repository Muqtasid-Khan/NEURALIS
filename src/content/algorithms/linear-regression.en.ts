import type { PlanetContent, Chapter } from '../types'

const T = String.raw

const chapters: Chapter[] = [
 {id:'model',title:'The Linear Regression Model',kind:'fundamentals',blocks:[
  {t:'p',text:'Linear regression models the conditional mean of a numerical response as a linear function of one or more predictors. The model is linear in its unknown coefficients; predictors may be transformed while retaining that property.'},
  {t:'eq',label:'Simple population model',tex:T`Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i`},
  {t:'p',text:'The intercept beta_0 is the conditional mean at x=0 when that point is meaningful. The slope beta_1 is the change in conditional mean for a one-unit increase in x. The disturbance epsilon represents variation not captured by the mean function. Individual observations do not generally lie on the fitted line.'},
  {t:'eq',label:'Multiple regression in matrix form',tex:T`\mathbf y = X\boldsymbol{\beta} + \boldsymbol{\varepsilon},\qquad \hat{\mathbf y}=X\hat{\boldsymbol{\beta}}`},
  {t:'p',text:'For n observations and p predictors, X is an n by (p+1) design matrix when an intercept column is included. A multiple-regression slope is a conditional association: its interpretation holds with the other included predictors fixed. It is not automatically a causal effect.'},
  {t:'table',caption:'Model interpretation',head:['Statement','Correct interpretation'],rows:[['Linear model','The conditional mean is linear in coefficients.'],['Residual','Observed response minus fitted response.'],['Slope','Conditional association per unit of a predictor.'],['High R-squared','Not proof of causality, correct assumptions or good future predictions.'],['Transformed predictors','Polynomial and interaction terms can be used while remaining linear in coefficients.']]},
  {t:'note',kind:'warn',title:'Association is not causation',text:'A fitted slope does not establish that changing a predictor causes the response to change. Confounding, selection and reverse causality can distort observational associations.'}
 ]},
 {id:'ols-derivation',title:'Ordinary Least Squares: Derivation and Geometry',kind:'math',blocks:[
  {t:'p',text:'Ordinary least squares chooses coefficients to minimise the sum of squared residuals. Squaring makes positive and negative residuals contribute positively and penalises large residuals more heavily.'},
  {t:'eq',label:'Residual sum of squares',tex:T`S(b_0,b_1)=\sum_{i=1}^{n}(y_i-b_0-b_1x_i)^2`},
  {t:'p',text:'Differentiate with respect to the intercept and slope, then set both derivatives to zero. These first-order conditions are the normal equations.'},
  {t:'eq',label:'Simple-regression OLS estimates',tex:T`\hat b_1=\frac{S_{xy}}{S_{xx}},\qquad \hat b_0=\bar y-\hat b_1\bar x`},
  {t:'eq',label:'Corrected sums',tex:T`S_{xy}=\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y),\qquad S_{xx}=\sum_{i=1}^{n}(x_i-\bar x)^2`},
  {t:'example',title:'A complete hand calculation',problem:'Fit a line to (1,2), (2,3), (3,5), (4,4).',given:['\\bar x = 2.5','\\bar y = 3.5','S_{xx} = 5','S_{xy} = 4'],formula:T`\\hat b_1=\\frac{S_{xy}}{S_{xx}},\\qquad \\hat b_0=\\bar y-\\hat b_1\\bar x`,steps:['\\hat b_1 = 4/5 = 0.8.','\\hat b_0 = 3.5 - 0.8(2.5) = 1.5.','Predictions: 2.3, 3.1, 3.9, 4.7.','Residuals (observed minus fitted): -0.3, -0.1, 1.1, -0.7.','RSS = 0.09 + 0.01 + 1.21 + 0.49 = 1.80; MSE = 1.80/4 = 0.45.'],answer:'$\\hat y=1.5+0.8x$',interpretation:'The fitted response increases by 0.8 units per one-unit increase in x in this sample. This is descriptive, not causal evidence.'},
  {t:'eq',label:'Normal equations',tex:T`X^{\mathsf T}(\mathbf y-X\hat{\boldsymbol{\beta}})=\mathbf 0`},
  {t:'p',text:'Geometrically, OLS projects the response vector onto the column space of X. The residual vector is orthogonal to every column of X. With an intercept, residuals sum to zero up to numerical precision.'},
  {t:'note',kind:'info',title:'Numerical stability',text:'Use a stable least-squares solver such as QR or SVD. Explicitly computing the inverse of X transpose X can worsen numerical error when predictors are ill-conditioned.'}
 ]},
 {id:'multiple-regression',title:'Multiple Predictors and Collinearity',kind:'concepts',blocks:[
  {t:'eq',label:'Multiple linear regression',tex:T`E(Y\mid\mathbf x)=\beta_0+\beta_1x_1+\cdots+\beta_px_p`},
  {t:'p',text:'A slope beta_j describes the expected response difference for a one-unit increase in predictor j while the other included predictors are held fixed. This conditional interpretation can differ from a simple-regression slope when predictors are associated.'},
  {t:'example',title:'Interpret coefficients with units',problem:'A fitted model predicts monthly energy use in kWh: y_hat = 120 - 3.2 temperature + 0.45 floor_area.',given:['Temperature is measured in degrees Celsius.','Floor area is measured in square metres.'],formula:'Change in fitted response = coefficient times predictor change',steps:['Holding floor area fixed, a one-degree temperature increase is associated with 3.2 fewer predicted kWh per month.','Holding temperature fixed, one additional square metre is associated with 0.45 more predicted kWh per month.','The intercept describes zero temperature and zero floor area, which is not practically meaningful here.'],answer:'Interpret slopes conditionally and with their units.',interpretation:'Coefficient meanings depend on units, coding, included variables and the observed data range.'},
  {t:'eq',label:'Variance inflation factor',tex:T`\operatorname{VIF}_j=\frac{1}{1-R_j^2}`},
  {t:'p',text:'R-squared j is obtained by regressing predictor j on the other predictors. Strong collinearity can make coefficients unstable and standard errors large even when predictions inside the observed region remain useful. No single VIF threshold diagnoses every model.'},
  {t:'table',caption:'Possible responses to collinearity',head:['Approach','Benefit','Caution'],rows:[['Collect informative data','May separate predictor effects','May not be feasible.'],['Remove redundant predictors','Simplifies interpretation','Can discard information.'],['Ridge regression','Stabilises coefficients by shrinkage','Introduces bias.'],['Principal components','Uses orthogonal directions','Reduces direct interpretability.']]}
 ]},
 {id:'assumptions-inference',title:'Assumptions and Statistical Inference',kind:'advanced',blocks:[
  {t:'p',text:'OLS can be computed without normally distributed errors. Classical standard errors, confidence intervals and tests require additional assumptions. State which assumptions support the specific inferential claim.'},
  {t:'table',caption:'Classical conditions',head:['Condition','Meaning','Potential consequence if violated'],rows:[['Zero conditional mean','E(epsilon | X)=0','Coefficient estimates may be biased.'],['Independent or correctly modelled dependence','Errors follow the assumed dependence structure','Conventional standard errors may be invalid.'],['Constant conditional variance','Var(epsilon | X)=sigma squared','Classical standard errors may be unreliable.'],['Full column rank','No exact linear dependence among columns of X','Coefficients are not uniquely identified.'],['Normal errors','Conditional errors are normally distributed','Exact small-sample classical t and F inference may not apply.']]},
  {t:'p',text:'The Gauss-Markov theorem states that under the linear model, zero conditional mean, uncorrelated homoscedastic errors and full column rank, OLS is the best linear unbiased estimator. Best is restricted to the class of linear unbiased estimators; it is not a universal claim about every estimator.'},
  {t:'eq',label:'Classical coefficient covariance',tex:T`\operatorname{Var}(\hat{\boldsymbol{\beta}}\mid X)=\sigma^2(X^{\mathsf T}X)^{-1}`},
  {t:'eq',label:'Residual variance estimate',tex:T`s^2=\frac{\operatorname{RSS}}{n-p-1}`},
  {t:'p',text:'A confidence interval for the conditional mean concerns uncertainty in the estimated mean response. A prediction interval for a new individual response is wider because it also includes individual residual variation.'},
  {t:'note',kind:'warn',title:'Diagnostics are evidence, not proof',text:'Residual plots can reveal curvature, changing spread, outliers and dependence. A plot without obvious patterns does not prove every assumption or guarantee future performance.'}
 ]},
 {id:'gradient-descent',title:'Gradient Descent and Optimisation',kind:'math',blocks:[
  {t:'p',text:'Iterative optimisation is useful for large datasets and regularised extensions. Gradient descent updates coefficients in a direction that locally decreases the objective.'},
  {t:'eq',label:'Mean squared error objective',tex:T`J(\boldsymbol{\beta})=\frac{1}{n}\lVert X\boldsymbol{\beta}-\mathbf y\rVert_2^2`},
  {t:'eq',label:'Gradient',tex:T`\nabla J(\boldsymbol{\beta})=\frac{2}{n}X^{\mathsf T}(X\boldsymbol{\beta}-\mathbf y)`},
  {t:'eq',label:'Gradient update',tex:T`\boldsymbol{\beta}_{t+1}=\boldsymbol{\beta}_t-\eta\nabla J(\boldsymbol{\beta}_t)`},
  {t:'p',text:'The learning rate eta controls step size. A value that is too small can make convergence slow; one that is too large can cause oscillation or divergence. Feature scaling often improves conditioning. Least-squares objectives are convex, so every stationary point is a global minimiser, although rank deficiency can yield multiple coefficient vectors with identical fitted values.'},
  {t:'example',title:'One gradient step',problem:'For observations (1,2) and (2,3), use an intercept, initialise both coefficients at zero and take eta=0.1 for J=(1/n) sum (prediction-target)^2.',given:['Initial predictions: 0 and 0.','Errors prediction minus target: -2 and -3.','Design rows: (1,1) and (1,2).'],formula:T`\nabla J=\frac{2}{n}X^{\mathsf T}(X\boldsymbol{\beta}-\mathbf y)`,steps:['Intercept gradient = -5.','Slope gradient = -8.','Updated intercept = 0 - 0.1(-5) = 0.5.','Updated slope = 0 - 0.1(-8) = 0.8.'],answer:'After one step, intercept=0.5 and slope=0.8.',interpretation:'This is one update, not the converged OLS solution. Monitor the objective and gradient norm over subsequent iterations.'},
  {t:'note',kind:'info',title:'Keep loss conventions consistent',text:'If the objective is RSS divided by 2n instead of n, its gradient is half as large. Both conventions are valid, but the learning rate must match the definition.'}
 ]},
 {id:'regularisation',title:'Regularisation and Model Extensions',kind:'advanced',blocks:[
  {t:'p',text:'Regularisation adds a penalty to the data-fit objective. It discourages large coefficients and can improve prediction stability. Predictors should generally be scaled before penalising coefficients; the intercept is usually left unpenalised.'},
  {t:'eq',label:'Ridge objective',tex:T`\operatorname{RSS}+\lambda\sum_{j=1}^{p}\beta_j^2`},
  {t:'eq',label:'Lasso objective',tex:T`\operatorname{RSS}+\lambda\sum_{j=1}^{p}|\beta_j|`},
  {t:'table',caption:'Regularised regression',head:['Method','Penalty','Typical effect'],rows:[['Ridge (L2)','Sum of squared coefficients','Shrinks coefficients, usually not exactly to zero.'],['Lasso (L1)','Sum of absolute coefficients','Can set some coefficients exactly to zero.'],['Elastic Net','Combination of L1 and L2','Combines shrinkage and sparse selection behaviour.']]},
  {t:'p',text:'Lambda controls penalty strength. At zero, the objective reduces to unpenalised least squares; larger values increase shrinkage. Select lambda using validation or cross-validation within training data, never by repeatedly optimising the final test score.'},
  {t:'eq',label:'Polynomial feature model',tex:T`E(Y\mid x)=\beta_0+\beta_1x+\beta_2x^2`},
  {t:'p',text:'A quadratic curve is nonlinear in x but linear in its coefficients. Higher-order polynomials can oscillate and extrapolate poorly. An interaction term lets the association of one predictor depend on another: for beta_0 + beta_1 x_1 + beta_2 x_2 + beta_3 x_1 x_2, the conditional slope in x_1 is beta_1 + beta_3 x_2.'}
 ]},
 {id:'evaluation',title:'Evaluation, Residuals and Responsible Use',kind:'applications',blocks:[
  {t:'p',text:'Evaluate regression on observations not used to fit coefficients. Random splitting is not always suitable: chronological data need time-aware evaluation, and repeated measurements need group-aware splitting to prevent leakage.'},
  {t:'table',caption:'Regression metrics',head:['Metric','Definition','Interpretation'],rows:[['MAE','mean absolute(y - prediction)','Average absolute error in target units.'],['MSE','mean squared(y - prediction)','Penalises large errors; squared target units.'],['RMSE','square root of MSE','Error in target units, sensitive to large errors.'],['R-squared','1 - RSS/TSS','Relative to predicting the evaluation mean; can be negative out of sample.']]},
  {t:'note',kind:'warn',title:'R-squared is not a universal quality score',text:'R-squared depends on target variation and evaluation sample. It does not establish causality, correct assumptions, acceptable error or robustness to distribution shift.'},
  {t:'list',ordered:true,items:['Define the target, prediction time and unit of analysis.','Split data respecting time, groups and repeated observations.','Fit imputation, scaling, encoding and feature selection on training data only.','Tune model form and regularisation using cross-validation inside training data.','Refit the selected pipeline on all training data.','Evaluate once on the untouched test set and report limitations.','Monitor performance and drift after deployment.']},
  {t:'lab'},
  {t:'quiz',items:[
   {q:'What does OLS minimise?',options:['Sum of absolute residuals','Sum of squared residuals','Number of predictors','Variance of x'],correct:1,why:'OLS minimises RSS, the sum of squared residuals.'},
   {q:'The simple-regression slope equals:',options:['y-bar divided by x-bar','Sxy divided by Sxx','Sxx divided by Sxy','RSS divided by n'],correct:1,why:'The slope is the corrected cross-product sum divided by the corrected predictor sum of squares.'},
   {q:'A multiple-regression coefficient is interpreted:',options:['Without regard to other predictors','Holding other included predictors fixed','As a guaranteed causal effect','Only when R-squared is one'],correct:1,why:'It is a conditional association given the other included predictors.'},
   {q:'Normal errors are:',options:['Required to compute OLS','Used for exact classical small-sample inference','Proof of no omitted variables','A requirement for R-squared'],correct:1,why:'OLS can be computed without normality; normality supports exact finite-sample classical inference.'},
   {q:'Why scale predictors before ridge or lasso?',options:['To make target categorical','To make penalty strength comparable across feature scales','To force R-squared to increase','To remove all outliers'],correct:1,why:'Coefficient magnitudes depend on feature units, so scaling makes penalties more comparable.'}
  ]},
  {t:'exercises',items:[
   {level:'basic',q:'For x=(1,2,3), y=(2,3,5), calculate the OLS slope and intercept.',hint:'Calculate x-bar, y-bar, Sxx and Sxy.',answer:'x-bar=2, y-bar=10/3, Sxx=2 and Sxy=3. Thus b1=1.5 and b0=1/3.'},
   {level:'basic',q:'A model predicts 42 when the observed response is 47. Find the residual.',answer:'Residual = observed - predicted = 47 - 42 = 5.'},
   {level:'intermediate',q:'Why can high training R-squared coexist with poor generalisation?',answer:'The model may overfit noise, use leaked features or face distribution shift. Use validation and untouched test data and inspect residuals.'},
   {level:'intermediate',q:'Distinguish a confidence interval for a mean response from a prediction interval.',answer:'The confidence interval quantifies uncertainty in the estimated conditional mean. The prediction interval also includes individual response variation and is wider.'},
   {level:'challenge',q:'For daily energy demand from 2018 to 2025, propose a leakage-safe evaluation design.',answer:'Use a chronological split: earlier years for training, a later period for validation and the latest untouched period for testing. Fit preprocessing only within each training window. Random splitting can mix future regimes into training and overstate forecasting performance.'},
   {level:'challenge',q:'Explain why a predictive coefficient is not necessarily a causal effect.',answer:'A coefficient describes an association conditional on included predictors. Causal interpretation requires identification assumptions and a suitable design; omitted confounding, selection bias and reverse causality can invalidate it.'}
  ]},
  {t:'refs',items:[
   'James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/',
   'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed. Springer. https://hastie.su.domains/ElemStatLearn/',
   'Montgomery, D. C., Peck, E. A. and Vining, G. G. (2021). Introduction to Linear Regression Analysis, 6th ed. Wiley.',
   'NIST/SEMATECH e-Handbook: Linear Least Squares Regression. https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm',
   'scikit-learn User Guide: Linear Models. https://scikit-learn.org/stable/modules/linear_model.html',
   'scikit-learn User Guide: Cross-validation. https://scikit-learn.org/stable/modules/cross_validation.html'
  ]}
 ]}
]

const content: PlanetContent = {
 id:'linear-regression',
 language:'en',
 title:'Linear Regression',
 subtitle:'Least squares, statistical assumptions, optimisation and predictive evaluation',
 intro:'A mathematically grounded, experiment-led guide to linear regression. Derive ordinary least squares, interpret multiple predictors, examine collinearity and inference, understand gradient descent and regularisation, and evaluate models without leakage. Worked calculations distinguish mathematical results, modelling assumptions and predictive evidence.',
 chapters
}
export default content
,interpretation:'The fitted response increases by 0.8 units per one-unit increase in x in this sample. This is descriptive, not causal evidence.'},
  {t:'eq',label:'Normal equations',tex:'X transpose (y - X beta_hat) = 0'},
  {t:'p',text:'Geometrically, OLS projects the response vector onto the column space of X. The residual vector is orthogonal to every column of X. With an intercept, residuals sum to zero up to numerical precision.'},
  {t:'note',kind:'info',title:'Numerical stability',text:'Use a stable least-squares solver such as QR or SVD. Explicitly computing the inverse of X transpose X can worsen numerical error when predictors are ill-conditioned.'}
 ]},
 {id:'multiple-regression',title:'Multiple Predictors and Collinearity',kind:'concepts',blocks:[
  {t:'eq',label:'Multiple linear regression',tex:'E(Y | x) = beta_0 + beta_1 x_1 + ... + beta_p x_p'},
  {t:'p',text:'A slope beta_j describes the expected response difference for a one-unit increase in predictor j while the other included predictors are held fixed. This conditional interpretation can differ from a simple-regression slope when predictors are associated.'},
  {t:'example',title:'Interpret coefficients with units',problem:'A fitted model predicts monthly energy use in kWh: y_hat = 120 - 3.2 temperature + 0.45 floor_area.',given:['Temperature is measured in degrees Celsius.','Floor area is measured in square metres.'],formula:'Change in fitted response = coefficient times predictor change',steps:['Holding floor area fixed, a one-degree temperature increase is associated with 3.2 fewer predicted kWh per month.','Holding temperature fixed, one additional square metre is associated with 0.45 more predicted kWh per month.','The intercept describes zero temperature and zero floor area, which is not practically meaningful here.'],answer:'Interpret slopes conditionally and with their units.',interpretation:'Coefficient meanings depend on units, coding, included variables and the observed data range.'},
  {t:'eq',label:'Variance inflation factor',tex:'VIF_j = 1 / (1 - R_j^2)'},
  {t:'p',text:'R-squared j is obtained by regressing predictor j on the other predictors. Strong collinearity can make coefficients unstable and standard errors large even when predictions inside the observed region remain useful. No single VIF threshold diagnoses every model.'},
  {t:'table',caption:'Possible responses to collinearity',head:['Approach','Benefit','Caution'],rows:[['Collect informative data','May separate predictor effects','May not be feasible.'],['Remove redundant predictors','Simplifies interpretation','Can discard information.'],['Ridge regression','Stabilises coefficients by shrinkage','Introduces bias.'],['Principal components','Uses orthogonal directions','Reduces direct interpretability.']]}
 ]},
 {id:'assumptions-inference',title:'Assumptions and Statistical Inference',kind:'advanced',blocks:[
  {t:'p',text:'OLS can be computed without normally distributed errors. Classical standard errors, confidence intervals and tests require additional assumptions. State which assumptions support the specific inferential claim.'},
  {t:'table',caption:'Classical conditions',head:['Condition','Meaning','Potential consequence if violated'],rows:[['Zero conditional mean','E(epsilon | X)=0','Coefficient estimates may be biased.'],['Independent or correctly modelled dependence','Errors follow the assumed dependence structure','Conventional standard errors may be invalid.'],['Constant conditional variance','Var(epsilon | X)=sigma squared','Classical standard errors may be unreliable.'],['Full column rank','No exact linear dependence among columns of X','Coefficients are not uniquely identified.'],['Normal errors','Conditional errors are normally distributed','Exact small-sample classical t and F inference may not apply.']]},
  {t:'p',text:'The Gauss-Markov theorem states that under the linear model, zero conditional mean, uncorrelated homoscedastic errors and full column rank, OLS is the best linear unbiased estimator. Best is restricted to the class of linear unbiased estimators; it is not a universal claim about every estimator.'},
  {t:'eq',label:'Classical coefficient covariance',tex:'Var(beta_hat | X) = sigma^2 (X transpose X)^(-1)'},
  {t:'eq',label:'Residual variance estimate',tex:'s^2 = RSS / (n - p - 1)'},
  {t:'p',text:'A confidence interval for the conditional mean concerns uncertainty in the estimated mean response. A prediction interval for a new individual response is wider because it also includes individual residual variation.'},
  {t:'note',kind:'warn',title:'Diagnostics are evidence, not proof',text:'Residual plots can reveal curvature, changing spread, outliers and dependence. A plot without obvious patterns does not prove every assumption or guarantee future performance.'}
 ]},
 {id:'gradient-descent',title:'Gradient Descent and Optimisation',kind:'math',blocks:[
  {t:'p',text:'Iterative optimisation is useful for large datasets and regularised extensions. Gradient descent updates coefficients in a direction that locally decreases the objective.'},
  {t:'eq',label:'Mean squared error objective',tex:'J(beta) = (1/n) ||X beta - y||_2^2'},
  {t:'eq',label:'Gradient',tex:'grad J(beta) = (2/n) X transpose (X beta - y)'},
  {t:'eq',label:'Gradient update',tex:'beta_(t+1) = beta_t - eta grad J(beta_t)'},
  {t:'p',text:'The learning rate eta controls step size. A value that is too small can make convergence slow; one that is too large can cause oscillation or divergence. Feature scaling often improves conditioning. Least-squares objectives are convex, so every stationary point is a global minimiser, although rank deficiency can yield multiple coefficient vectors with identical fitted values.'},
  {t:'example',title:'One gradient step',problem:'For observations (1,2) and (2,3), use an intercept, initialise both coefficients at zero and take eta=0.1 for J=(1/n) sum (prediction-target)^2.',given:['Initial predictions: 0 and 0.','Errors prediction minus target: -2 and -3.','Design rows: (1,1) and (1,2).'],formula:'grad J = (2/n) X transpose (X beta - y)',steps:['Intercept gradient = -5.','Slope gradient = -8.','Updated intercept = 0 - 0.1(-5) = 0.5.','Updated slope = 0 - 0.1(-8) = 0.8.'],answer:'After one step, intercept=0.5 and slope=0.8.',interpretation:'This is one update, not the converged OLS solution. Monitor the objective and gradient norm over subsequent iterations.'},
  {t:'note',kind:'info',title:'Keep loss conventions consistent',text:'If the objective is RSS divided by 2n instead of n, its gradient is half as large. Both conventions are valid, but the learning rate must match the definition.'}
 ]},
 {id:'regularisation',title:'Regularisation and Model Extensions',kind:'advanced',blocks:[
  {t:'p',text:'Regularisation adds a penalty to the data-fit objective. It discourages large coefficients and can improve prediction stability. Predictors should generally be scaled before penalising coefficients; the intercept is usually left unpenalised.'},
  {t:'eq',label:'Ridge objective',tex:'RSS + lambda sum_j beta_j^2'},
  {t:'eq',label:'Lasso objective',tex:'RSS + lambda sum_j |beta_j|'},
  {t:'table',caption:'Regularised regression',head:['Method','Penalty','Typical effect'],rows:[['Ridge (L2)','Sum of squared coefficients','Shrinks coefficients, usually not exactly to zero.'],['Lasso (L1)','Sum of absolute coefficients','Can set some coefficients exactly to zero.'],['Elastic Net','Combination of L1 and L2','Combines shrinkage and sparse selection behaviour.']]},
  {t:'p',text:'Lambda controls penalty strength. At zero, the objective reduces to unpenalised least squares; larger values increase shrinkage. Select lambda using validation or cross-validation within training data, never by repeatedly optimising the final test score.'},
  {t:'eq',label:'Polynomial feature model',tex:'E(Y | x) = beta_0 + beta_1 x + beta_2 x^2'},
  {t:'p',text:'A quadratic curve is nonlinear in x but linear in its coefficients. Higher-order polynomials can oscillate and extrapolate poorly. An interaction term lets the association of one predictor depend on another: for beta_0 + beta_1 x_1 + beta_2 x_2 + beta_3 x_1 x_2, the conditional slope in x_1 is beta_1 + beta_3 x_2.'}
 ]},
 {id:'evaluation',title:'Evaluation, Residuals and Responsible Use',kind:'applications',blocks:[
  {t:'p',text:'Evaluate regression on observations not used to fit coefficients. Random splitting is not always suitable: chronological data need time-aware evaluation, and repeated measurements need group-aware splitting to prevent leakage.'},
  {t:'table',caption:'Regression metrics',head:['Metric','Definition','Interpretation'],rows:[['MAE','mean absolute(y - prediction)','Average absolute error in target units.'],['MSE','mean squared(y - prediction)','Penalises large errors; squared target units.'],['RMSE','square root of MSE','Error in target units, sensitive to large errors.'],['R-squared','1 - RSS/TSS','Relative to predicting the evaluation mean; can be negative out of sample.']]},
  {t:'note',kind:'warn',title:'R-squared is not a universal quality score',text:'R-squared depends on target variation and evaluation sample. It does not establish causality, correct assumptions, acceptable error or robustness to distribution shift.'},
  {t:'list',ordered:true,items:['Define the target, prediction time and unit of analysis.','Split data respecting time, groups and repeated observations.','Fit imputation, scaling, encoding and feature selection on training data only.','Tune model form and regularisation using cross-validation inside training data.','Refit the selected pipeline on all training data.','Evaluate once on the untouched test set and report limitations.','Monitor performance and drift after deployment.']},
  {t:'lab'},
  {t:'quiz',items:[
   {q:'What does OLS minimise?',options:['Sum of absolute residuals','Sum of squared residuals','Number of predictors','Variance of x'],correct:1,why:'OLS minimises RSS, the sum of squared residuals.'},
   {q:'The simple-regression slope equals:',options:['y-bar divided by x-bar','Sxy divided by Sxx','Sxx divided by Sxy','RSS divided by n'],correct:1,why:'The slope is the corrected cross-product sum divided by the corrected predictor sum of squares.'},
   {q:'A multiple-regression coefficient is interpreted:',options:['Without regard to other predictors','Holding other included predictors fixed','As a guaranteed causal effect','Only when R-squared is one'],correct:1,why:'It is a conditional association given the other included predictors.'},
   {q:'Normal errors are:',options:['Required to compute OLS','Used for exact classical small-sample inference','Proof of no omitted variables','A requirement for R-squared'],correct:1,why:'OLS can be computed without normality; normality supports exact finite-sample classical inference.'},
   {q:'Why scale predictors before ridge or lasso?',options:['To make target categorical','To make penalty strength comparable across feature scales','To force R-squared to increase','To remove all outliers'],correct:1,why:'Coefficient magnitudes depend on feature units, so scaling makes penalties more comparable.'}
  ]},
  {t:'exercises',items:[
   {level:'basic',q:'For x=(1,2,3), y=(2,3,5), calculate the OLS slope and intercept.',hint:'Calculate x-bar, y-bar, Sxx and Sxy.',answer:'x-bar=2, y-bar=10/3, Sxx=2 and Sxy=3. Thus b1=1.5 and b0=1/3.'},
   {level:'basic',q:'A model predicts 42 when the observed response is 47. Find the residual.',answer:'Residual = observed - predicted = 47 - 42 = 5.'},
   {level:'intermediate',q:'Why can high training R-squared coexist with poor generalisation?',answer:'The model may overfit noise, use leaked features or face distribution shift. Use validation and untouched test data and inspect residuals.'},
   {level:'intermediate',q:'Distinguish a confidence interval for a mean response from a prediction interval.',answer:'The confidence interval quantifies uncertainty in the estimated conditional mean. The prediction interval also includes individual response variation and is wider.'},
   {level:'challenge',q:'For daily energy demand from 2018 to 2025, propose a leakage-safe evaluation design.',answer:'Use a chronological split: earlier years for training, a later period for validation and the latest untouched period for testing. Fit preprocessing only within each training window. Random splitting can mix future regimes into training and overstate forecasting performance.'},
   {level:'challenge',q:'Explain why a predictive coefficient is not necessarily a causal effect.',answer:'A coefficient describes an association conditional on included predictors. Causal interpretation requires identification assumptions and a suitable design; omitted confounding, selection bias and reverse causality can invalidate it.'}
  ]},
  {t:'refs',items:[
   'James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/',
   'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed. Springer. https://hastie.su.domains/ElemStatLearn/',
   'Montgomery, D. C., Peck, E. A. and Vining, G. G. (2021). Introduction to Linear Regression Analysis, 6th ed. Wiley.',
   'NIST/SEMATECH e-Handbook: Linear Least Squares Regression. https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm',
   'scikit-learn User Guide: Linear Models. https://scikit-learn.org/stable/modules/linear_model.html',
   'scikit-learn User Guide: Cross-validation. https://scikit-learn.org/stable/modules/cross_validation.html'
  ]}
 ]}
]

const content: PlanetContent = {
 id:'linear-regression',
 language:'en',
 title:'Linear Regression',
 subtitle:'Least squares, statistical assumptions, optimisation and predictive evaluation',
 intro:'A mathematically grounded, experiment-led guide to linear regression. Derive ordinary least squares, interpret multiple predictors, examine collinearity and inference, understand gradient descent and regularisation, and evaluate models without leakage. Worked calculations distinguish mathematical results, modelling assumptions and predictive evidence.',
 chapters
}
export default content
,interpretation:'The fitted response increases by 0.8 units per one-unit increase in x in this sample. This is descriptive, not causal evidence.'},
  {t:'eq',label:'Normal equations',tex:T`X^{\mathsf T}(\mathbf y-X\hat{\boldsymbol{\beta}})=\mathbf 0`},
  {t:'p',text:'Geometrically, OLS projects the response vector onto the column space of X. The residual vector is orthogonal to every column of X. With an intercept, residuals sum to zero up to numerical precision.'},
  {t:'note',kind:'info',title:'Numerical stability',text:'Use a stable least-squares solver such as QR or SVD. Explicitly computing the inverse of X transpose X can worsen numerical error when predictors are ill-conditioned.'}
 ]},
 {id:'multiple-regression',title:'Multiple Predictors and Collinearity',kind:'concepts',blocks:[
  {t:'eq',label:'Multiple linear regression',tex:T`E(Y\mid\mathbf x)=\beta_0+\beta_1x_1+\cdots+\beta_px_p`},
  {t:'p',text:'A slope beta_j describes the expected response difference for a one-unit increase in predictor j while the other included predictors are held fixed. This conditional interpretation can differ from a simple-regression slope when predictors are associated.'},
  {t:'example',title:'Interpret coefficients with units',problem:'A fitted model predicts monthly energy use in kWh: y_hat = 120 - 3.2 temperature + 0.45 floor_area.',given:['Temperature is measured in degrees Celsius.','Floor area is measured in square metres.'],formula:'Change in fitted response = coefficient times predictor change',steps:['Holding floor area fixed, a one-degree temperature increase is associated with 3.2 fewer predicted kWh per month.','Holding temperature fixed, one additional square metre is associated with 0.45 more predicted kWh per month.','The intercept describes zero temperature and zero floor area, which is not practically meaningful here.'],answer:'Interpret slopes conditionally and with their units.',interpretation:'Coefficient meanings depend on units, coding, included variables and the observed data range.'},
  {t:'eq',label:'Variance inflation factor',tex:T`\operatorname{VIF}_j=\frac{1}{1-R_j^2}`},
  {t:'p',text:'R-squared j is obtained by regressing predictor j on the other predictors. Strong collinearity can make coefficients unstable and standard errors large even when predictions inside the observed region remain useful. No single VIF threshold diagnoses every model.'},
  {t:'table',caption:'Possible responses to collinearity',head:['Approach','Benefit','Caution'],rows:[['Collect informative data','May separate predictor effects','May not be feasible.'],['Remove redundant predictors','Simplifies interpretation','Can discard information.'],['Ridge regression','Stabilises coefficients by shrinkage','Introduces bias.'],['Principal components','Uses orthogonal directions','Reduces direct interpretability.']]}
 ]},
 {id:'assumptions-inference',title:'Assumptions and Statistical Inference',kind:'advanced',blocks:[
  {t:'p',text:'OLS can be computed without normally distributed errors. Classical standard errors, confidence intervals and tests require additional assumptions. State which assumptions support the specific inferential claim.'},
  {t:'table',caption:'Classical conditions',head:['Condition','Meaning','Potential consequence if violated'],rows:[['Zero conditional mean','E(epsilon | X)=0','Coefficient estimates may be biased.'],['Independent or correctly modelled dependence','Errors follow the assumed dependence structure','Conventional standard errors may be invalid.'],['Constant conditional variance','Var(epsilon | X)=sigma squared','Classical standard errors may be unreliable.'],['Full column rank','No exact linear dependence among columns of X','Coefficients are not uniquely identified.'],['Normal errors','Conditional errors are normally distributed','Exact small-sample classical t and F inference may not apply.']]},
  {t:'p',text:'The Gauss-Markov theorem states that under the linear model, zero conditional mean, uncorrelated homoscedastic errors and full column rank, OLS is the best linear unbiased estimator. Best is restricted to the class of linear unbiased estimators; it is not a universal claim about every estimator.'},
  {t:'eq',label:'Classical coefficient covariance',tex:T`\operatorname{Var}(\hat{\boldsymbol{\beta}}\mid X)=\sigma^2(X^{\mathsf T}X)^{-1}`},
  {t:'eq',label:'Residual variance estimate',tex:T`s^2=\frac{\operatorname{RSS}}{n-p-1}`},
  {t:'p',text:'A confidence interval for the conditional mean concerns uncertainty in the estimated mean response. A prediction interval for a new individual response is wider because it also includes individual residual variation.'},
  {t:'note',kind:'warn',title:'Diagnostics are evidence, not proof',text:'Residual plots can reveal curvature, changing spread, outliers and dependence. A plot without obvious patterns does not prove every assumption or guarantee future performance.'}
 ]},
 {id:'gradient-descent',title:'Gradient Descent and Optimisation',kind:'math',blocks:[
  {t:'p',text:'Iterative optimisation is useful for large datasets and regularised extensions. Gradient descent updates coefficients in a direction that locally decreases the objective.'},
  {t:'eq',label:'Mean squared error objective',tex:T`J(\boldsymbol{\beta})=\frac{1}{n}\lVert X\boldsymbol{\beta}-\mathbf y\rVert_2^2`},
  {t:'eq',label:'Gradient',tex:T`\nabla J(\boldsymbol{\beta})=\frac{2}{n}X^{\mathsf T}(X\boldsymbol{\beta}-\mathbf y)`},
  {t:'eq',label:'Gradient update',tex:T`\boldsymbol{\beta}_{t+1}=\boldsymbol{\beta}_t-\eta\nabla J(\boldsymbol{\beta}_t)`},
  {t:'p',text:'The learning rate eta controls step size. A value that is too small can make convergence slow; one that is too large can cause oscillation or divergence. Feature scaling often improves conditioning. Least-squares objectives are convex, so every stationary point is a global minimiser, although rank deficiency can yield multiple coefficient vectors with identical fitted values.'},
  {t:'example',title:'One gradient step',problem:'For observations (1,2) and (2,3), use an intercept, initialise both coefficients at zero and take eta=0.1 for J=(1/n) sum (prediction-target)^2.',given:['Initial predictions: 0 and 0.','Errors prediction minus target: -2 and -3.','Design rows: (1,1) and (1,2).'],formula:T`\nabla J=\frac{2}{n}X^{\mathsf T}(X\boldsymbol{\beta}-\mathbf y)`,steps:['Intercept gradient = -5.','Slope gradient = -8.','Updated intercept = 0 - 0.1(-5) = 0.5.','Updated slope = 0 - 0.1(-8) = 0.8.'],answer:'After one step, intercept=0.5 and slope=0.8.',interpretation:'This is one update, not the converged OLS solution. Monitor the objective and gradient norm over subsequent iterations.'},
  {t:'note',kind:'info',title:'Keep loss conventions consistent',text:'If the objective is RSS divided by 2n instead of n, its gradient is half as large. Both conventions are valid, but the learning rate must match the definition.'}
 ]},
 {id:'regularisation',title:'Regularisation and Model Extensions',kind:'advanced',blocks:[
  {t:'p',text:'Regularisation adds a penalty to the data-fit objective. It discourages large coefficients and can improve prediction stability. Predictors should generally be scaled before penalising coefficients; the intercept is usually left unpenalised.'},
  {t:'eq',label:'Ridge objective',tex:T`\operatorname{RSS}+\lambda\sum_{j=1}^{p}\beta_j^2`},
  {t:'eq',label:'Lasso objective',tex:T`\operatorname{RSS}+\lambda\sum_{j=1}^{p}|\beta_j|`},
  {t:'table',caption:'Regularised regression',head:['Method','Penalty','Typical effect'],rows:[['Ridge (L2)','Sum of squared coefficients','Shrinks coefficients, usually not exactly to zero.'],['Lasso (L1)','Sum of absolute coefficients','Can set some coefficients exactly to zero.'],['Elastic Net','Combination of L1 and L2','Combines shrinkage and sparse selection behaviour.']]},
  {t:'p',text:'Lambda controls penalty strength. At zero, the objective reduces to unpenalised least squares; larger values increase shrinkage. Select lambda using validation or cross-validation within training data, never by repeatedly optimising the final test score.'},
  {t:'eq',label:'Polynomial feature model',tex:T`E(Y\mid x)=\beta_0+\beta_1x+\beta_2x^2`},
  {t:'p',text:'A quadratic curve is nonlinear in x but linear in its coefficients. Higher-order polynomials can oscillate and extrapolate poorly. An interaction term lets the association of one predictor depend on another: for beta_0 + beta_1 x_1 + beta_2 x_2 + beta_3 x_1 x_2, the conditional slope in x_1 is beta_1 + beta_3 x_2.'}
 ]},
 {id:'evaluation',title:'Evaluation, Residuals and Responsible Use',kind:'applications',blocks:[
  {t:'p',text:'Evaluate regression on observations not used to fit coefficients. Random splitting is not always suitable: chronological data need time-aware evaluation, and repeated measurements need group-aware splitting to prevent leakage.'},
  {t:'table',caption:'Regression metrics',head:['Metric','Definition','Interpretation'],rows:[['MAE','mean absolute(y - prediction)','Average absolute error in target units.'],['MSE','mean squared(y - prediction)','Penalises large errors; squared target units.'],['RMSE','square root of MSE','Error in target units, sensitive to large errors.'],['R-squared','1 - RSS/TSS','Relative to predicting the evaluation mean; can be negative out of sample.']]},
  {t:'note',kind:'warn',title:'R-squared is not a universal quality score',text:'R-squared depends on target variation and evaluation sample. It does not establish causality, correct assumptions, acceptable error or robustness to distribution shift.'},
  {t:'list',ordered:true,items:['Define the target, prediction time and unit of analysis.','Split data respecting time, groups and repeated observations.','Fit imputation, scaling, encoding and feature selection on training data only.','Tune model form and regularisation using cross-validation inside training data.','Refit the selected pipeline on all training data.','Evaluate once on the untouched test set and report limitations.','Monitor performance and drift after deployment.']},
  {t:'lab'},
  {t:'quiz',items:[
   {q:'What does OLS minimise?',options:['Sum of absolute residuals','Sum of squared residuals','Number of predictors','Variance of x'],correct:1,why:'OLS minimises RSS, the sum of squared residuals.'},
   {q:'The simple-regression slope equals:',options:['y-bar divided by x-bar','Sxy divided by Sxx','Sxx divided by Sxy','RSS divided by n'],correct:1,why:'The slope is the corrected cross-product sum divided by the corrected predictor sum of squares.'},
   {q:'A multiple-regression coefficient is interpreted:',options:['Without regard to other predictors','Holding other included predictors fixed','As a guaranteed causal effect','Only when R-squared is one'],correct:1,why:'It is a conditional association given the other included predictors.'},
   {q:'Normal errors are:',options:['Required to compute OLS','Used for exact classical small-sample inference','Proof of no omitted variables','A requirement for R-squared'],correct:1,why:'OLS can be computed without normality; normality supports exact finite-sample classical inference.'},
   {q:'Why scale predictors before ridge or lasso?',options:['To make target categorical','To make penalty strength comparable across feature scales','To force R-squared to increase','To remove all outliers'],correct:1,why:'Coefficient magnitudes depend on feature units, so scaling makes penalties more comparable.'}
  ]},
  {t:'exercises',items:[
   {level:'basic',q:'For x=(1,2,3), y=(2,3,5), calculate the OLS slope and intercept.',hint:'Calculate x-bar, y-bar, Sxx and Sxy.',answer:'x-bar=2, y-bar=10/3, Sxx=2 and Sxy=3. Thus b1=1.5 and b0=1/3.'},
   {level:'basic',q:'A model predicts 42 when the observed response is 47. Find the residual.',answer:'Residual = observed - predicted = 47 - 42 = 5.'},
   {level:'intermediate',q:'Why can high training R-squared coexist with poor generalisation?',answer:'The model may overfit noise, use leaked features or face distribution shift. Use validation and untouched test data and inspect residuals.'},
   {level:'intermediate',q:'Distinguish a confidence interval for a mean response from a prediction interval.',answer:'The confidence interval quantifies uncertainty in the estimated conditional mean. The prediction interval also includes individual response variation and is wider.'},
   {level:'challenge',q:'For daily energy demand from 2018 to 2025, propose a leakage-safe evaluation design.',answer:'Use a chronological split: earlier years for training, a later period for validation and the latest untouched period for testing. Fit preprocessing only within each training window. Random splitting can mix future regimes into training and overstate forecasting performance.'},
   {level:'challenge',q:'Explain why a predictive coefficient is not necessarily a causal effect.',answer:'A coefficient describes an association conditional on included predictors. Causal interpretation requires identification assumptions and a suitable design; omitted confounding, selection bias and reverse causality can invalidate it.'}
  ]},
  {t:'refs',items:[
   'James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/',
   'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed. Springer. https://hastie.su.domains/ElemStatLearn/',
   'Montgomery, D. C., Peck, E. A. and Vining, G. G. (2021). Introduction to Linear Regression Analysis, 6th ed. Wiley.',
   'NIST/SEMATECH e-Handbook: Linear Least Squares Regression. https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm',
   'scikit-learn User Guide: Linear Models. https://scikit-learn.org/stable/modules/linear_model.html',
   'scikit-learn User Guide: Cross-validation. https://scikit-learn.org/stable/modules/cross_validation.html'
  ]}
 ]}
]

const content: PlanetContent = {
 id:'linear-regression',
 language:'en',
 title:'Linear Regression',
 subtitle:'Least squares, statistical assumptions, optimisation and predictive evaluation',
 intro:'A mathematically grounded, experiment-led guide to linear regression. Derive ordinary least squares, interpret multiple predictors, examine collinearity and inference, understand gradient descent and regularisation, and evaluate models without leakage. Worked calculations distinguish mathematical results, modelling assumptions and predictive evidence.',
 chapters
}
export default content
,interpretation:'The fitted response increases by 0.8 units per one-unit increase in x in this sample. This is descriptive, not causal evidence.'},
  {t:'eq',label:'Normal equations',tex:'X transpose (y - X beta_hat) = 0'},
  {t:'p',text:'Geometrically, OLS projects the response vector onto the column space of X. The residual vector is orthogonal to every column of X. With an intercept, residuals sum to zero up to numerical precision.'},
  {t:'note',kind:'info',title:'Numerical stability',text:'Use a stable least-squares solver such as QR or SVD. Explicitly computing the inverse of X transpose X can worsen numerical error when predictors are ill-conditioned.'}
 ]},
 {id:'multiple-regression',title:'Multiple Predictors and Collinearity',kind:'concepts',blocks:[
  {t:'eq',label:'Multiple linear regression',tex:'E(Y | x) = beta_0 + beta_1 x_1 + ... + beta_p x_p'},
  {t:'p',text:'A slope beta_j describes the expected response difference for a one-unit increase in predictor j while the other included predictors are held fixed. This conditional interpretation can differ from a simple-regression slope when predictors are associated.'},
  {t:'example',title:'Interpret coefficients with units',problem:'A fitted model predicts monthly energy use in kWh: y_hat = 120 - 3.2 temperature + 0.45 floor_area.',given:['Temperature is measured in degrees Celsius.','Floor area is measured in square metres.'],formula:'Change in fitted response = coefficient times predictor change',steps:['Holding floor area fixed, a one-degree temperature increase is associated with 3.2 fewer predicted kWh per month.','Holding temperature fixed, one additional square metre is associated with 0.45 more predicted kWh per month.','The intercept describes zero temperature and zero floor area, which is not practically meaningful here.'],answer:'Interpret slopes conditionally and with their units.',interpretation:'Coefficient meanings depend on units, coding, included variables and the observed data range.'},
  {t:'eq',label:'Variance inflation factor',tex:'VIF_j = 1 / (1 - R_j^2)'},
  {t:'p',text:'R-squared j is obtained by regressing predictor j on the other predictors. Strong collinearity can make coefficients unstable and standard errors large even when predictions inside the observed region remain useful. No single VIF threshold diagnoses every model.'},
  {t:'table',caption:'Possible responses to collinearity',head:['Approach','Benefit','Caution'],rows:[['Collect informative data','May separate predictor effects','May not be feasible.'],['Remove redundant predictors','Simplifies interpretation','Can discard information.'],['Ridge regression','Stabilises coefficients by shrinkage','Introduces bias.'],['Principal components','Uses orthogonal directions','Reduces direct interpretability.']]}
 ]},
 {id:'assumptions-inference',title:'Assumptions and Statistical Inference',kind:'advanced',blocks:[
  {t:'p',text:'OLS can be computed without normally distributed errors. Classical standard errors, confidence intervals and tests require additional assumptions. State which assumptions support the specific inferential claim.'},
  {t:'table',caption:'Classical conditions',head:['Condition','Meaning','Potential consequence if violated'],rows:[['Zero conditional mean','E(epsilon | X)=0','Coefficient estimates may be biased.'],['Independent or correctly modelled dependence','Errors follow the assumed dependence structure','Conventional standard errors may be invalid.'],['Constant conditional variance','Var(epsilon | X)=sigma squared','Classical standard errors may be unreliable.'],['Full column rank','No exact linear dependence among columns of X','Coefficients are not uniquely identified.'],['Normal errors','Conditional errors are normally distributed','Exact small-sample classical t and F inference may not apply.']]},
  {t:'p',text:'The Gauss-Markov theorem states that under the linear model, zero conditional mean, uncorrelated homoscedastic errors and full column rank, OLS is the best linear unbiased estimator. Best is restricted to the class of linear unbiased estimators; it is not a universal claim about every estimator.'},
  {t:'eq',label:'Classical coefficient covariance',tex:'Var(beta_hat | X) = sigma^2 (X transpose X)^(-1)'},
  {t:'eq',label:'Residual variance estimate',tex:'s^2 = RSS / (n - p - 1)'},
  {t:'p',text:'A confidence interval for the conditional mean concerns uncertainty in the estimated mean response. A prediction interval for a new individual response is wider because it also includes individual residual variation.'},
  {t:'note',kind:'warn',title:'Diagnostics are evidence, not proof',text:'Residual plots can reveal curvature, changing spread, outliers and dependence. A plot without obvious patterns does not prove every assumption or guarantee future performance.'}
 ]},
 {id:'gradient-descent',title:'Gradient Descent and Optimisation',kind:'math',blocks:[
  {t:'p',text:'Iterative optimisation is useful for large datasets and regularised extensions. Gradient descent updates coefficients in a direction that locally decreases the objective.'},
  {t:'eq',label:'Mean squared error objective',tex:'J(beta) = (1/n) ||X beta - y||_2^2'},
  {t:'eq',label:'Gradient',tex:'grad J(beta) = (2/n) X transpose (X beta - y)'},
  {t:'eq',label:'Gradient update',tex:'beta_(t+1) = beta_t - eta grad J(beta_t)'},
  {t:'p',text:'The learning rate eta controls step size. A value that is too small can make convergence slow; one that is too large can cause oscillation or divergence. Feature scaling often improves conditioning. Least-squares objectives are convex, so every stationary point is a global minimiser, although rank deficiency can yield multiple coefficient vectors with identical fitted values.'},
  {t:'example',title:'One gradient step',problem:'For observations (1,2) and (2,3), use an intercept, initialise both coefficients at zero and take eta=0.1 for J=(1/n) sum (prediction-target)^2.',given:['Initial predictions: 0 and 0.','Errors prediction minus target: -2 and -3.','Design rows: (1,1) and (1,2).'],formula:'grad J = (2/n) X transpose (X beta - y)',steps:['Intercept gradient = -5.','Slope gradient = -8.','Updated intercept = 0 - 0.1(-5) = 0.5.','Updated slope = 0 - 0.1(-8) = 0.8.'],answer:'After one step, intercept=0.5 and slope=0.8.',interpretation:'This is one update, not the converged OLS solution. Monitor the objective and gradient norm over subsequent iterations.'},
  {t:'note',kind:'info',title:'Keep loss conventions consistent',text:'If the objective is RSS divided by 2n instead of n, its gradient is half as large. Both conventions are valid, but the learning rate must match the definition.'}
 ]},
 {id:'regularisation',title:'Regularisation and Model Extensions',kind:'advanced',blocks:[
  {t:'p',text:'Regularisation adds a penalty to the data-fit objective. It discourages large coefficients and can improve prediction stability. Predictors should generally be scaled before penalising coefficients; the intercept is usually left unpenalised.'},
  {t:'eq',label:'Ridge objective',tex:'RSS + lambda sum_j beta_j^2'},
  {t:'eq',label:'Lasso objective',tex:'RSS + lambda sum_j |beta_j|'},
  {t:'table',caption:'Regularised regression',head:['Method','Penalty','Typical effect'],rows:[['Ridge (L2)','Sum of squared coefficients','Shrinks coefficients, usually not exactly to zero.'],['Lasso (L1)','Sum of absolute coefficients','Can set some coefficients exactly to zero.'],['Elastic Net','Combination of L1 and L2','Combines shrinkage and sparse selection behaviour.']]},
  {t:'p',text:'Lambda controls penalty strength. At zero, the objective reduces to unpenalised least squares; larger values increase shrinkage. Select lambda using validation or cross-validation within training data, never by repeatedly optimising the final test score.'},
  {t:'eq',label:'Polynomial feature model',tex:'E(Y | x) = beta_0 + beta_1 x + beta_2 x^2'},
  {t:'p',text:'A quadratic curve is nonlinear in x but linear in its coefficients. Higher-order polynomials can oscillate and extrapolate poorly. An interaction term lets the association of one predictor depend on another: for beta_0 + beta_1 x_1 + beta_2 x_2 + beta_3 x_1 x_2, the conditional slope in x_1 is beta_1 + beta_3 x_2.'}
 ]},
 {id:'evaluation',title:'Evaluation, Residuals and Responsible Use',kind:'applications',blocks:[
  {t:'p',text:'Evaluate regression on observations not used to fit coefficients. Random splitting is not always suitable: chronological data need time-aware evaluation, and repeated measurements need group-aware splitting to prevent leakage.'},
  {t:'table',caption:'Regression metrics',head:['Metric','Definition','Interpretation'],rows:[['MAE','mean absolute(y - prediction)','Average absolute error in target units.'],['MSE','mean squared(y - prediction)','Penalises large errors; squared target units.'],['RMSE','square root of MSE','Error in target units, sensitive to large errors.'],['R-squared','1 - RSS/TSS','Relative to predicting the evaluation mean; can be negative out of sample.']]},
  {t:'note',kind:'warn',title:'R-squared is not a universal quality score',text:'R-squared depends on target variation and evaluation sample. It does not establish causality, correct assumptions, acceptable error or robustness to distribution shift.'},
  {t:'list',ordered:true,items:['Define the target, prediction time and unit of analysis.','Split data respecting time, groups and repeated observations.','Fit imputation, scaling, encoding and feature selection on training data only.','Tune model form and regularisation using cross-validation inside training data.','Refit the selected pipeline on all training data.','Evaluate once on the untouched test set and report limitations.','Monitor performance and drift after deployment.']},
  {t:'lab'},
  {t:'quiz',items:[
   {q:'What does OLS minimise?',options:['Sum of absolute residuals','Sum of squared residuals','Number of predictors','Variance of x'],correct:1,why:'OLS minimises RSS, the sum of squared residuals.'},
   {q:'The simple-regression slope equals:',options:['y-bar divided by x-bar','Sxy divided by Sxx','Sxx divided by Sxy','RSS divided by n'],correct:1,why:'The slope is the corrected cross-product sum divided by the corrected predictor sum of squares.'},
   {q:'A multiple-regression coefficient is interpreted:',options:['Without regard to other predictors','Holding other included predictors fixed','As a guaranteed causal effect','Only when R-squared is one'],correct:1,why:'It is a conditional association given the other included predictors.'},
   {q:'Normal errors are:',options:['Required to compute OLS','Used for exact classical small-sample inference','Proof of no omitted variables','A requirement for R-squared'],correct:1,why:'OLS can be computed without normality; normality supports exact finite-sample classical inference.'},
   {q:'Why scale predictors before ridge or lasso?',options:['To make target categorical','To make penalty strength comparable across feature scales','To force R-squared to increase','To remove all outliers'],correct:1,why:'Coefficient magnitudes depend on feature units, so scaling makes penalties more comparable.'}
  ]},
  {t:'exercises',items:[
   {level:'basic',q:'For x=(1,2,3), y=(2,3,5), calculate the OLS slope and intercept.',hint:'Calculate x-bar, y-bar, Sxx and Sxy.',answer:'x-bar=2, y-bar=10/3, Sxx=2 and Sxy=3. Thus b1=1.5 and b0=1/3.'},
   {level:'basic',q:'A model predicts 42 when the observed response is 47. Find the residual.',answer:'Residual = observed - predicted = 47 - 42 = 5.'},
   {level:'intermediate',q:'Why can high training R-squared coexist with poor generalisation?',answer:'The model may overfit noise, use leaked features or face distribution shift. Use validation and untouched test data and inspect residuals.'},
   {level:'intermediate',q:'Distinguish a confidence interval for a mean response from a prediction interval.',answer:'The confidence interval quantifies uncertainty in the estimated conditional mean. The prediction interval also includes individual response variation and is wider.'},
   {level:'challenge',q:'For daily energy demand from 2018 to 2025, propose a leakage-safe evaluation design.',answer:'Use a chronological split: earlier years for training, a later period for validation and the latest untouched period for testing. Fit preprocessing only within each training window. Random splitting can mix future regimes into training and overstate forecasting performance.'},
   {level:'challenge',q:'Explain why a predictive coefficient is not necessarily a causal effect.',answer:'A coefficient describes an association conditional on included predictors. Causal interpretation requires identification assumptions and a suitable design; omitted confounding, selection bias and reverse causality can invalidate it.'}
  ]},
  {t:'refs',items:[
   'James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/',
   'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed. Springer. https://hastie.su.domains/ElemStatLearn/',
   'Montgomery, D. C., Peck, E. A. and Vining, G. G. (2021). Introduction to Linear Regression Analysis, 6th ed. Wiley.',
   'NIST/SEMATECH e-Handbook: Linear Least Squares Regression. https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm',
   'scikit-learn User Guide: Linear Models. https://scikit-learn.org/stable/modules/linear_model.html',
   'scikit-learn User Guide: Cross-validation. https://scikit-learn.org/stable/modules/cross_validation.html'
  ]}
 ]}
]

const content: PlanetContent = {
 id:'linear-regression',
 language:'en',
 title:'Linear Regression',
 subtitle:'Least squares, statistical assumptions, optimisation and predictive evaluation',
 intro:'A mathematically grounded, experiment-led guide to linear regression. Derive ordinary least squares, interpret multiple predictors, examine collinearity and inference, understand gradient descent and regularisation, and evaluate models without leakage. Worked calculations distinguish mathematical results, modelling assumptions and predictive evidence.',
 chapters
}
export default content
