import type { ComponentType } from 'react'
import KnnLab from './KnnLab'
import KMeansLab from './KMeansLab'
import ForestLab from './ForestLab'
import SvmLab from './SvmLab'
import { NaiveBayesLab, LinRegLab, LogRegLab, TreeLab, PcaLab } from './Labs2'
// Existing working labs, keyed by the `lab` field of a planet in data/universe.ts
export const LABS: Record<string, ComponentType> = { 'knn': KnnLab, 'naive-bayes': NaiveBayesLab, 'linear-regression': LinRegLab, 'logistic-regression': LogRegLab, 'decision-tree': TreeLab, 'kmeans': KMeansLab, 'pca': PcaLab, 'random-forest': ForestLab, 'svm': SvmLab }
