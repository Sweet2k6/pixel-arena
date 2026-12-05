// =====================================================================================
//  THƯ VIỆN PHÒNG — dùng chung cho mọi chương "Sĩ Số 33"
//  Mỗi phòng: tên, bản vẽ chữ (xem bảng ký tự đầu src/story/storyWorld.js), vật liệu, đèn, cửa mặc định.
//  Chương dùng:  maps: { kho: room("kho", { objects: { 2: {...} }, onEnter: "..." }) }
//    - objects của chương GỘP với cửa mặc định (cùng ký tự thì chương ghi đè)
//    - cửa dẫn tới phòng chương không có thì tự báo "kẹt cứng"
// =====================================================================================
export const ROOMS = {
 "kho": {
  "name": "Kho dụng cụ tầng 2",
  "tiles": [
   "##############",
   "###w######w###",
   "#####A########",
   "#**.......**.#",
   "#.........x..#",
   "#..1.........#",
   "#...3...xx...#",
   "#*...2.......#",
   "#*...........#",
   "#.......,,,..#",
   "#..~....,,,.x#",
   "#bb...xx....*#",
   "##############"
  ],
  "grow": [8, 3],
  "floor": "concrete",
  "floor2": "wood",
  "wall": "storage",
  "dark": 0.94,
  "indoorRain": 0.4,
  "lights": [
   [
    6,
    5,
    {
     "mode": "off"
    }
   ],
   [
    9,
    10,
    {
     "mode": "flicker",
     "color": "#ffd8a0",
     "r": 44,
     "a": 0.5
    }
   ]
  ],
  "objects": {
   "A": {
    "type": "door",
    "to": [
     "hanhlang",
     "K"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "hanhlang": {
  "name": "Hành lang tầng 2",
  "tiles": [
   "##################################################",
   "##ww#########ww######ww###########ww####ww########",
   "######B####nn####C#####nn####D########K###########",
   "#//......p........................v......llll////#",
   "#//............................6..7..........////#",
   "#U/H.....9...............~..............4...F//E/#",
   "#//.........5...........~3~..................////#",
   "#//......................~.................xx////#",
   "#..........................~.....................#",
   "#...p...hdh..............x...........~......v....#",
   "#....o..hdh.....p..o..............o.....p....o...#",
   "#________________________________________________#",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^"
  ],
  "grow": [7, 3],
  "floorsBelow": 1,
  "floor": "tile",
  "floor2": "wood",
  "wall": "hall",
  "dark": 0.92,
  "lights": [
   [
    8,
    4,
    {
     "mode": "flicker"
    }
   ],
   [
    20,
    4,
    {
     "mode": "off"
    }
   ],
   [
    32,
    4,
    {
     "mode": "flicker",
     "color": "#ffd0a0"
    }
   ],
   [
    44,
    4,
    {
     "mode": "off"
    }
   ],
   [
    6,
    9,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 60,
     "a": 0.6
    }
   ],
   [
    24,
    9,
    {
     "mode": "off"
    }
   ],
   [
    40,
    9,
    {
     "mode": "flicker",
     "color": "#c8e0ff"
    }
   ]
  ],
  "objects": {
   "B": {
    "type": "door",
    "to": [
     "lop",
     "A"
    ],
    "label": "Phòng B.204"
   },
   "C": {
    "type": "door",
    "to": [
     "wc",
     "C"
    ],
    "label": "Nhà vệ sinh nam"
   },
   "D": {
    "type": "door",
    "to": [
     "giaovu",
     "D"
    ],
    "label": "Phòng Giáo Vụ"
   },
   "K": {
    "type": "door",
    "to": [
     "kho",
     "A"
    ],
    "label": "Kho dụng cụ"
   },
   "E": {
    "type": "exit",
    "to": [
     "sanh",
     "S"
    ],
    "w": 2,
    "h": 3,
    "under": "/"
   },
   "U": {
    "type": "exit",
    "to": [
     "hanhlang3",
     "S"
    ],
    "h": 3,
    "under": "/"
   },
   "F": {
    "type": "spawn"
   },
   "H": {
    "type": "spawn"
   },
   "7": {
    "type": "look",
    "label": "Máy bán nước",
    "text": "Máy bán nước. Đèn bên trong chập chờn."
   }
  }
 },
 "lop": {
  "name": "Phòng B.204",
  "tiles": [
   "########################",
   "##ww###########ww####ww#",
   "########=====#######A###",
   "#..4.....3.............#",
   "#.......kkk.....p......#",
   "#........5.............#",
   "#..dd.dd..dd.dd..dd.dd.#",
   "#..hh.hh..hh.hh..hh.hh.#",
   "#......................#",
   "#..dd.dd..dd.dd..dd.dd.#",
   "#..hh.hh..hh.1h..hh.hh.#",
   "#......................#",
   "#..dd.dd..dd.dd........#",
   "#..hh.hh..hh.hh2....xxb#",
   "########################"
  ],
  "floor": "wood",
  "wall": "plaster",
  "dark": 0.9,
  "lights": [
   [
    6,
    5,
    {
     "mode": "off"
    }
   ],
   [
    17,
    5,
    {
     "mode": "flicker"
    }
   ],
   [
    6,
    11,
    {
     "mode": "off"
    }
   ],
   [
    17,
    11,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "A": {
    "type": "door",
    "to": [
     "hanhlang",
     "B"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "wc": {
  "name": "Nhà vệ sinh nam",
  "tiles": [
   "################",
   "##m#m###########",
   "################",
   "#.s.s.uu.t.t.t.#",
   "#..2.....t.tSt.#",
   "#........t.t.t.#",
   "#...........4..#",
   "#..........~...#",
   "#.........~....#",
   "#...........3..#",
   "#..............#",
   "#..............#",
   "#.....~......s.#",
   "###C############"
  ],
  "grow": [10, 2],
  "floor": "wc",
  "wall": "wcTile",
  "dark": 0.93,
  "lights": [
   [
    8,
    6,
    {
     "mode": "flicker",
     "color": "#d8f0ff"
    }
   ]
  ],
  "objects": {
   "C": {
    "type": "door",
    "to": [
     "hanhlang",
     "C"
    ],
    "label": "Ra hành lang"
   },
   "S": {
    "type": "spawn"
   }
  }
 },
 "giaovu": {
  "name": "Phòng Giáo Vụ",
  "tiles": [
   "####################",
   "####ww#######ww#####",
   "########n###########",
   "#bbbb..........cccc#",
   "#...............3..#",
   "#...6..............#",
   "#..kkkk.....kkkk...#",
   "#...1h......h2.....#",
   "#..................#",
   "#..kkkk............#",
   "#.......5........4.#",
   "#p.................#",
   "#......,,,,,,......#",
   "#c.....,kk,,,.....p#",
   "##########D#########"
  ],
  "grow": [11, 2],
  "floor": "carpet",
  "floor2": "wood",
  "wall": "office",
  "dark": 0.78,
  "indoorRain": 0.35,
  "safe": true,
  "lights": [
   [
    5,
    7,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 84
    }
   ],
   [
    14,
    6,
    {
     "mode": "flicker"
    }
   ]
  ],
  "objects": {
   "D": {
    "type": "door",
    "to": [
     "hanhlang",
     "D"
    ],
    "label": "Ra hành lang"
   }
  }
 },
 "hanhlang3": {
  "name": "Hành lang tầng 3",
  "tiles": [
   "###################################",
   "##ww######ww#######ww#######ww#####",
   "######A########M########B##########",
   "#//.................7.........x...#",
   "#D/S....5..........~...........4..#",
   "#//.........6...............p.....#",
   "#//......~............3...........#",
   "#.................................#",
   "#...p......o..........~.....o.....#",
   "#....o.......p......o.........o...#",
   "#_________________________________#",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^"
  ],
  "grow": [6, 3],
  "floorsBelow": 2,
  "floor": "tile",
  "floor2": "wood",
  "wall": "hall",
  "dark": 0.94,
  "lights": [
   [
    6,
    4,
    {
     "mode": "off"
    }
   ],
   [
    17,
    4,
    {
     "mode": "flicker"
    }
   ],
   [
    28,
    4,
    {
     "mode": "off"
    }
   ],
   [
    5,
    8,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 56,
     "a": 0.55
    }
   ],
   [
    19,
    8,
    {
     "mode": "flicker"
    }
   ],
   [
    30,
    9,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "D": {
    "type": "exit",
    "to": [
     "hanhlang",
     "H"
    ],
    "h": 3,
    "under": "/"
   },
   "S": {
    "type": "spawn"
   },
   "M": {
    "type": "door",
    "to": [
     "phongmay",
     "M"
    ],
    "label": "Phòng máy tính"
   },
   "A": {
    "type": "door",
    "locked": true,
    "lockText": "Phòng thí nghiệm hóa. Khóa.",
    "label": "Phòng thí nghiệm"
   },
   "B": {
    "type": "door",
    "locked": true,
    "lockText": "Cửa bị chặn từ bên trong. Có tiếng thở rất khẽ.",
    "label": "Phòng học B.305"
   }
  }
 },
 "phongmay": {
  "name": "Phòng máy tính",
  "tiles": [
   "##########################",
   "##ww#####ww#####ww#####ww#",
   "##########################",
   "#rrr.....qqqq....qqqq....#",
   "#...2.................6..#",
   "#..qqqq....qqqq....qqqq..#",
   "#..h..h....h..h....h..h..#",
   "#........3........7......#",
   "#..qqqq....qqqq.....k....#",
   "#..h..h....h..h.....k....#",
   "#...........1.......4....#",
   "#.%%%..................x.#",
   "#.....5.........8........#",
   "#.........~..............#",
   "#qqqq...........rr...x...#",
   "#############M############"
  ],
  "grow": [12, 2],
  "floor": "tile",
  "wall": "office",
  "dark": 0.82,
  "indoorRain": 0.35,
  "safe": true,
  "lights": [
   [
    6,
    7,
    {
     "mode": "flicker",
     "color": "#a8d8ff"
    }
   ],
   [
    18,
    7,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "M": {
    "type": "door",
    "to": [
     "hanhlang3",
     "M"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "sanh": {
  "name": "Sảnh tầng 1",
  "tiles": [
   "##############################",
   "###ww#####ww####ww#####ww#####",
   "#######nn######L#######nn#####",
   "#///.........................#",
   "#U/S.........................#",
   "#///.........................#",
   "#.........9.........3........#",
   "#.......o............o....6..#",
   "#............................R",
   "#...........kkkkkk...........#",
   "#....4.........~.............#",
   "#.......o............o.......#",
   "#.hh.hh...2.............5....#",
   "#x...........................#",
   "#xx.........7.......8........#",
   "#############GH###############"
  ],
  "floor": "concrete",
  "floor2": "tile",
  "wall": "hall",
  "dark": 0.94,
  "lights": [
   [
    15,
    3,
    {
     "mode": "on",
     "color": "#ffc870",
     "r": 46,
     "a": 0.7
    }
   ],
   [
    8,
    9,
    {
     "mode": "flicker"
    }
   ],
   [
    21,
    9,
    {
     "mode": "flicker"
    }
   ]
  ],
  "objects": {
   "U": {
    "type": "exit",
    "to": [
     "hanhlang",
     "F"
    ],
    "under": "/",
    "h": 3
   },
   "S": {
    "type": "spawn"
   },
   "L": {
    "type": "door",
    "to": [
     "thuvien",
     "L"
    ],
    "label": "Thư viện"
   },
   "R": {
    "type": "door",
    "to": [
     "santruong",
     "R"
    ],
    "label": "Cửa hông ra sân"
   },
   "G": {
    "type": "door",
    "locked": true,
    "lockText": "Cửa kính chính bị xích từ bên ngoài.",
    "label": "Cửa chính"
   },
   "H": {
    "type": "door",
    "locked": true,
    "lockText": "Bên kia lớp kính mờ, những bàn tay đập liên hồi.",
    "label": "Cửa chính"
   },
   "7": {
    "type": "look",
    "label": "Xem",
    "text": "Kính cửa nứt toác. Ngoài sân, mưa trắng xóa và những bóng người lảo đảo."
   }
  }
 },
 "thuvien": {
  "name": "Thư viện",
  "tiles": [
   "##############################",
   "##ww#####ww######ww#####ww####",
   "##############################",
   "#bbbbb..bbbbb..ccc..bbbbb..bb#",
   "#.2........................3.#",
   "#....kkkk.....kkkk.....kkkk..#",
   "#....h..h.....h..h.....h..h..#",
   "#............................#",
   "#bbb...........1.........bbb.#",
   "Q............................#",
   "#....kkkk.....kkkk...........#",
   "#....h..h.....h..h......x....#",
   "#...4.....................5..#",
   "#..%%%..................%%%..#",
   "#.......6.............7......#",
   "###############L##############"
  ],
  "floor": "carpet",
  "wall": "office",
  "dark": 0.8,
  "indoorRain": 0.3,
  "safe": true,
  "lights": [
   [
    8,
    7,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 78
    }
   ],
   [
    21,
    7,
    {
     "mode": "flicker"
    }
   ],
   [
    15,
    12,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 60,
     "a": 0.6
    }
   ]
  ],
  "objects": {
   "L": {
    "type": "door",
    "to": [
     "sanh",
     "L"
    ],
    "label": "Ra sảnh"
   },
   "Q": {
    "type": "door",
    "to": [
     "santruong",
     "Q"
    ],
    "label": "Cửa sau"
   }
  }
 },
 "santruong": {
  "name": "Sân trường",
  "tiles": [
   "############################################",
   "##ww####ww####ww####ww####ww####ww####ww####",
   "#########R##########Q###########N###########",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#",
   "#agggggggaaaaaaaaaaaaaaaaaaaaaaagggggggaaaa#",
   "#agpggggpaaaaa5aaaaaaaaaaaaaaaaagpgggpgaaaa#",
   "#aggggggga.aaaaaaaaaa~aaaaaaaaaagggggggaaaa#",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaa4aaaaaaaaaaaaaaa#",
   "Xaaaaaaa6aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaY",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#",
   "#aagggggaaaaaaaaaaaaaaaaaaaaaaaaaagggggaaaa#",
   "#aagpggpaaaaaaaaaaa3aaaaaaaaaaaaaagpggpaaaa#",
   "#aagggggaaaaaaaaaaaaaaaaaaaaaaaaaagggggaaaa#",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#",
   "#aaaaaaaaaaaaaaaaaaa1aaaaaaaaaaaaaaaaaaaaaa#",
   "#fffffffffffffffffaaGaaffffffffffffffffffff#",
   "#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#",
   "############################################"
  ],
  "floor": "asphalt",
  "wall": "brick",
  "dark": 0.9,
  "indoorRain": 1.0,
  "weather": "rain",
  "outdoor": true,
  "lights": [
   [
    12,
    9,
    {
     "mode": "flicker",
     "color": "#ffd8a0",
     "r": 60
    }
   ],
   [
    31,
    9,
    {
     "mode": "on",
     "color": "#ffd8a0",
     "r": 60,
     "a": 0.6
    }
   ],
   [
    21,
    16,
    {
     "mode": "on",
     "color": "#e8f0ff",
     "r": 70,
     "a": 0.7
    }
   ]
  ],
  "objects": {
   "R": {
    "type": "door",
    "to": [
     "sanh",
     "R"
    ],
    "label": "Cửa hông vào sảnh"
   },
   "Q": {
    "type": "door",
    "to": [
     "thuvien",
     "Q"
    ],
    "label": "Cửa sau thư viện"
   },
   "N": {
    "type": "door",
    "to": [
     "nhathidau",
     "N"
    ],
    "label": "Nhà thi đấu"
   },
   "X": {
    "type": "door",
    "to": [
     "nhaxe",
     "X"
    ],
    "label": "Nhà xe"
   },
   "Y": {
    "type": "door",
    "locked": true,
    "lockText": "Cổng sắt dẫn ra khu ký túc xá. Bị xích lại.",
    "label": "Cổng ký túc xá"
   },
   "G": {
    "type": "spawn"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "nhathidau": {
  "name": "Nhà thi đấu",
  "tiles": [
   "####################################",
   "##ww#####ww#####ww#####ww#####ww####",
   "####################################",
   "#eeeeeeeeeeeeeeeeeeeeeeee.....kkkk.#",
   "#eeeeeeeeeeeeeeeeeeeeeeee.........v#",
   "#....2........................6...v#",
   "#.-------------------------........#",
   "#.-.....................-...4.x....#",
   "#.-..........1......8...-..........#",
   "#.-.........7...........-...kkk....#",
   "#.-------------------------........#",
   "#.........3........................#",
   "#..xx.............5...........xx...#",
   "##################N#################"
  ],
  "floor": "gym",
  "wall": "gym",
  "dark": 0.88,
  "indoorRain": 0.7,
  "lights": [
   [
    8,
    8,
    {
     "mode": "flicker",
     "color": "#fff0d0",
     "r": 80
    }
   ],
   [
    24,
    8,
    {
     "mode": "off"
    }
   ],
   [
    31,
    4,
    {
     "mode": "on",
     "color": "#ffd890",
     "r": 50,
     "a": 0.6
    }
   ]
  ],
  "objects": {
   "N": {
    "type": "door",
    "to": [
     "santruong",
     "N"
    ],
    "label": "Ra sân trường"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "nhaxe": {
  "name": "Nhà xe",
  "tiles": [
   "##############################",
   "##############################",
   "##############################",
   "#;;;;;;;;;;;;;.......;;;;;;;;#",
   "#.......2...............5....#",
   "#..iiiii.........iii.........#",
   "#...6.................3......#",
   "#;;;;;;;;;;;.........;;;;;;;;#",
   "#.............4..............#",
   "#.......1....................X",
   "#;;;;;;;;;;;....;;;;;;;;;;;;;#",
   "#............................#",
   "#..xx.....~.......%%%.....c..#",
   "##############################"
  ],
  "grow": [10, 2],
  "floor": "concrete",
  "wall": "brick",
  "dark": 0.92,
  "indoorRain": 0.9,
  "lights": [
   [
    8,
    6,
    {
     "mode": "flicker",
     "color": "#e8f0ff"
    }
   ],
   [
    22,
    6,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "X": {
    "type": "door",
    "to": [
     "santruong",
     "X"
    ],
    "label": "Ra sân trường"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_tn": {
  "name": "Phòng thí nghiệm B3",
  "tiles": [
   "########################",
   "########################",
   "####A###################",
   "#cc.......yyyy.......cc#",
   "#...2...............6..#",
   "#..jj..........jj......#",
   "#.....1.........3......#",
   "#..yyy.............yyy.#",
   "#.........4............#",
   "#..jj..........jj..x...#",
   "#.....5................#",
   "#......................#",
   "#..zz.......~.....yyy..#",
   "#cc......**...........c#",
   "########################"
  ],
  "grow": [10, 3],
  "floor": "lab",
  "wall": "lab",
  "dark": 0.8,
  "indoorRain": 0,
  "drone": 1,
  "lights": [
   [
    6,
    5,
    {
     "mode": "on",
     "color": "#d8f4ff",
     "r": 70
    }
   ],
   [
    17,
    5,
    {
     "mode": "flicker",
     "color": "#d8f4ff"
    }
   ],
   [
    11,
    9,
    {
     "mode": "on",
     "color": "#d8f4ff",
     "r": 60,
     "a": 0.6
    }
   ],
   [
    12,
    13,
    {
     "mode": "flicker",
     "color": "#d8f4ff",
     "r": 56
    }
   ]
  ],
  "objects": {
   "A": {
    "type": "door",
    "to": [
     "ham_hl",
     "A"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_hl": {
  "name": "Hành lang B3",
  "tiles": [
   "##############################################",
   "##############################################",
   "####A#######H#######K########P#######D########",
   "#//.............5.............6............./#",
   "#S/...........................~............./E",
   "#//.......2........%%%..3...........4......./#",
   "#//......c.........x%%...............c....../#",
   "#..................%%%.......................#",
   "#....j.......o.....%%%..~.....o.........**...#",
   "#..x.....o.........%%%........o.....c....o...#",
   "#____________________________________________#",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
   "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^"
  ],
  "grow": [6, 3],
  "overlook": "pit",
  "floorsBelow": 3,
  "floor": "lab",
  "floor2": "concrete",
  "wall": "lab",
  "dark": 0.86,
  "indoorRain": 0,
  "drone": 1,
  "lights": [
   [
    8,
    4,
    {
     "mode": "on",
     "color": "#d8f4ff"
    }
   ],
   [
    20,
    4,
    {
     "mode": "flicker",
     "color": "#d8f4ff"
    }
   ],
   [
    33,
    4,
    {
     "mode": "on",
     "color": "#ff8080",
     "r": 50,
     "a": 0.6
    }
   ],
   [
    41,
    4,
    {
     "mode": "flicker",
     "color": "#d8f4ff"
    }
   ],
   [
    7,
    8,
    {
     "mode": "on",
     "color": "#d8f4ff",
     "r": 60
    }
   ],
   [
    22,
    8,
    {
     "mode": "flicker",
     "color": "#d8f4ff"
    }
   ],
   [
    37,
    8,
    {
     "mode": "on",
     "color": "#ff8080",
     "r": 50,
     "a": 0.55
    }
   ]
  ],
  "objects": {
   "A": {
    "type": "door",
    "to": [
     "ham_tn",
     "A"
    ],
    "label": "Phòng thí nghiệm"
   },
   "H": {
    "type": "door",
    "to": [
     "ham_hs",
     "H"
    ],
    "label": "Phòng hồ sơ"
   },
   "K": {
    "type": "door",
    "to": [
     "ham_db",
     "K"
    ],
    "label": "Phòng đông lạnh"
   },
   "P": {
    "type": "door",
    "to": [
     "phongdien",
     "P"
    ],
    "label": "Phòng điện"
   },
   "D": {
    "type": "door",
    "to": [
     "ham_bai",
     "D"
    ],
    "label": "Bãi xe ngầm"
   },
   "S": {
    "type": "exit",
    "to": [
     "santhuong",
     "S"
    ],
    "h": 3,
    "under": "/"
   },
   "E": {
    "type": "door",
    "locked": true,
    "lockText": "Cửa thép dẫn xuống cống ngầm. Phải đi vòng qua bãi xe.",
    "label": "Cửa thép"
   }
  }
 },
 "ham_hs": {
  "name": "Phòng hồ sơ",
  "tiles": [
   "##################",
   "##################",
   "#######H##########",
   "#cccc....cccc..cc#",
   "#.....2..........#",
   "#..kkk......cc...#",
   "#.............3..#",
   "#cc....1.....kkk.#",
   "#...4............#",
   "#................#",
   "#..cc....~....kk.#",
   "#.........x......#",
   "#bb.....cccc...bb#",
   "##################"
  ],
  "grow": [8, 4],
  "floor": "lab",
  "wall": "lab",
  "dark": 0.84,
  "indoorRain": 0,
  "safe": true,
  "lights": [
   [
    8,
    5,
    {
     "mode": "flicker",
     "color": "#e8f4ff",
     "r": 64
    }
   ],
   [
    8,
    11,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "H": {
    "type": "door",
    "to": [
     "ham_hl",
     "H"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_db": {
  "name": "Phòng đông lạnh",
  "tiles": [
   "##########################",
   "##########################",
   "#######K##################",
   "#z.z.z.z.z.....z.z.z.z.z.#",
   "#........................#",
   "#.....2.............3....#",
   "#...........1............#",
   "#........................#",
   "#...........4............#",
   "#z.z.z.z.....T.....z.z.z.#",
   "#..5.....................#",
   "#........................#",
   "#...jj.......~.....jj....#",
   "#z.z.z..........z.z.z.z..#",
   "##########################"
  ],
  "grow": [10, 3],
  "floor": "lab",
  "wall": "lab",
  "dark": 0.82,
  "indoorRain": 0,
  "drone": 1,
  "lights": [
   [
    6,
    6,
    {
     "mode": "on",
     "color": "#a8f0ff",
     "r": 70
    }
   ],
   [
    19,
    6,
    {
     "mode": "on",
     "color": "#a8f0ff",
     "r": 70
    }
   ],
   [
    12,
    12,
    {
     "mode": "flicker",
     "color": "#a8f0ff",
     "r": 60
    }
   ]
  ],
  "objects": {
   "K": {
    "type": "door",
    "to": [
     "ham_hl",
     "K"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "phongdien": {
  "name": "Phòng điện",
  "tiles": [
   "##################",
   "##################",
   "#####P############",
   "#rrrr...2..rrrr..#",
   "#................#",
   "#..1.........x...#",
   "#.............3..#",
   "#rr..........rrr.#",
   "#................#",
   "#..rr.....~......#",
   "#.........x...rr.#",
   "#....%%..........#",
   "#rrrr.....rrrr...#",
   "##################"
  ],
  "grow": [7, 5],
  "floor": "concrete",
  "wall": "storage",
  "dark": 0.88,
  "indoorRain": 0,
  "drone": 1,
  "lights": [
   [
    8,
    5,
    {
     "mode": "flicker",
     "color": "#ffb060",
     "r": 60
    }
   ],
   [
    8,
    11,
    {
     "mode": "on",
     "color": "#ff6040",
     "r": 48,
     "a": 0.5
    }
   ]
  ],
  "objects": {
   "P": {
    "type": "door",
    "to": [
     "ham_hl",
     "P"
    ],
    "label": "Ra hành lang"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_bai": {
  "name": "Bãi xe ngầm",
  "tiles": [
   "####################################",
   "####################################",
   "##########D#########################",
   "#.............2....................#",
   "#..iiiii...........................#",
   "#..........1....................///#",
   "#.......4.......................//R#",
   "#..xx.......................x...///#",
   "#.....5.............3..............#",
   "#####################C##############"
  ],
  "floor": "concrete",
  "wall": "storage",
  "dark": 0.9,
  "indoorRain": 0.2,
  "drone": 1,
  "lights": [
   [
    8,
    5,
    {
     "mode": "flicker",
     "color": "#ffd8a0"
    }
   ],
   [
    24,
    5,
    {
     "mode": "off"
    }
   ]
  ],
  "objects": {
   "D": {
    "type": "door",
    "to": [
     "ham_hl",
     "D"
    ],
    "label": "Vào hành lang B3"
   },
   "C": {
    "type": "door",
    "to": [
     "ham_cong",
     "C"
    ],
    "label": "Xuống cống ngầm"
   },
   "R": {
    "type": "spawn"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_cong": {
  "name": "Cống ngầm",
  "tiles": [
   "####################################",
   "####################################",
   "#################C##################",
   "#..................................#",
   "#..rr.....................rr.......#",
   "#.......2...................3......#",
   "#..............1...................#",
   "#.....5.......................6....#",
   "#....~.........................~...#",
   "#................4.................#",
   "#..........////////////............#",
   "###########G########################"
  ],
  "floor": "concrete",
  "wall": "storage",
  "dark": 0.9,
  "indoorRain": 0.3,
  "drone": 1,
  "lights": [
   [
    8,
    5,
    {
     "mode": "on",
     "color": "#ff8060",
     "r": 70,
     "a": 0.7
    }
   ],
   [
    26,
    5,
    {
     "mode": "on",
     "color": "#ff8060",
     "r": 70,
     "a": 0.7
    }
   ],
   [
    17,
    9,
    {
     "mode": "flicker",
     "color": "#ffd8a0"
    }
   ]
  ],
  "objects": {
   "C": {
    "type": "door",
    "to": [
     "ham_bai",
     "C"
    ],
    "label": "Lên bãi xe"
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "santhuong": {
  "name": "Sân thượng",
  "tiles": [
   "##################################",
   "##################################",
   "###########P######################",
   "#////....................xx.....T#",
   "#S//.............................#",
   "#////.......~....................#",
   "#.........................2......#",
   "#..........1.....................#",
   "#.....3...................%%%....#",
   "#................................#",
   "#ffffffffffffffffffffffffffffffff#",
   "##################################"
  ],
  "floor": "concrete",
  "wall": "brick",
  "dark": 0.9,
  "indoorRain": 1.0,
  "weather": "rain",
  "outdoor": true,
  "lights": [
   [
    16,
    6,
    {
     "mode": "flicker",
     "color": "#e8f0ff",
     "r": 70
    }
   ]
  ],
  "objects": {
   "S": {
    "type": "spawn"
   },
   "P": {
    "type": "door",
    "label": "Phòng phát thanh",
    "locked": true,
    "lockText": "Cửa phòng phát thanh."
   },
   "1": {
    "type": "spawn"
   }
  }
 },
 "ham_b2": {
  "name": "Hành lang B2 — Trạm gác",
  "tiles": [
   "##################################",
   "##################################",
   "######Q###################w#######",
   "#//.......................c....ll#",
   "#X/.........2...................l#",
   "#//...........5........6.....q..k#",
   "#//....x.....kkk.....7.......qq.k#",
   "#//....x.........3...........4..k#",
   "#//......................o.......#",
   "#................................#",
   "#....kkk.......o.........x.......#",
   "#.........~..........%%%.....**..#",
   "#..xx..............~.............#",
   "#rr.....cc.....x.......rr....o...#",
   "##################################"
  ],
  "grow": [8, 5],
  "floor": "concrete",
  "wall": "storage",
  "dark": 0.88,
  "indoorRain": 0,
  "drone": 1,
  "lights": [
   [
    9,
    4,
    {
     "mode": "flicker",
     "color": "#d8f4ff"
    }
   ],
   [
    22,
    5,
    {
     "mode": "on",
     "color": "#ff8080",
     "r": 60,
     "a": 0.55
    }
   ],
   [
    30,
    5,
    {
     "mode": "on",
     "color": "#d8f4ff"
    }
   ],
   [
    6,
    11,
    {
     "mode": "on",
     "color": "#e8f0ff",
     "r": 56,
     "a": 0.6
    }
   ],
   [
    24,
    12,
    {
     "mode": "flicker",
     "color": "#ffd8a0"
    }
   ]
  ],
  "objects": {
   "X": {
    "type": "exit",
    "to": [
     "ham_hl",
     "S"
    ],
    "h": 3,
    "under": "/",
    "label": "Xuống B3"
   },
   "Q": {
    "type": "door",
    "to": [
     "kho_qk",
     "Q"
    ],
    "label": "Kho quân khí"
   }
  }
 },
 "kho_qk": {
  "name": "Kho quân khí B2",
  "tiles": [
   "##############################",
   "##############################",
   "#########################Q####",
   "#..rrrr...rrrr...rrrr........#",
   "#............................#",
   "#7..2......3......4......x...#",
   "T............................#",
   "#.....%%%.........o......%%%.#",
   "#............................#",
   "#....xx..........1.......6..k#",
   "#........................qq.k#",
   "#..rrrr...rrrr...rrrr.....5..#",
   "#............................#",
   "##############################"
  ],
  "floor": "concrete",
  "wall": "storage",
  "dark": 0.8,
  "indoorRain": 0,
  "drone": 1,
  "lights": [[5, 4, {"mode": "on", "color": "#e8f0ff"}], [12, 4, {"mode": "on", "color": "#e8f0ff"}], [19, 4, {"mode": "flicker", "color": "#e8f0ff"}], [6, 11, {"mode": "on", "color": "#e8f0ff"}], [16, 8, {"mode": "flicker", "color": "#e8f0ff"}], [22, 11, {"mode": "on", "color": "#e8f0ff"}], [26, 9, {"mode": "on", "color": "#ff8080", "r": 55, "a": 0.6}], [2, 6, {"mode": "on", "color": "#ffd28a", "r": 50, "a": 0.5}]],
  "objects": {
   "Q": {
    "type": "door",
    "to": [
     "ham_b2",
     "Q"
    ],
    "label": "Ra hành lang B2"
   },
   "T": {
    "type": "door",
    "label": "Thang máy hàng",
    "locked": true,
    "lockText": "Cửa thang máy hàng. Đóng kín."
   },
   "1": {
    "type": "spawn"
   }
  }
 }
};

/** Lấy 1 phòng (bản sao) + ghi đè. extra.objects gộp với cửa mặc định; extra.tiles thay bản vẽ. */
export function room(id, extra = {}) {
  const base = ROOMS[id];
  if (!base) throw new Error(`Không có phòng ${id}`);
  const r = JSON.parse(JSON.stringify(base));
  const { objects, ...rest } = extra;
  Object.assign(r, rest);
  r.objects = { ...r.objects, ...(objects ?? {}) };
  for (const k of Object.keys(r.objects)) if (r.objects[k] === null) delete r.objects[k];
  return r;
}
/** Phòng ban ngày (ký ức / trước khi có chuyện): sáng, không đèn pin */
export function dayRoom(id, extra = {}) {
  return room(id, { dark: 0.2, day: true, noTorch: true, rain: false, indoorRain: 0.15, drone: 0, lights: (ROOMS[id].lights ?? []).map(([c, r, o]) => [c, r, { ...o, mode: "on", color: "#fff4d8", a: 0.5 }]), ...extra });
}
