# FEAT-005 overview-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 767, 36 | 0, 0, ·, 0 | ok |
| Active Epic list heading | 273, 194, ·, 25 | 273, 194, 799, 25 | 0, 0, ·, 0 | ok |
| First Epic row | 273, 235, ·, 60 | 273, 235, 799, 60 | 0, 0, ·, 0 | ok |
| Milestone heading | 273, 480, ·, 25 | 273, 480, 799, 25 | 0, 0, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh 36px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).