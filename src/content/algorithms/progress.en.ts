import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'progress', title: "Learning Progress", subtitle: "Review your saved assessment scores", intro: "Review your saved assessment scores." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Scores from other assessments are saved in this browser only, latest attempt per planet. They are not synced and vanish if site data is cleared."), eq('Key result', "\\text{percentage}=100\\times\\frac{\\text{score}}{\\text{total}}") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "What does one high score show?", options: ["Performance on those questions", "Full mastery", "Exam success", "Nothing at all"], correct: 0, why: "A small question set is limited evidence." }]),
  exercises([{ level: 'intermediate', q: "A score is 7 out of 8. Find the percentage. (3 decimals)", answer: "87.5 percent.", value: 87.5, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])
