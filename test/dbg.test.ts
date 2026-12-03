import { it } from 'vitest'
import { createGame, movePlayer, recallMemory, tick } from '../src/core/game'
import type { Vec } from '../src/core/types'
const DIRS: Record<string, Vec> = { up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0} }
function walkable(state: any, x: number, y: number): boolean {
  const d = state.dungeon
  if (x<0||y<0||x>=d.width||y>=d.height) return false
  const t = d.tiles[y][x]
  if (t.type==='wall') return false
  if (t.type==='hiddenDoor') return !!t.cueId && state.recalledCues.includes(t.cueId)
  return true
}
function bfsFirstDir(state: any, target: Vec): string | null {
  const start = state.player
  if (start.x===target.x && start.y===target.y) return null
  const key=(x:number,y:number)=>`${x},${y}`
  const prev=new Map<string,{x:number,y:number,dir:string}>()
  const seen=new Set([key(start.x,start.y)])
  const q=[start]
  while(q.length){
    const cur=q.shift()!
    if(cur.x===target.x&&cur.y===target.y)break
    for(const [dir,dv] of Object.entries(DIRS)){
      const nx=cur.x+dv.x,ny=cur.y+dv.y,k=key(nx,ny)
      if(seen.has(k)||!walkable(state,nx,ny))continue
      seen.add(k);prev.set(k,{x:cur.x,y:cur.y,dir});q.push({x:nx,y:ny})
    }
  }
  const tk=key(target.x,target.y)
  if(!prev.has(tk))return null
  let path:string[]=[];let cx=target.x,cy=target.y
  while(!(cx===start.x&&cy===start.y)){const p=prev.get(key(cx,cy))!;path.unshift(p.dir);cx=p.x;cy=p.y}
  return path[0]??null
}
it('dbg', () => {
  const state = createGame({ seed: 1, bossEvery: 3 })
  for (let f = 0; f < 3; f++) {
    for (let i = 0; i < 3000; i++) {
      const exit = state.dungeon.exit
      if (state.player.x===exit.x&&state.player.y===exit.y) break
      let dir = bfsFirstDir(state, exit)
      if (dir) { movePlayer(state, dir as any); continue }
      const held = state.heldCues.filter((c:string)=>!state.recalledCues.includes(c))
      if (held.length) { recallMemory(state, held[0]); continue }
      const shards = state.dungeon.shards.filter((s:any)=>!s.collected)
      if (shards.length) {
        shards.sort((a:any,b:any)=>(Math.abs(a.x-state.player.x)+Math.abs(a.y-state.player.y))-(Math.abs(b.x-state.player.x)+Math.abs(b.y-state.player.y)))
        dir = bfsFirstDir(state, shards[0])
        if (dir) { movePlayer(state, dir as any); continue }
        if (state.heldCues.length) {
          const cue = state.heldCues.find((c:string)=>!state.recalledCues.includes(c))
          if (cue) { recallMemory(state, cue); continue }
        }
        tick(state); continue
      }
      tick(state)
    }
    const d = state.dungeon
    console.log('floor', state.floor, 'player', state.player, 'exit', d.exit, 'spawn', d.spawn)
    console.log('  shards', d.shards.map((s:any)=>`${s.id}:${s.collected}@${s.x},${s.y}`))
    console.log('  doors', d.doors.map((dd:any)=>`${dd.id}:${dd.cueId}:${dd.revealed}@${dd.x},${dd.y}`))
    console.log('  held', state.heldCues, 'recalled', state.recalledCues)
  }
})
