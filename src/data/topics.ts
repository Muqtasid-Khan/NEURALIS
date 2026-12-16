export const TOPICS = [
  ['A','Introduction to Machine Learning'],['A','Mathematical Foundations'],['A','Data Representation'],['A','Scikit-learn'],
  ['A','Data Acquisition and Web Scraping'],['A','Data Wrangling and Preprocessing'],['A','Feature Engineering'],['A','Model Training and Validation'],
  ['B','k-Nearest Neighbors'],['B','Naive Bayes'],['B','Linear Regression'],['B','Logistic Regression'],['B','Support Vector Machines'],['B','Decision Trees'],['B','Random Forests'],
  ['C','Principal Component Analysis'],['C','Manifold Learning (MDS, Isomap, LLE)'],['C','k-Means Clustering'],
  ['D','Face Detection Pipeline'],
] as const
export const GROUPS: Record<string,string> = { A:'Foundations', B:'Supervised learning', C:'Unsupervised learning', D:'Integrated application' }
