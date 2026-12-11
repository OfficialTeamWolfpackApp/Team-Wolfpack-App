# Phase 13.4 — JavaScript and loading efficiency
Reviewed homepage, countdown, gallery, pack, live updates and notification listeners. Keep the current Firebase queries and subscribed data scope: narrowing an updates query before applying the publication filter could omit published items, and changing authorization-related listeners is outside this phase.

Changes: coalesce same-turn homepage fight coordinator calls into one microtask, independently skip unchanged Next Fight, Next Up and postponed render data, and avoid repeating identical top-three update render data. Invalidate the update signature on an error so successful recovery renders even if the records are unchanged. Recalculate fight dates when visibility returns. Pause countdown intervals while hidden or on pagehide, resume at actual wall-clock time and avoid repeated equal text writes; preserve UK midnight and daylight-saving behavior.

Synthetic fixtures passed; actual mobile performance timings and live Firebase traffic reductions have not been measured. No Firebase query, notification handler, data record or permissions changes.
