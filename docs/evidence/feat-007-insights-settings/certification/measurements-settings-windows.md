# FEAT-006/007 settings-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 799, 36 | 0, 0, ·, 0 | ok |
| First row | 273, ·, 799, 53 | 273, 177, 799, 53 | 0, ·, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).