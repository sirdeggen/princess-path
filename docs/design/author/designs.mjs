import { pad, block, straight, corner, tee, stairs, bridge, lever, lift, raft, walk } from './dsl.mjs';
export const D = {};
// ---- chapter 2
D.c2h = { id: 'c2h', walkers: [walk('audrey',[0,0,0],[3,0,0]), walk('mia',[3,1,2],[3,0,0])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), bridge('br',2,0,0,1,true), pad('g',3,0,0),
  lift('lf',3,0,1,1,true), pad('m',3,1,2),
  lever('l1',1,0,-1,['br','lf']), lever('l2',4,0,1,['lf']) ] };
D.c2k = { id: 'c2k', needs:['mia'], walkers: [walk('audrey',[0,0,0],[4,1,0])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), bridge('br',2,0,0,1,true), pad('mid',3,0,0),
  lift('lf',3,0,1,1,true), corner('c',4,1,1,3), pad('g',4,1,0),
  lever('crank',2,0,-1,['br','lf'],{gift:'mia'}), lever('l2',4,0,2,['lf']) ] };
// ---- chapter 3
D.c3a = { id: 'c3a', walkers: [walk('audrey',[0,0,0],[2,0,2])], pieces: [
  pad('s',0,0,0), straight('A',1,0,0,1,{link:'rib'}), corner('B',2,0,0,2,{link:'rib'}), straight('C',2,0,1,0), pad('g',2,0,2), block('t1',0,0,2,'house') ] };
D.c3b = { id: 'c3b', walkers: [walk('audrey',[0,0,0],[4,0,0])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), raft('rf',[[2,0,0],[2,0,1],[2,0,2]],'straight',1,0), straight('b',3,0,0,1), pad('g',4,0,0) ] };
D.c3h = { id: 'c3h', walkers: [walk('audrey',[0,0,0],[4,0,1]), walk('olivia',[0,0,2],[4,0,1])], pieces: [
  pad('s',0,0,0), corner('a',1,0,0,2,{link:'rib'}), tee('t',1,0,1,0), corner('b',1,0,2,3), pad('o',0,0,2),
  raft('rf',[[2,0,1],[2,0,0],[2,0,2]],'straight',1,0), straight('c',3,0,1,1,{link:'rib'}), pad('g',4,0,1) ] };
D.c3k = { id: 'c3k', needs:['olivia'], walkers: [walk('audrey',[0,0,0],[5,1,2])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1,{link:'rib'}), raft('rf',[[2,0,0],[2,0,1],[2,0,2]],'straight',1,0,{gift:'olivia'}), corner('b',3,0,0,2,{link:'rib'}), straight('c',3,0,1,0),
  stairs('st',3,0,2,2), pad('l',3,1,3), straight('d',4,1,3,1,{link:'r2'}), corner('e',5,1,3,3,{link:'r2'}), pad('g',5,1,2) ] };
// ---- chapter 4 (joins on)
D.c4b = { id: 'c4b', joins: true, walkers: [walk('audrey',[0,0,0],[5,1,2])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), corner('b',2,0,0,2,{link:'rib'}), straight('c',2,0,1,0), corner('d',2,0,2,0),
  straight('e',4,1,3,1,{link:'rib'}), corner('f',5,1,3,3), pad('g',5,1,2), block('t1',0,0,3) ] };
D.c4h = { id: 'c4h', joins: true, walkers: [walk('audrey',[0,0,0],[4,1,1]), walk('luke',[0,0,2],[4,1,1])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1,{link:'rib'}), pad('lk',0,0,2), straight('b',1,0,2,1),
  tee('p1',3,1,1,1), pad('g',4,1,1), straight('q',3,1,2,0), corner('p2',3,1,3,3,{link:'rib'}), block('t1',5,0,4), block('t2',0,0,4) ] };
D.c4k = { id: 'c4k', joins: true, needs:['luke'], walkers: [walk('audrey',[0,0,1],[5,3,0])], pieces: [
  pad('s',0,0,1), straight('a',1,0,1,1), lift('lf',2,0,1,1,true,{gift:'luke'}), lever('lv',1,0,2,['lf']),
  straight('p',4,2,2,1), corner('q',5,2,2,3,{link:'rib'}), stairs('st',5,2,1,0,{link:'rib'}), pad('top',5,3,0),
  block('w0',2,0,3,'tower'), block('w1',2,1,3,'tower') ] };
D.c5a = { id: 'c5a', joins: true, walkers: [walk('audrey',[0,0,0],[5,3,3])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1,{link:'rib'}), corner('b',2,0,0,2), stairs('st1',2,0,1,2), pad('l1',2,1,2),
  stairs('st2',4,2,3,1,{link:'rib'}), pad('g',5,3,3), block('t0',0,0,4), block('t1',0,1,4) ] };
D.c5b = { id: 'c5b', joins: true, walkers: [walk('audrey',[0,0,0],[5,0,2])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), bridge('b1',2,0,0,1,true), corner('c',3,0,0,2), bridge('b2',3,0,1,0,true), corner('d',3,0,2,0), bridge('b3',4,0,2,1,true), pad('g',5,0,2),
  lever('L1',2,0,1,['b1','b2']), lever('L2',4,0,1,['b2','b3']), lever('L3',2,0,3,['b1','b2','b3']),
  block('w0',3,0,4), block('w1',3,1,4) ] };
D.c5h = { id: 'c5h', joins: true, walkers: [walk('audrey',[0,0,0],[4,1,4]), walk('bella',[5,1,1],[4,1,4])], pieces: [
  pad('s',0,0,0), corner('a',1,0,0,2,{link:'x'}), straight('b',1,0,1,0), corner('c',1,0,2,0), straight('d',2,0,2,1),
  tee('m',4,1,3,1), pad('g',4,1,4), pad('bl',5,1,1), straight('e',5,1,2,0,{link:'x'}), corner('f',5,1,3,3), block('t1',0,0,4) ] };
D.c5k = { id: 'c5k', joins: true, needs:['hugh','mia','olivia','luke','bella'], walkers: [walk('audrey',[0,0,5],[3,3,1])], pieces: [
  pad('s',0,0,5), straight('v1',0,0,4,0,{link:'r3'}), corner('v2',0,0,3,1,{link:'r3'}), straight('plank',1,0,3,1,{gift:'hugh',link:'rib'}), raft('rf',[[2,0,3],[2,0,2],[2,0,4]],'straight',1,0,{gift:'olivia'}),
  corner('c1',3,0,3,3,{link:'rib'}), straight('q',3,0,2,0,{link:'r2'}), bridge('br',3,0,1,0,true), corner('c3',3,0,0,1,{link:'r2'}),
  lift('lf',4,0,0,1,true,{gift:'luke'}), stairs('ld',4,2,1,3,{gift:'bella'}), pad('g',3,3,1),
  lever('crank',1,0,2,['br','lf'],{gift:'mia'}), lever('l2',5,0,0,['lf']),
  block('w0',3,0,4), block('w1',3,1,4), block('w2',3,2,4) ] };
export const T = {
  _: {},
  c2h: { target: 5, needGreedyFalse: true },
  c2k: { target: 5, needGreedyFalse: true, needGift: true },
  c3a: { target: 4, steps:[3,6] },
  c3b: { target: 5, steps:[3,8] },
  c3h: { target: 8, needGreedyFalse: true, steps:[5,16] },
  c3k: { target: 9, needGreedyFalse: true, needGift: true, steps:[6,16] },
  c4a: { target: 1, steps:[1,3], needView: true },
  c4b: { target: 9, steps:[5,14], needView: true },
  c4h: { target: 11, steps:[6,16], needView: true, needGreedyFalse: true },
  c4k: { target: 13, steps:[8,20], needGreedyFalse: true, needGift: true },
  c5a: { target: 11, steps:[6,16], needView: true, needGreedyFalse: true },
  c5b: { target: 11, steps:[5,14], needGreedyFalse: true },
  c5h: { target: 16, steps:[10,24], needGreedyFalse: true },
  c5k: { target: 20, steps:[12,30], needGreedyFalse: true, needGift: true },
};

// ---- alternatives with two real roads (replace the single-road c1b, c2b, c4b)
D.c1b = { id: 'c1b', walkers: [walk('audrey',[0,0,0],[2,0,2])], pieces: [
  pad('s',0,0,0), straight('a',1,0,0,1), corner('b',2,0,0,2), straight('c',2,0,1,0),
  straight('e',0,0,1,0), corner('f',0,0,2,0), straight('h',1,0,2,1), pad('g',2,0,2) ] };
D.c2b = { id: 'c2b', walkers: [walk('audrey',[0,0,2],[4,1,1])], pieces: [
  pad('s',0,0,2), straight('a',1,0,2,1), tee('j',2,0,2,3),
  lift('lf',2,0,1,1,false), lever('lv',0,0,0,['lf']), straight('q',3,1,1,1), pad('g',4,1,1),
  stairs('st',3,0,2,1), pad('p',4,1,2) ] };
D.c4b = { id: 'c4b', joins: true, walkers: [walk('audrey',[0,0,0],[4,1,1])], pieces: [
  pad('s',0,0,0), corner('p',0,0,1,0,{link:'rib'}), straight('a',1,0,1,1,{link:'rib'}),
  straight('b0',3,1,2,1), corner('c0',4,1,2,3), straight('b3',3,1,0,1), corner('c3',4,1,0,2), pad('g',4,1,1) ] };
