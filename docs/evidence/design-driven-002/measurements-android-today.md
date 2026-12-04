# Android Today (390:180) measured against the frame

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| header | 0, 0, 390, 59 | 0, 0, 390, 59 | 0, 0, 0, 0 | ok |
| FORGE mark | 24, 13, 32, 32 | 24, 13, 32, 32 | 0, 0, 0, 0 | ok |
| workspace circle | 336, 14, 30, 30 | 336, 14, 30, 30 | 0, 0, 0, 0 | ok |
| title | 24, 81, ·, · | 24, 81, 128.1, 34 | 0, 0, ·, · | ok |
| capture | 24, 152, 342, 48 | 24, 152, 342, 48 | 0, 0, 0, 0 | ok |
| capture plus | 40, 167, 18, 18 | 40, 167, 18, 18 | 0, 0, 0, 0 | ok |
| section 1 | 24, 216, 342, 152 | 24, 216, 342, 152 | 0, 0, 0, 0 | ok |
| section 2 | 24, 384, 342, 169 | 24, 384, 342, 169 | 0, 0, 0, 0 | ok |
| row 1 | 24, 242, 342, 62 | 24, 242, 342, 62 | 0, 0, 0, 0 | ok |
| row 1 touch target | 24, 251, 44, 44 | 24, 251, 44, 44 | 0, 0, 0, 0 | ok |
| row 1 circle | 36, 263, 20, 20 | 36, 263, 20, 20 | 0, 0, 0, 0 | ok |
| row 1 title | 80, ·, ·, · | 80, 255, 244, 17 | 0, ·, ·, · | ok |
| row 2 | 24, 306, 342, 62 | 24, 306, 342, 62 | 0, 0, 0, 0 | ok |
| row 2 touch target | 24, 315, 44, 44 | 24, 315, 44, 44 | 0, 0, 0, 0 | ok |
| row 2 circle | 36, 327, 20, 20 | 36, 327, 20, 20 | 0, 0, 0, 0 | ok |
| row 2 title | 80, ·, ·, · | 80, 319, 244, 17 | 0, ·, ·, · | ok |
| row 3 | 24, 427, 342, 62 | 24, 427, 342, 62 | 0, 0, 0, 0 | ok |
| row 3 touch target | 24, 436, 44, 44 | 24, 436, 44, 44 | 0, 0, 0, 0 | ok |
| row 3 circle | 36, 448, 20, 20 | 36, 448, 20, 20 | 0, 0, 0, 0 | ok |
| row 3 title | 80, ·, ·, · | 80, 440, 244, 17 | 0, ·, ·, · | ok |
| row 4 | 24, 491, 342, 62 | 24, 491, 342, 62 | 0, 0, 0, 0 | ok |
| row 4 touch target | 24, 500, 44, 44 | 24, 500, 44, 44 | 0, 0, 0, 0 | ok |
| row 4 circle | 36, 512, 20, 20 | 36, 512, 20, 20 | 0, 0, 0, 0 | ok |
| row 4 title | 80, ·, ·, · | 80, 504, 244, 17 | 0, ·, ·, · | ok |
| progress | 24, 569, 342, 37 | 24, 569, 342, 37 | 0, 0, 0, 0 | ok |
| FAB | 318, 661, 48, 48 | 318, 661, 48, 48 | 0, 0, 0, 0 | ok |
| FAB plus | 331, 674, 22, 22 | 331, 674, 22, 22 | 0, 0, 0, 0 | ok |
| bottom bar | 0, 723, 390, 71 | 0, 723, 390, 71 | 0, 0, 0, 0 | ok |
| bar Today | 20, 731, 70, 56 | 20, 731, 70, 56 | 0, 0, 0, 0 | ok |
| bar Today icon | 45, 740, 20, 20 | 45, 739.8, 20, 20 | 0, -0.2, 0, 0 | ok |
| bar Inbox | 90, 731, 70, 56 | 90, 731, 70, 56 | 0, 0, 0, 0 | ok |
| bar Inbox icon | 115, 740, 20, 20 | 115, 739.8, 20, 20 | 0, -0.2, 0, 0 | ok |
| bar Upcoming | 160, 731, 70, 56 | 160, 731, 70, 56 | 0, 0, 0, 0 | ok |
| bar Upcoming icon | 185, 740, 20, 20 | 185, 739.8, 20, 20 | 0, -0.2, 0, 0 | ok |
| bar Projects | 230, 731, 70, 56 | 230, 731, 70, 56 | 0, 0, 0, 0 | ok |
| bar Projects icon | 255, 740, 20, 20 | 255, 739.8, 20, 20 | 0, -0.2, 0, 0 | ok |
| bar More | 300, 731, 70, 56 | 300, 731, 70, 56 | 0, 0, 0, 0 | ok |
| bar More icon | 325, 740, 20, 20 | 325, 739.8, 20, 20 | 0, -0.2, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| title | Inter 28/600 ls normal | Inter 28px/600 lh normal ls normal | ok |
| task title | Inter 14/500 ls normal | Inter 14px/500 lh normal ls normal | ok |
| bar label | Inter 10/500 ls normal | Inter 10px/500 lh 12.5px ls normal | ok |
| progress text | Inter 11/400 ls normal | Inter 11px/400 lh normal ls normal | ok |

Fonts loaded (document.fonts): Inter 400 (normal); Inter 500 (normal); Inter 600 (normal); Inter 700 (normal)
