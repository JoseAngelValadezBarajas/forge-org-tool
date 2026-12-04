# FEAT-005 projects-windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 799, 36 | 0, 0, ·, 0 | ok |
| Project controls | 273, 142, 799, 38 | 273, 142, 799, 38 | 0, 0, 0, 0 | ok |
| Projects lead card | 273, 196, 392, 100 | 273, 196, 392.5, 100 | 0, 0, 0.5, 0 | ok |
| Project progress track | 286, 272.5, 320, 5 | 285, 271.5, 320.5, 5 | -1, -1, 0.5, 0 | ok |
| Recent heading | 273, 445, ·, 25 | 273, 445, 799, 25 | 0, 0, ·, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh 36px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).