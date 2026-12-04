# FEAT-005 projects-android

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 24, 79, ·, 34 | 24, 79, 342, 33.6 | 0, 0, ·, -0.4 | ok |
| Project controls | 24, 146, 342, 36 | 24, 145.3, 342, 36 | 0, -0.7, 0, 0 | ok |
| Projects lead card | 24, 194, 342, 100 | 24, 193.3, 342, 100 | 0, -0.7, 0, 0 | ok |
| Project progress track | 37, 270.5, 270, 5 | 36, 270.5, 270, 5 | -1, 0, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 28/600 ls normal | Inter 28px/600 lh 33.6px ls normal | ok |

Loaded fonts: Inter 400 (normal), Inter 500 (normal), Inter 600 (normal), Inter 700 (normal).