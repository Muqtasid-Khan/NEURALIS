export interface Section { path:string; title:string; phase:number; summary:string }
export const SECTIONS: Section[] = [
  {path:'foundations',title:'Mathematical Foundations',phase:2,summary:'Linear algebra, probability, calculus and optimization with worked examples.'},
  {path:'data-lab',title:'Data Laboratory',phase:3,summary:'CSV upload, cleaning, scaling, encoding and splitting with before/after views.'},
  {path:'knn',title:'kNN',phase:0,summary:''},{path:'naive-bayes',title:'Naive Bayes',phase:0,summary:''},{path:'linear-regression',title:'Linear Regression',phase:0,summary:''},
  {path:'logistic-regression',title:'Logistic Regression',phase:0,summary:''},{path:'decision-tree',title:'Decision Tree',phase:0,summary:''},
  {path:'kmeans',title:'k-Means',phase:0,summary:''},{path:'pca',title:'PCA',phase:0,summary:''},
  {path:'gallery',title:'Visualization Gallery',phase:4,summary:'2D and 3D interactive plots.'},
  {path:'animations',title:'Animation Lab',phase:4,summary:'Step-by-step algorithm execution.'},
  {path:'simulations',title:'Simulation Lab',phase:4,summary:'Change parameters and watch results recompute.'},
  {path:'what-if',title:'What-If Playground',phase:4,summary:'Before/after experiments with explanations.'},
  {path:'compare',title:'Comparison Workbench',phase:3,summary:'Fair model comparison under one protocol.'},
  {path:'python',title:'Python and scikit-learn',phase:3,summary:'Runnable examples and reference outputs.'},
  {path:'datasets',title:'Dataset Repository',phase:3,summary:'Documented open datasets with licenses.'},
  {path:'artifacts',title:'Digital Artifacts',phase:5,summary:'Five working ML tools.'},
  {path:'project',title:'Semester Project',phase:5,summary:'End-to-end student success analytics.'},
  {path:'face',title:'Face Detection',phase:5,summary:'Haar cascade pipeline.'},
  {path:'assessment',title:'Assessment Centre',phase:6,summary:'30+ graded questions.'},
]
