export type Status = 'not-started' | 'in-progress' | 'implemented' | 'tested'
export interface Requirement { id:string; name:string; target:number; implemented:number; status:Status; phase:number; evidence:string }
const r = (id:string,name:string,target:number,phase:number):Requirement => ({id,name,target,implemented:0,status:'not-started',phase,evidence:'—'})
// Counts are updated only after a feature exists AND its test passes.
export const REQUIREMENTS: Requirement[] = [
  r('topics','Course topics',19,2), r('viz2d','Interactive 2D visualizations',10,4), r('viz3d','Interactive 3D visualizations',5,4),
  r('anim','Algorithm animations',8,4), r('sim','Computational simulations',10,4), r('whatif','What-if scenarios',10,4),
  r('artifacts','Functional digital artifacts',5,5), r('datasets','Documented real-world datasets',3,3), r('compare','Model comparison experiments',3,3),
  r('quiz','Assessment questions',30,6), r('python','Python examples',10,3), r('project','End-to-end ML project',1,5), r('repo','Public GitHub repository',1,7),
]
