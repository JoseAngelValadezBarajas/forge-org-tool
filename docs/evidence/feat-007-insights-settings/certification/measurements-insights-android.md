# FEAT-006/007 insights-android

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 24, 79, ·, 34 | 24, 79, 277.7, 34 | 0, 0, ·, 0 | ok |
| Stats | 24, ·, 342, · | 24, 194, 342, 82 | 0, ·, 0, · | ok |
| Completadas | 24, ·, 166, 82 | 24, 194, 166, 82 | 0, ·, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 28/600 ls normal | Inter 28px/600 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).