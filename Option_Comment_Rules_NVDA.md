# NVDA Option Comment Rules — v2, 2026-12-23 (now updated daily)

## What it is
One short comment about NVDA's option strategy (replaced each trading day), written from NVDA's own position (not the Phase Chart). Shown on the NVDA page. A separate daily comment covers the market read (see Daily_Commentary_Instructions.md).

## Schedule (changed 12/23 by William)
- **Updated every trading day**, after that day's data is committed. A comment that stays up for a week goes stale and misleads readers.
- Dated to that trading day; replaced the next trading day.
- Compares today's reading with the **prior trading day**. Only committed days count.

## Inputs (all from the sheet)
- NVDA 90-day IR, today.
- NVDA 10-day IR, today and the day before.

## Step 1 — Half zone (from the 90-day IR)
| Half zone | IR range |
|---|---|
| Zone 1 Bottom | +83 to +99 |
| Zone 1 Top | +67 to +82 |
| Zone 2 Bottom | +50 to +66 |
| Zone 2 Top | +34 to +49 |
| Zone 3 Bottom | +16 to +33 |
| Zone 3 Top | +1 to +15 |
| Zone 4 Bottom | 0 to -15 |
| Zone 4 Top | -16 to -33 |
| Zone 5 Bottom | -34 to -49 |
| Zone 5 Top | -50 to -66 |
| Zone 6 Bottom | -67 to -82 |
| Zone 6 Top | -83 to -99 |
Tested: every IR from -99 to +99 maps to exactly one half zone, consistent with the site's zones (IR 0 = Zone 4).

## Step 2 — Direction (day-over-day change in the 10-day IR)
- Today's 10-day IR **higher** than the day before → **On the Way Down**.
- Today's 10-day IR **lower** than the day before → **On the Way Up**.
- **Unchanged** → keep the last direction that was used.

## Step 3 — Set (which third of the half zone)
Each half zone is split into three bands of whole IR numbers (column O of the library). Set 1 is the lowest band by number, Set 3 the highest. Example: Zone 3 Top is +1 to +5, +6 to +10, +11 to +15.

## Step 4 — Assemble
Library: Website fields sheet, tab "Option Comments Library" (one row per half zone × direction × set).
Join the parts in this order: **Opening → Strategy Tip → Top Strategy → Other Strategies → Close**. Replace [Z] with the zone number.
- Target **65–75 words**. The checker marks each row OK / short / long / needs tip.
- Zone numbers only, never a raw IR.
- Closes by zone family: Zones 3–4 "wait for better opportunities"; Zones 2 and 5 "look for opportunities in issues you favor fundamentally"; Zones 1 and 6 "now is the time to act".

## Variety and fallbacks
- Direction may flip back and forth from day to day. That is correct: the 10-day IR is the crude read of the volatility level, so the comment reflects whether you should be a buyer or seller of options that day. (William, 12/23)
- Repeat-text swap (different Opening or Close when the half zone, set and direction match the previous comment): undecided now that comments are daily. Parts still must stand alone so a swap stays possible.
- If the chosen set has not been written yet, use the lowest written set for that half zone and direction (noted in the log).

## Open items
- William is still writing Strategy Tips (second half of the table), sets 2 and 3, and polishing wording. Comments are short by design until the first runs have been reviewed.
- William's note: the 10-day IR often trends before reversing at the extremes. Possible later refinement for direction near extremes; check the charts first. Not implemented.
- Tools: `tools/option_comment.py` assembles the comment; `data/comments.json` feeds the site.
