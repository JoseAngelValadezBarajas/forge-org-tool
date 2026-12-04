# FEAT-006/007 work-item-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 799, 36 | 0, 0, ·, 0 | ok |
| Status select | 273, 275, 190, 36 | 273, 275, 190, 36 | 0, 0, 0, 0 | ok |
| Criterion label | 301, ·, ·, 16 | 301, 388, 725, 16 | 0, ·, ·, 0 | ok |
| Criterion mark target | ·, ·, 44, 44 | 260, 374, 44, 44 | ·, ·, 0, 0 | ok |
| Primary action | 273, 595, 799, 36 | 273, 595, 799, 36 | 0, 0, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |
| Criterion label | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).