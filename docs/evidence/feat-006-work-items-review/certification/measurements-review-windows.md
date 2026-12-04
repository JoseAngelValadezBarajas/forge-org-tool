# FEAT-006/007 review-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 234.5, 36 | 0, 0, ·, 0 | ok |
| First card | 273, 230, 799, 126 | 273, 231, 799, 126 | 0, 1, 0, 0 | ok |
| Second card | 273, 371, 799, 126 | 273, 372, 799, 126 | 0, 1, 0, 0 | ok |
| Filters | ·, ·, ·, 36 | 1010.5, 141, 61.5, 36 | ·, ·, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).