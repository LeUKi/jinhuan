import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {boardView, computerMove, heuristicMove, moves, play, startBoard} from '../src/services/abyss-roulette-game.ts'

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2**32
  }
}
function fixture(hostHand, guestHand) {
  const b = startBoard(random(10))
  Object.assign(b, {turn:0, hands:[hostHand, guestHand], deck:[true,false,true,false,true,false]})
  return b
}
function act(b,s,m) { assert.ok(play(b,s,m,random(29)), 'expected legal action ' + m) }

for (const fake of [true,false]) {
  const b = fixture(['mirage'], ['lens'])
  b.deck[1] = !fake
  act(b,0,fake?'mirageLive':'mirageBlank')
  for (const viewer of [1,null]) {
    const v = boardView(b,viewer)
    assert.equal(v.traps[0].card,null)
    assert.equal(v.traps[0].preset,null)
    assert.equal(v.next,null)
    assert.ok(!('deck' in v))
  }
  act(b,0,'opponent')
  act(b,1,'lens')
  assert.equal(boardView(b,1).next,fake)
  assert.equal(boardView(b,1).distorted,true)
  assert.equal(boardView(b,0).next,null)
  assert.equal(boardView(b,null).next,null)
  assert.ok(b.log.some(e=>e.text.includes('陷阱发动：假镜')))
  act(b,1,'opponent')
  assert.equal(boardView(b,1).next,null)
  assert.equal(b.hp[0],fake?3:2)
}

for (const trap of ['cancel','ward']) {
  const b = fixture([trap], ['seal'])
  act(b,0,trap); act(b,0,'opponent'); act(b,1,'seal')
  assert.equal(b.traps[0],null)
  assert.equal(b.sealed,null)
  assert.equal(b.contract,trap==='ward'?2:0)
  assert.ok(b.log.some(e=>e.text.includes('陷阱发动')))
}
{
  const b = fixture(['ward'],[])
  act(b,0,'ward'); act(b,0,'opponent'); act(b,1,'opponent')
  assert.equal(b.traps[0].turns,1)
  act(b,0,'opponent'); act(b,1,'opponent')
  assert.equal(b.traps[0],null)
  assert.ok(b.log.some(e=>e.text.includes('已过期')))
}
for (const redeem of [false,true]) {
  const b = fixture(['seal','lens','lens'],['pass'])
  act(b,0,'seal')
  assert.deepEqual(moves(b,0),['opponent','redeem'])
  if (redeem) {
    act(b,0,'redeem'); assert.deepEqual(b.hands[0],[])
    act(b,0,'opponent')
  } else {
    act(b,0,'opponent'); assert.deepEqual(moves(b,0),['self']); act(b,0,'self')
  }
  assert.equal(b.turn,1)
  assert.equal(play(b,1,'pass'),false)
  act(b,1,'opponent')
  assert.equal(b.sealed,null)
}
{
  const b = fixture(['lens','heal'],['pass'])
  const view = boardView(b,0)
  const twin = structuredClone(b)
  twin.deck.reverse()
  twin.hands[1] = ['cancel']
  assert.deepEqual(boardView(twin,0),view)
  assert.equal(computerMove(boardView(twin,0),random(42)),computerMove(view,random(42)))
  b.hp[1]=1
  act(b,0,'lens')
  assert.equal(computerMove(boardView(b,0),random(42)),'opponent')
}
console.log('Passed private and forged readings, public trap activation and expiry, contract, redemption, and decisive move.')

// Swap seats for each seed. The deal, simulated hidden worlds, and opponent decisions use separate streams.
function benchmark(label, opponent, pairs) {
  let wins=0, firstWins=0, firstGames=0, slowest=0
  for (let i=0;i<pairs;i++) {
    for (const keeper of [0,1]) {
      const seed = Math.imul(i+1,2654435761) >>> 0
      const deal = random(seed), search=random(seed^0xabc123), opponentRng=random(seed^0xfa903)
      const b=startBoard(deal), first=b.turn
      let steps=0
      while(b.winner===null) {
        assert.ok(++steps<300,'game must finish')
        const s=b.turn, v=boardView(b,s)
        const started=performance.now()
        const move=s===keeper?computerMove(v,search):opponent(v,opponentRng)
        if(s===keeper) slowest=Math.max(slowest,performance.now()-started)
        assert.ok(v.legal.includes(move))
        assert.ok(play(b,s,move,deal))
        assert.ok(b.hp.every(x=>x>=0 && x<=3))
      }
      if(first===keeper) firstGames++
      if(b.winner===keeper){wins++;if(first===keeper)firstWins++}
    }
  }
  const games=2*pairs
  console.log(label, {games,wins,asFirst:firstWins+'/'+firstGames,asSecond:(wins-firstWins)+'/'+(games-firstGames),maxDecisionMs:Math.round(slowest)})
  return wins/games
}
const old = benchmark('heuristic opponent',heuristicMove,100)
const basic = benchmark('probability-only opponent',v=>{
  if(v.legal.length===1) return v.legal[0]
  return v.live>=v.blanks?'opponent':'self'
},100)
assert.ok(old>.55 && basic>.65, 'keeper must outperform both reference strategies')
