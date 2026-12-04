# Windows Today (390:23) measured against the frame

Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.

| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |
| --- | --- | --- | --- | --- |
| sidebar | 0, 0, 224, 684 | 0, 0, 224, 684 | 0, 0, 0, 0 | ok |
| FORGE mark | 14, 23, 32, 32 | 14, 23, 32, 32 | 0, 0, 0, 0 | ok |
| nav Today | 14, 90, 196, 37 | 14, 90, 196, 37 | 0, 0, 0, 0 | ok |
| nav Today icon | 24, 100, 16, 16 | 24, 100.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| nav Inbox | 14, 134, 196, 37 | 14, 134, 196, 37 | 0, 0, 0, 0 | ok |
| nav Inbox icon | 24, 144, 16, 16 | 24, 144.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| nav Upcoming | 14, 178, 196, 37 | 14, 178, 196, 37 | 0, 0, 0, 0 | ok |
| nav Upcoming icon | 24, 188, 16, 16 | 24, 188.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| nav Projects | 14, 222, 196, 37 | 14, 222, 196, 37 | 0, 0, 0, 0 | ok |
| nav Projects icon | 24, 232, 16, 16 | 24, 232.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| nav Review | 14, 266, 196, 37 | 14, 266, 196, 37 | 0, 0, 0, 0 | ok |
| nav Review icon | 24, 276, 16, 16 | 24, 276.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| nav Insights | 14, 310, 196, 37 | 14, 310, 196, 37 | 0, 0, 0, 0 | ok |
| nav Insights icon | 24, 320, 16, 16 | 24, 320.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| project 1 | 14, 391, 196, 32 | 14, 391, 196, 32 | 0, 0, 0, 0 | ok |
| project 1 icon | 24, 400, 14, 14 | 24, 400, 14, 14 | 0, 0, 0, 0 | ok |
| project 2 | 14, 430, 196, 32 | 14, 430, 196, 32 | 0, 0, 0, 0 | ok |
| project 2 icon | 24, 439, 14, 14 | 24, 439, 14, 14 | 0, 0, 0, 0 | ok |
| project 3 | 14, 469, 196, 32 | 14, 469, 196, 32 | 0, 0, 0, 0 | ok |
| project 3 icon | 24, 478, 14, 14 | 24, 478, 14, 14 | 0, 0, 0, 0 | ok |
| project 4 | 14, 508, 196, 32 | 14, 508, 196, 32 | 0, 0, 0, 0 | ok |
| project 4 icon | 24, 517, 14, 14 | 24, 517, 14, 14 | 0, 0, 0, 0 | ok |
| Settings | 14, 627, 196, 37 | 14, 627, 196, 37 | 0, 0, 0, 0 | ok |
| Settings icon | 24, 637, 16, 16 | 24, 637.5, 16, 16 | 0, 0.5, 0, 0 | ok |
| top tools | 225, 20, 895, 32 | 225, 20, 895, 32 | 0, 0, 0, 0 | ok |
| search icon | ·, 28, 17, 17 | 1017.9, 27.5, 17, 17 | ·, -0.5, 0, 0 | ok |
| title | 273, 70, ·, · | 273, 70, 138.8, 36 | 0, 0, ·, · | ok |
| capture | 273, 146, 799, 46 | 273, 146, 799, 46 | 0, 0, 0, 0 | ok |
| capture plus | 289, 160, 18, 18 | 289, 160, 18, 18 | 0, 0, 0, 0 | ok |
| section 1 | 273, 210, 799, 148 | 273, 210, 799, 148 | 0, 0, 0, 0 | ok |
| section 2 | 273, 376, 799, 167 | 273, 376, 799, 167 | 0, 0, 0, 0 | ok |
| row 1 | 273, 236, 799, 60 | 273, 236, 799, 60 | 0, 0, 0, 0 | ok |
| row 1 circle | 275, 256, 20, 20 | 275, 256, 20, 20 | 0, 0, 0, 0 | ok |
| row 1 title | 309, ·, ·, · | 309, 248, 711, 17 | 0, ·, ·, · | ok |
| row 2 | 273, 298, 799, 60 | 273, 298, 799, 60 | 0, 0, 0, 0 | ok |
| row 2 circle | 275, 318, 20, 20 | 275, 318, 20, 20 | 0, 0, 0, 0 | ok |
| row 2 title | 309, ·, ·, · | 309, 310, 711, 17 | 0, ·, ·, · | ok |
| row 3 | 273, 421, 799, 60 | 273, 421, 799, 60 | 0, 0, 0, 0 | ok |
| row 3 circle | 275, 441, 20, 20 | 275, 441, 20, 20 | 0, 0, 0, 0 | ok |
| row 3 title | 309, ·, ·, · | 309, 433, 711, 17 | 0, ·, ·, · | ok |
| row 4 | 273, 483, 799, 60 | 273, 483, 799, 60 | 0, 0, 0, 0 | ok |
| row 4 circle | 275, 503, 20, 20 | 275, 503, 20, 20 | 0, 0, 0, 0 | ok |
| row 4 title | 309, ·, ·, · | 309, 495, 711, 17 | 0, ·, ·, · | ok |
| progress | 273, 561, 799, 41 | 273, 561, 799, 41 | 0, 0, 0, 0 | ok |
| progress icon | 273, 584, 14, 14 | 273, 584, 14, 14 | 0, 0, 0, 0 | ok |
| status bar | 0, 684, 1120, 31 | 0, 684, 1120, 31 | 0, 0, 0, 0 | ok |

| Text | Expected | Observed | |
| --- | --- | --- | --- |
| nav label | Inter 13/500 ls normal | Inter 13px/500 lh 16.25px ls normal | ok |
| WORKSPACE | Inter 10/600 ls normal | Inter 10px/600 lh normal ls normal | ok |
| PROJECTS | Inter 10/600 ls normal | Inter 10px/600 lh normal ls normal | ok |
| project name | Inter 12/500 ls normal | Inter 12px/500 lh 15px ls normal | ok |
| title | Inter 30/600 ls normal | Inter 30px/600 lh normal ls normal | ok |
| task title | Inter 14/500 ls normal | Inter 14px/500 lh normal ls normal | ok |
| section heading | Inter 11/600 ls normal | Inter 11px/600 lh normal ls normal | ok |
| task project | Inter 11/400 ls normal | Inter 11px/400 lh normal ls normal | ok |
| progress text | Inter 12/400 ls normal | Inter 12px/400 lh normal ls normal | ok |
| status text | Inter 11/400 ls normal | Inter 11px/400 lh normal ls normal | ok |

Fonts loaded (document.fonts): Inter 400 (normal); Inter 500 (normal); Inter 600 (normal); Inter 700 (normal)

Families and weights used by rendered text: Inter 400; Inter 500; Inter 600; Inter 700
