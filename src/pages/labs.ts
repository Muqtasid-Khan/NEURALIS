import type { ComponentType } from 'react'
import KnnLab from './KnnLab'
import KMeansLab from './KMeansLab'
import ForestLab from './ForestLab'
import SvmLab from './SvmLab'
import { NaiveBayesLab, LinRegLab, LogRegLab, TreeLab, PcaLab } from './Labs2'
import EigenLab from '../components/labs/EigenLab'
import DistanceLab from '../components/labs/DistanceLab'
import LossLab from '../components/labs/LossLab'
import GradientDescentLab from '../components/labs/GradientDescentLab'
import BayesLab from '../components/labs/BayesLab'
import RegularizationLab from '../components/labs/RegularizationLab'
// Existing working labs, keyed by the `lab` field of a planet in data/universe.ts
export const LABS: Record<string, ComponentType> = { 'knn': KnnLab, 'naive-bayes': NaiveBayesLab, 'linear-regression': LinRegLab, 'logistic-regression': LogRegLab, 'decision-tree': TreeLab, 'kmeans': KMeansLab, 'pca': PcaLab, 'random-forest': ForestLab, 'svm': SvmLab, 'eigen': EigenLab, 'distance': DistanceLab, 'loss-functions': LossLab, 'gradient-descent': GradientDescentLab, 'bayes': BayesLab, 'regularization': RegularizationLab }
