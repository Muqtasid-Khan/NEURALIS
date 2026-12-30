import { describe, expect, it } from 'vitest'
import { rankNeighbors, vote } from './knnStory'
describe('kNN storyboard mathematics', () => {
 const X=[[0,0],[2,0],[0,3],[3,3]], y=[0,1,1,0]
 it('ranks by Euclidean distance',()=>{const r=rankNeighbors(X,y,[0,0],4);expect(r.map(n=>n.index)).toEqual([0,1,2,3]);expect(r[2].distance).toBe(3)})
 it('supports Manhattan distance and deterministic ties',()=>{const r=rankNeighbors(X,y,[1,1],4,'manhattan');expect(r[0].distance).toBe(2);expect(r[0].index).toBe(0)})
 it('votes by majority and resolves ties using the nearest tied class',()=>{const r=rankNeighbors(X,y,[0,0],4);expect(vote(r.slice(0,3)).prediction).toBe(1);expect(vote(r.slice(0,2)).prediction).toBe(0)})
 it('rejects invalid k and mismatched data',()=>{expect(()=>rankNeighbors(X,y,[0,0],0)).toThrow(RangeError);expect(()=>rankNeighbors(X,[0],[0,0],1)).toThrow(RangeError)})
})