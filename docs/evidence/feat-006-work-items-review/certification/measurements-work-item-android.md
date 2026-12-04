# FEAT-006/007 work-item-android

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 24, 79, ·, 34 | 24, 79, 342, 34 | 0, 0, ·, 0 | ok |
| Status select | 24, ·, 166, 36 | 24, 282, 166, 36 | 0, ·, 0, 0 | ok |
| Criterion label | 52, ·, ·, 16 | 52, 456, 268, 16 | 0, ·, ·, 0 | ok |
| Criterion mark target | ·, ·, 44, 44 | 11, 442, 44, 44 | ·, ·, 0, 0 | ok |
| Primary action | 24, ·, 342, 44 | 24, 651, 342, 44 | 0, ·, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 28/600 ls normal | Inter 28px/600 lh normal ls normal | ok |
| Criterion label | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).