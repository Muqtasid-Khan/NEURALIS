import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "pandas", title: "Pandas", subtitle: "Summarise labelled tables with grouped statistics", intro: "Summarise labelled tables with grouped statistics" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: build a DataFrame, fill a missing value and aggregate by group. Prerequisites: mean and Missing Values."),
  eq('Model', "\\bar x_g=\\frac1{|G_g|}\\sum_{i\\in G_g}x_i"),
  p("$G_g$ is the set of rows in group $g$; groupby forms these sets. mean() skips missing values unless you impute them first. Median imputation changes the distribution and, in modelling, must be learned from training data only."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "import pandas as pd\ndf = pd.DataFrame({'group': ['a', 'a', 'b', 'b'], 'score': [60, 80, 70, None]})\ndf['filled'] = df['score'].fillna(df['score'].median())\nprint(df.groupby('group')[['score', 'filled']].mean())"),
  code('text', "       score  filled\ngroup               \na       70.0    70.0\nb       70.0    70.0", 'Reference output'),
  list(["Common mistake: assuming the mean before and after imputation must match."]),
  chart({ title: "Group b mean after imputation", xLabel: "imputed value", yLabel: "mean", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "k", label: "observed value", min: 50, max: 90, step: 5, init: 70 }], build: v => [{ name: "mean", pts: Array.from({length:11},(_,i):[number,number]=>[50+4*i,(v.k+50+4*i)/2]) }] }),
  quiz([{ q: "What does groupby do before mean()?", options: ["Splits rows by key","Sorts columns","Deletes missing rows","Scales values"], correct: 0, why: "Statistics are then computed per group." }]),
  exercises([{ level: 'intermediate', q: "Which value fills the gap in the example?", answer: "70, the median of 60, 80, 70." }]),
  refs(["pandas developers. Group by: split-apply-combine. pandas User Guide. https://pandas.pydata.org/docs/user_guide/groupby.html"]),
 ] },
])
