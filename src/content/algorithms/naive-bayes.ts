import type { PlanetContent } from '../types'
import c1 from './naive-bayes/ch1'
import c2 from './naive-bayes/ch2'
import c3 from './naive-bayes/ch3'
import c4 from './naive-bayes/ch4'
import c5 from './naive-bayes/ch5'
import c6 from './naive-bayes/ch6'
import c7 from './naive-bayes/ch7'
import c8 from './naive-bayes/ch8'
import c9 from './naive-bayes/ch9'
const content: PlanetContent = {
  id: 'naive-bayes', titleUr: 'Naive Bayes', subtitleUr: 'Bayes\' theorem سے درجہ بندی: priors، likelihoods اور posterior',
  intro: 'اس سفر میں آپ سمجھیں گے کہ Naive Bayes کیسے prior اور likelihood کو ملا کر posterior بناتا ہے: Bayes\' theorem کی اخذ کاری، مشروط آزادی کا مفروضہ اور اس کی قیمت، Gaussian اور Multinomial اقسام، Laplace smoothing، logistic regression سے تعلق، calibration کے مسائل، Python نفاذ، انٹرایکٹو لیبارٹری اور مشق۔',
  chapters: [c1, c2, c3, c4, c5, c6, c7, c8, c9],
}
export default content
