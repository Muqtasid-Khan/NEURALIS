import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'image-recognition', title: "Image Recognition", subtitle: "Detect edges with a small filter", intro: "Detect edges with a small filter." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Detect edges with a small filter. All numbers here are synthetic and illustrative.`),
  def("Filter response", r`The sum of elementwise products of a kernel and an image patch.`),
  p(r`Deep-learning libraries usually compute this cross-correlation and call it convolution. With padding $p$ and stride $t$, an $n$-wide input and $k$-wide kernel give the width below.`),
  eq("Filter response", r`o=\left\lfloor\frac{n+2p-k}{t}\right\rfloor+1`),
  p(r`A fixed filter is sensitive to lighting and orientation. Trained networks need representative data, and images of people need consent.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("Vertical edge", "Apply Sobel rows (-1,0,1), (-2,0,2), (-1,0,1) to a patch whose rows are (0,0,1).", ["3 by 3"], r`\sum K_{ij}X_{ij}`, [r`1+2+1=4`], "4", "A uniform patch gives 0, so the response marks the edge."),
  chart({ title: "Output width", xLabel: "input width", yLabel: "output width", caption: "Detect edges with a small filter", params: [{ id: 'k', label: "kernel width", min: 1, max: 7, step: 2, init: 3 }], build: v => [{ name: "output width", pts: Array.from({length:10},(_,i):[number,number]=>[8+4*i,8+4*i-v.k+1]) }] }),
  quiz([{ q: "What is the Sobel response on a constant patch?", options: ["0","1","4","8"], correct: 0, why: "The weights sum to zero." }]),
  exercises([{ level: 'intermediate', q: "Find the width for n = 28, k = 3, p = 0, stride 1.", answer: "26." }]),
  refs(["Goodfellow, I., Bengio, Y. and Courville, A. (2016). Deep Learning. MIT Press. https://www.deeplearningbook.org/"]),
 ] },
])
