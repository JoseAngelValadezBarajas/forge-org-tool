# FEAT-005 overview-android

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 24, 79, ·, 34 | 24, 79, 310, 33.6 | 0, 0, ·, -0.4 | ok |
| Active Epic list heading | 24, 192, ·, 25 | 24, 191.6, 342, 25 | 0, -0.4, ·, 0 | ok |
| First Epic row | 24, 229, ·, 62 | 24, 228.6, 342, 62 | 0, -0.4, ·, 0 | ok |
| Milestone heading | 24, 464, ·, 25 | 24, 463.6, 342, 25 | 0, -0.4, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 28/600 ls normal | Inter 28px/600 lh 33.6px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).