import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'feedback', title: "Instant Feedback", subtitle: "Find and repair misconceptions", intro: "Find and repair misconceptions." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("In practice mode feedback appears as you answer. Read why the tempting option fails, then open the named planet."), eq('Key result', "P(A\\mid B)\\ne P(B\\mid A)\\ \\text{in general}") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "A p-value of 0.03 means what?", options: ["Data this extreme has probability 0.03 under the null", "The null has probability 0.03", "The effect is large", "The result will replicate 97% of the time"], correct: 0, why: "A p-value is not the probability of a hypothesis. Revise Statistics." },{ q: "Correlation 0 guarantees what?", options: ["No linear association", "Independence", "No relationship at all", "Equal means"], correct: 0, why: "A curve can have zero correlation. Revise Data Exploration." }]),
  exercises([{ level: 'intermediate', q: "Explain in one sentence why scaling must be fitted on training data only.", answer: "Otherwise test information leaks into training and the score is optimistic." }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])
