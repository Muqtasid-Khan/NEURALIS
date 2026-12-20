import type { PlanetContent } from '../types'
import c1 from './knn/ch1'
import c2 from './knn/ch2'
import c3 from './knn/ch3'
import c4 from './knn/ch4'
import c5 from './knn/ch5'
import c6 from './knn/ch6'
import c7 from './knn/ch7'
import c8 from './knn/ch8'
import c9 from './knn/ch9'
const content: PlanetContent = {
  id: 'knn', titleUr: 'کے-نزدیک ترین ہمسائے (kNN)', subtitleUr: 'فاصلے سے فیصلہ: نظریہ، ریاضی، تجربہ اور اطلاق',
  intro: 'یہ سیکھنے کا مکمل سفر ہے: kNN کا بنیادی خیال، فاصلے کے پیمانے، الگورتھم اور ووٹنگ، $k$ کا انتخاب، Voronoi اور Cover–Hart جیسے نظری نتائج، اونچے ابعاد کے مسائل، عملی اطلاقات، انٹرایکٹو لیبارٹری اور خود جانچ کے سوالات۔ ہر باب میں مساوات، جدول، گراف اور حل شدہ مثالیں شامل ہیں۔',
  chapters: [c1, c2, c3, c4, c5, c6, c7, c8, c9],
}
export default content
