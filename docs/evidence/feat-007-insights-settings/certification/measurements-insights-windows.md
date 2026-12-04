# FEAT-006/007 insights-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 300.8, 36 | 0, 0, ·, 0 | ok |
| Stats | 273, 191, 799, · | 273, 192, 799, 82 | 0, 1, 0, · | ok |
| Completadas | 273, 191, 192, 82 | 273, 192, 192.3, 82 | 0, 1, 0.3, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).