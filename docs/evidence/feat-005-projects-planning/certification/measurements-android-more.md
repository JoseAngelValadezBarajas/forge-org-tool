# Android More (395:2048) measured against the frame

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| title | 24, 79, ·, · | 24, 79, 342, 34 | 0, 0, ·, · | ok |
| WORKSPACE label | 24, 146, 342, 24 | 24, 146, 342, 24 | 0, 0, 0, 0 | ok |
| row 1 | 24, 182, 342, 53 | 24, 182, 342, 53 | 0, 0, 0, 0 | ok |
| row 2 | 24, 247, 342, 53 | 24, 247, 342, 53 | 0, 0, 0, 0 | ok |
| row 3 | 24, 312, 342, 53 | 24, 312, 342, 53 | 0, 0, 0, 0 | ok |
| row 1 chevron | 350, 200.5, 16, 16 | 350, 200.5, 16, 16 | 0, 0, 0, 0 | ok |
| row 3 chevron | 350, 330.5, 16, 16 | 350, 330.5, 16, 16 | 0, 0, 0, 0 | ok |
| STORAGE label | 24, 390, 342, 24 | 24, 391, 342, 24 | 0, 1, 0, 0 | ok |
| provider row | 24, 426, 342, 40 | 24, 427, 342, 40 | 0, 1, 0, 0 | ok |
| provider icon | 24, 437, 18, 18 | 24, 438, 18, 18 | 0, 1, 0, 0 | ok |
| tag | ·, 434, ·, 24 | 321.7, 435, 44.3, 24 | ·, 1, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| title | Inter 28/600 ls normal | Inter 28px/600 lh normal ls normal | ok |
| row title | Inter 13/500 ls normal | Inter 13px/500 lh normal ls normal | ok |
| row detail | Inter 11/400 ls normal | Inter 11px/400 lh normal ls normal | ok |
| provider | Inter 13/500 ls normal | Inter 13px/500 lh normal ls normal | ok |

