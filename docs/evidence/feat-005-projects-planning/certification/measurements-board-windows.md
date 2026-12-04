# FEAT-005 board-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 249, 68, ·, 36 | 249, 68, 847, 36 | 0, 0, ·, 0 | ok |
| Board | 249, 194, 847, 262 | 249, 194, 847, 262 | 0, 0, 0, 0 | ok |
| First In Progress card | 591, 228, 163, 88 | 591, 228, 163, 88 | 0, 0, 0, 0 | ok |
| Work item action | ·, 142, ·, 36 | 1000.7, 142, 95.3, 36 | ·, 0, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh 36px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).