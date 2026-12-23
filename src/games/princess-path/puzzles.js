// The 20 puzzles. Generated from the json puzzle blocks of docs/DESIGN.md; test/puzzles.test.js keeps them equal.
// Cells are [x, y, z]: x east, y up (levels), z south.

export const PUZZLES = [
  {"id": "c1a", "chapter": 1, "kind": "road", "title": "First Stone", "diff": 1, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[2,0,0]}], "solution": ["a"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
      {"id":"g","type":"pad","x":2,"y":0,"z":0,"fixed":true,"rot":0}
    ]
  },
  {"id": "c1b", "chapter": 1, "kind": "road", "title": "Two Ways Home", "diff": 2, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[2,0,2]}], "solution": ["a","b","b","c"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
      {"id":"b","type":"corner","x":2,"y":0,"z":0,"rot":0},
      {"id":"c","type":"straight","x":2,"y":0,"z":1,"rot":3},
      {"id":"e","type":"straight","x":0,"y":0,"z":1,"rot":1},
      {"id":"f","type":"corner","x":0,"y":0,"z":2,"rot":2},
      {"id":"h","type":"straight","x":1,"y":0,"z":2,"rot":2},
      {"id":"g","type":"pad","x":2,"y":0,"z":2,"fixed":true,"rot":0}
    ]
  },
  {"id": "c1h", "chapter": 1, "kind": "help", "title": "Hugh's Boat", "diff": 3, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,2],"to":[2,0,1]},{"who":"hugh","from":[4,0,2],"to":[2,0,1]}], "solution": ["p","m-","f"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"p","type":"straight","x":1,"y":0,"z":2,"rot":0},
      {"id":"m","type":"tee","x":2,"y":0,"z":2,"rot":0},
      {"id":"f","type":"straight","x":3,"y":0,"z":2,"rot":0},
      {"id":"h","type":"pad","x":4,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"g","type":"pad","x":2,"y":0,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c1k", "chapter": 1, "kind": "beacon", "title": "The Harbour Light", "diff": 4, "joins": false, "view": 0, "needs": ["hugh"], "walkers": [{"who":"audrey","from":[0,0,0],"to":[5,1,1]}], "solution": ["a","st","plank","k","k"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
      {"id":"st","type":"stairs","x":2,"y":0,"z":0,"rot":0},
      {"id":"l","type":"pad","x":3,"y":1,"z":0,"fixed":true,"rot":0},
      {"id":"plank","type":"straight","x":4,"y":1,"z":0,"rot":0,"gift":"hugh"},
      {"id":"k","type":"corner","x":5,"y":1,"z":0,"rot":0},
      {"id":"g","type":"pad","x":5,"y":1,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c2a", "chapter": 2, "kind": "road", "title": "The Heart Lever", "diff": 3, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[3,0,0]}], "solution": ["a","lv"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
      {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
      {"id":"lv","type":"lever","x":2,"y":0,"z":-1,"targets":["br"],"on":false},
      {"id":"g","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0}
    ]
  },
  {"id": "c2b", "chapter": 2, "kind": "road", "title": "Lift or Stairs", "diff": 4, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,2],"to":[4,1,1]}], "solution": ["a","j","st","st"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":2,"rot":0},
      {"id":"j","type":"tee","x":2,"y":0,"z":2,"rot":0},
      {"id":"lf","type":"lift","x":2,"y":0,"z":1,"high":1,"up":false,"fixed":true,"rot":0},
      {"id":"lv","type":"lever","x":0,"y":0,"z":0,"targets":["lf"],"on":false},
      {"id":"q","type":"straight","x":3,"y":1,"z":1,"rot":0},
      {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0},
      {"id":"st","type":"stairs","x":3,"y":0,"z":2,"rot":3},
      {"id":"p","type":"pad","x":4,"y":1,"z":2,"fixed":true,"rot":0}
    ]
  },
  {"id": "c2h", "chapter": 2, "kind": "help", "title": "Mia's Watering Can", "diff": 5, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[3,0,0]},{"who":"mia","from":[3,1,2],"to":[3,0,0]}], "solution": ["a","l1","l2"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
      {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
      {"id":"g","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"lf","type":"lift","x":3,"y":0,"z":1,"high":1,"up":true,"fixed":true,"rot":0},
      {"id":"m","type":"pad","x":3,"y":1,"z":2,"fixed":true,"rot":0},
      {"id":"l1","type":"lever","x":1,"y":0,"z":-1,"targets":["br","lf"],"on":true},
      {"id":"l2","type":"lever","x":5,"y":0,"z":1,"targets":["lf"],"on":true},
      {"id":"d1","type":"corner","x":1,"y":0,"z":1,"rot":1}
    ]
  },
  {"id": "c2k", "chapter": 2, "kind": "beacon", "title": "The Terrace Light", "diff": 5, "joins": false, "view": 0, "needs": ["mia"], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,1,0]}], "solution": ["a","c","c","crank","l2"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":0},
      {"id":"br","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":false},
      {"id":"mid","type":"pad","x":3,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"lf","type":"lift","x":3,"y":0,"z":1,"high":1,"up":true,"fixed":true,"rot":0},
      {"id":"c","type":"corner","x":4,"y":1,"z":1,"rot":1},
      {"id":"g","type":"pad","x":4,"y":1,"z":0,"fixed":true,"rot":0},
      {"id":"crank","type":"lever","x":2,"y":0,"z":-1,"targets":["br","lf"],"on":true,"gift":"mia"},
      {"id":"l2","type":"lever","x":1,"y":0,"z":2,"targets":["lf"],"on":true}
    ]
  },
  {"id": "c3a", "chapter": 3, "kind": "road", "title": "Tied Together", "diff": 5, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[2,0,2]}], "solution": ["A","A","C"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"A","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
      {"id":"B","type":"corner","x":2,"y":0,"z":0,"rot":0,"link":"rib"},
      {"id":"C","type":"straight","x":2,"y":0,"z":1,"rot":1},
      {"id":"g","type":"pad","x":2,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"t1","type":"block","x":0,"y":0,"z":2,"kind":"house"},
      {"id":"d1","type":"corner","x":1,"y":0,"z":1,"rot":1}
    ]
  },
  {"id": "c3b", "chapter": 3, "kind": "road", "title": "The Drifting Raft", "diff": 4, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,0,0]}], "solution": ["a","rf","b"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":2},
      {"id":"rf","type":"raft","slots":[[2,0,0],[2,0,1],[2,0,2]],"shape":"straight","rot":1,"at":2,"x":2,"y":0,"z":0},
      {"id":"b","type":"straight","x":3,"y":0,"z":0,"rot":2},
      {"id":"g","type":"pad","x":4,"y":0,"z":0,"fixed":true,"rot":0}
    ]
  },
  {"id": "c3h", "chapter": 3, "kind": "help", "title": "Olivia's Reeds", "diff": 6, "joins": false, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,0,1]},{"who":"olivia","from":[0,0,2],"to":[4,0,1]}], "solution": ["a","t","t","rf-"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"corner","x":1,"y":0,"z":0,"rot":1,"link":"rib"},
      {"id":"t","type":"tee","x":1,"y":0,"z":1,"rot":2},
      {"id":"b","type":"corner","x":1,"y":0,"z":2,"rot":3},
      {"id":"o","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"rf","type":"raft","slots":[[2,0,1],[2,0,0],[2,0,2]],"shape":"straight","rot":1,"at":1,"x":2,"y":0,"z":1},
      {"id":"c","type":"straight","x":3,"y":0,"z":1,"rot":0,"link":"rib"},
      {"id":"g","type":"pad","x":4,"y":0,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c3k", "chapter": 3, "kind": "beacon", "title": "The Water Light", "diff": 7, "joins": false, "view": 0, "needs": ["olivia"], "walkers": [{"who":"audrey","from":[5,0,3],"to":[0,1,1]}], "solution": ["a","a","rf","c","st","st","d","d"],
    "pieces": [
      {"id":"s","type":"pad","x":5,"y":0,"z":3,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":4,"y":0,"z":3,"rot":1,"link":"rib"},
      {"id":"rf","type":"raft","slots":[[3,0,3],[3,0,2],[3,0,1]],"shape":"straight","rot":3,"at":2,"x":3,"y":0,"z":3,"gift":"olivia"},
      {"id":"b","type":"corner","x":2,"y":0,"z":3,"rot":2,"link":"rib"},
      {"id":"c","type":"straight","x":2,"y":0,"z":2,"rot":1},
      {"id":"st","type":"stairs","x":2,"y":0,"z":1,"rot":2},
      {"id":"l","type":"pad","x":2,"y":1,"z":0,"fixed":true,"rot":0},
      {"id":"d","type":"straight","x":1,"y":1,"z":0,"rot":1,"link":"r2"},
      {"id":"e","type":"corner","x":0,"y":1,"z":0,"rot":3,"link":"r2"},
      {"id":"g","type":"pad","x":0,"y":1,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c4a", "chapter": 4, "kind": "road", "title": "Turn and See", "diff": 5, "joins": true, "view": 1, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,1,1]}], "solution": ["L"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":1},
      {"id":"b","type":"straight","x":3,"y":1,"z":1,"rot":1},
      {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c4b", "chapter": 4, "kind": "road", "title": "Two Ways to Look", "diff": 6, "joins": true, "view": 2, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,1,1]}], "solution": ["p","p","b0","c0-","L","L"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"p","type":"corner","x":0,"y":0,"z":1,"rot":2,"link":"rib"},
      {"id":"a","type":"straight","x":1,"y":0,"z":1,"rot":3,"link":"rib"},
      {"id":"b0","type":"straight","x":3,"y":1,"z":2,"rot":2},
      {"id":"c0","type":"corner","x":4,"y":1,"z":2,"rot":0},
      {"id":"b3","type":"straight","x":3,"y":1,"z":0,"rot":2},
      {"id":"c3","type":"corner","x":4,"y":1,"z":0,"rot":0},
      {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0}
    ]
  },
  {"id": "c4h", "chapter": 4, "kind": "help", "title": "Luke's Turntable", "diff": 8, "joins": true, "view": 2, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,1,1]},{"who":"luke","from":[0,0,2],"to":[4,1,1]}], "solution": ["a","a","b","p1","p1","q","R","R"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
      {"id":"lk","type":"pad","x":0,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"b","type":"straight","x":1,"y":0,"z":2,"rot":0},
      {"id":"p1","type":"tee","x":3,"y":1,"z":1,"rot":3},
      {"id":"g","type":"pad","x":4,"y":1,"z":1,"fixed":true,"rot":0},
      {"id":"q","type":"straight","x":3,"y":1,"z":2,"rot":3},
      {"id":"p2","type":"corner","x":3,"y":1,"z":3,"rot":1,"link":"rib"},
      {"id":"t1","type":"block","x":5,"y":0,"z":4,"kind":"tower"},
      {"id":"t2","type":"block","x":0,"y":0,"z":4,"kind":"tower"}
    ]
  },
  {"id": "c4k", "chapter": 4, "kind": "beacon", "title": "The Tower Light", "diff": 8, "joins": true, "view": 0, "needs": ["luke"], "walkers": [{"who":"audrey","from":[0,0,1],"to":[5,3,0]}], "solution": ["p","q","q","L","lv","R"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":1,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":1,"rot":3},
      {"id":"lf","type":"lift","x":2,"y":0,"z":1,"high":1,"up":false,"fixed":true,"rot":0,"gift":"luke"},
      {"id":"p","type":"straight","x":4,"y":2,"z":2,"rot":2},
      {"id":"q","type":"corner","x":5,"y":2,"z":2,"rot":1,"link":"rib"},
      {"id":"st","type":"stairs","x":5,"y":2,"z":1,"rot":2,"link":"rib"},
      {"id":"top","type":"pad","x":5,"y":3,"z":0,"fixed":true,"rot":0},
      {"id":"lv","type":"lever","x":0,"y":0,"z":4,"targets":["lf"],"on":true},
      {"id":"w0","type":"block","x":1,"y":0,"z":5,"kind":"tower"},
      {"id":"w1","type":"block","x":1,"y":1,"z":5,"kind":"tower"}
    ]
  },
  {"id": "c5a", "chapter": 5, "kind": "road", "title": "The Long Stair", "diff": 8, "joins": true, "view": 2, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[5,3,3]}], "solution": ["a","a","b","b","st1","st1","R","R"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3,"link":"rib"},
      {"id":"b","type":"corner","x":2,"y":0,"z":0,"rot":0},
      {"id":"st1","type":"stairs","x":2,"y":0,"z":1,"rot":0},
      {"id":"l1","type":"pad","x":2,"y":1,"z":2,"fixed":true,"rot":0},
      {"id":"st2","type":"stairs","x":4,"y":2,"z":3,"rot":3,"link":"rib"},
      {"id":"g","type":"pad","x":5,"y":3,"z":3,"fixed":true,"rot":0},
      {"id":"t0","type":"block","x":0,"y":0,"z":4,"kind":"tower"},
      {"id":"t1","type":"block","x":0,"y":1,"z":4,"kind":"tower"}
    ]
  },
  {"id": "c5b", "chapter": 5, "kind": "road", "title": "Three Lanterns", "diff": 8, "joins": true, "view": 0, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[5,0,2]}], "solution": ["c","c","d","d","L1","L2","L","L3"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"straight","x":1,"y":0,"z":0,"rot":3},
      {"id":"b1","type":"bridge","x":2,"y":0,"z":0,"rot":1,"down":true},
      {"id":"c","type":"corner","x":3,"y":0,"z":0,"rot":0},
      {"id":"b2","type":"bridge","x":3,"y":0,"z":1,"rot":0,"down":false},
      {"id":"d","type":"corner","x":3,"y":0,"z":2,"rot":2},
      {"id":"b3","type":"bridge","x":4,"y":0,"z":2,"rot":1,"down":true},
      {"id":"g","type":"pad","x":5,"y":0,"z":2,"fixed":true,"rot":0},
      {"id":"L1","type":"lever","x":2,"y":0,"z":1,"targets":["b1","b2"],"on":true},
      {"id":"L2","type":"lever","x":4,"y":0,"z":1,"targets":["b2","b3"],"on":true},
      {"id":"L3","type":"lever","x":0,"y":0,"z":4,"targets":["b1","b2","b3"],"on":true},
      {"id":"w0","type":"block","x":1,"y":0,"z":5,"kind":"tower"},
      {"id":"w1","type":"block","x":1,"y":1,"z":5,"kind":"tower"}
    ]
  },
  {"id": "c5h", "chapter": 5, "kind": "help", "title": "Bella's Ribbon", "diff": 9, "joins": true, "view": 2, "needs": [], "walkers": [{"who":"audrey","from":[0,0,0],"to":[4,1,4]},{"who":"bella","from":[5,1,1],"to":[4,1,4]}], "solution": ["a","a","b","c","c","d","m","m","f","f","R","R"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":0,"fixed":true,"rot":0},
      {"id":"a","type":"corner","x":1,"y":0,"z":0,"rot":0,"link":"x"},
      {"id":"b","type":"straight","x":1,"y":0,"z":1,"rot":3},
      {"id":"c","type":"corner","x":1,"y":0,"z":2,"rot":2},
      {"id":"d","type":"straight","x":2,"y":0,"z":2,"rot":0},
      {"id":"m","type":"tee","x":4,"y":1,"z":3,"rot":3},
      {"id":"g","type":"pad","x":4,"y":1,"z":4,"fixed":true,"rot":0},
      {"id":"bl","type":"pad","x":5,"y":1,"z":1,"fixed":true,"rot":0},
      {"id":"e","type":"straight","x":5,"y":1,"z":2,"rot":2,"link":"x"},
      {"id":"f","type":"corner","x":5,"y":1,"z":3,"rot":1},
      {"id":"t1","type":"block","x":0,"y":0,"z":4,"kind":"tower"}
    ]
  },
  {"id": "c5k", "chapter": 5, "kind": "beacon", "title": "The Great Beacon", "diff": 10, "joins": true, "view": 2, "needs": ["hugh","mia","olivia","luke","bella"], "walkers": [{"who":"audrey","from":[0,0,5],"to":[3,3,1]}], "solution": ["v1","v1","plank","plank","rf-","q-","ld","ld","l2","crank","L","L"],
    "pieces": [
      {"id":"s","type":"pad","x":0,"y":0,"z":5,"fixed":true,"rot":0},
      {"id":"v1","type":"straight","x":0,"y":0,"z":4,"rot":0,"link":"r3"},
      {"id":"v2","type":"corner","x":0,"y":0,"z":3,"rot":3,"link":"r3"},
      {"id":"plank","type":"straight","x":1,"y":0,"z":3,"rot":3,"gift":"hugh","link":"rib"},
      {"id":"rf","type":"raft","slots":[[2,0,3],[2,0,2],[2,0,4]],"shape":"straight","rot":1,"at":1,"x":2,"y":0,"z":3,"gift":"olivia"},
      {"id":"c1","type":"corner","x":3,"y":0,"z":3,"rot":1,"link":"rib"},
      {"id":"q","type":"straight","x":3,"y":0,"z":2,"rot":3,"link":"r2"},
      {"id":"br","type":"bridge","x":3,"y":0,"z":1,"rot":0,"down":false},
      {"id":"c3","type":"corner","x":3,"y":0,"z":0,"rot":2,"link":"r2"},
      {"id":"lf","type":"lift","x":4,"y":0,"z":0,"high":1,"up":true,"fixed":true,"rot":0,"gift":"luke"},
      {"id":"ld","type":"stairs","x":4,"y":2,"z":1,"rot":1,"gift":"bella"},
      {"id":"g","type":"pad","x":3,"y":3,"z":1,"fixed":true,"rot":0},
      {"id":"l2","type":"lever","x":5,"y":0,"z":0,"targets":["lf"],"on":false},
      {"id":"crank","type":"lever","x":1,"y":0,"z":1,"targets":["br","lf"],"on":false,"gift":"mia"}
    ]
  }
];

export const PUZZLE_IDS = PUZZLES.map((p) => p.id);
export const puzzleById = (id) => PUZZLES.find((p) => p.id === id) || null;
export const inChapter = (n) => PUZZLES.filter((p) => p.chapter === n);
