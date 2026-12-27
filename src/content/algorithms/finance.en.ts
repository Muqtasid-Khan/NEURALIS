import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'finance', title: "Financial Applications", subtitle: "Balance two assets to reduce variance", intro: "Balance two assets to reduce variance." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Balance two assets to reduce variance. All numbers here are synthetic and illustrative.`),
  def("Portfolio variance", r`The variance of the weighted return.`),
  p(r`With weight $w$ on asset 1 and $1-w$ on asset 2, expand the variance and set its derivative in $w$ to zero.`),
  eq("Portfolio variance", r`V(w)=w^2\sigma_1^2+(1-w)^2\sigma_2^2+2w(1-w)\rho\sigma_1\sigma_2`),
  p(r`Volatility and correlation are estimates that change over time. The model ignores expected return, costs and tail risk. This is not investment advice.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("Minimum variance", "Uncorrelated assets with volatility 0.2 and 0.1.", ["rho = 0"], r`w^*=\sigma_2^2/(\sigma_1^2+\sigma_2^2)`, [r`w^*=0.01/0.05=0.2`], "Weight 0.2, volatility 0.089", "The mix is less volatile than either asset."),
  chart({ title: "Risk against weight", xLabel: "weight on asset 1", yLabel: "volatility", caption: "Balance two assets to reduce variance", params: [{ id: 'r', label: "correlation", min: -0.5, max: 1, step: 0.25, init: 0 }], build: v => [{ name: "volatility", pts: Array.from({length:11},(_,i):[number,number]=>{const w=i/10;return [w,Math.sqrt(0.04*w*w+0.01*(1-w)**2+0.04*w*(1-w)*v.r)]}) }] }),
  quiz([{ q: "When is there no diversification benefit in volatility?", options: ["Correlation is 1","Correlation is 0","Correlation is -1","Weights are equal"], correct: 0, why: "Volatility is then linear in the weight." }]),
  exercises([{ level: 'intermediate', q: "Find the volatility at w = 0.5 with rho = 0.", answer: "sqrt(0.0125) = 0.112." }]),
  refs(["Markowitz, H. (1952). Portfolio selection. The Journal of Finance, 7(1), 77–91. https://doi.org/10.1111/j.1540-6261.1952.tb01525.x"]),
 ] },
])
