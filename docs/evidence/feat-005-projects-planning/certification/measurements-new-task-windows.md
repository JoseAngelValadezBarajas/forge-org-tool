# Figma 394:349 · new-task windows

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| Heading | 273, 68, ·, 36 | 273, 68, 161, 36 | 0, 0, ·, 0 | ok |
| Title | 288, 175, 771, 42 | 288, 175, 771, 42 | 0, 0, 0, 0 | ok |
| Notes (optional) | 288, 245, 771, 42 | 288, 245, 771, 42 | 0, 0, 0, 0 | ok |
| Project | 288, 315, 379, 40 | 288, 315, 379.5, 40 | 0, 0, 0.5, 0 | ok |
| Date | 679, 315, 379, 40 | 679.5, 315, 379.5, 40 | 0.5, 0, 0.5, 0 | ok |
| Capture task | ·, 368, ·, 36 | 959.9, 368, 99.1, 36 | ·, 0, ·, 0 | ok |
| Editor | 273, 142, 799, 280 | 273, 142, 799, 280 | 0, 0, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| Heading | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |
| Title | Inter 11/500 ls normal | Inter 11px/500 lh 12.9998px ls normal | ok |
| Title value | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |
| Notes (optional) | Inter 11/500 ls normal | Inter 11px/500 lh 12.9998px ls normal | ok |
| Notes (optional) value | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |
| Project | Inter 11/500 ls normal | Inter 11px/500 lh 12.9998px ls normal | ok |
| Project value | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |
| Date | Inter 11/500 ls normal | Inter 11px/500 lh 12.9998px ls normal | ok |
| Date value | Inter 13/400 ls normal | Inter 13px/400 lh normal ls normal | ok |

Loaded fonts: `{"faces":["Inter 400 (normal)","Inter 500 (normal)","Inter 600 (normal)","Inter 700 (normal)"],"used":["Inter 400","Inter 500","Inter 600","Inter 700"]}`