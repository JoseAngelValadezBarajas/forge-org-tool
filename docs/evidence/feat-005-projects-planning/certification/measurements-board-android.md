# FEAT-005 board-android

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 24, 79, ·, 34 | 24, 79, 302, 33.6 | 0, 0, ·, -0.4 | ok |
| Board | 24, 194, 342, 262 | 24, 193.6, 342, 262 | 0, -0.4, 0, 0 | ok |
| First In Progress card | 24, 228, 342, 88 | 24, 227.6, 342, 88 | 0, -0.4, 0, 0 | ok |
| Work item action | ·, 525, ·, 36 | 24, 524.6, 342, 36 | ·, -0.4, ·, 0 | ok |
| Column selector | 24, 146, 342, 36 | 24, 145.6, 342, 36 | 0, -0.4, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 28/600 ls normal | Inter 28px/600 lh 33.6px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).