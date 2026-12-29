# What Works for Me product spec

**User:** a lifter with about nine months or more of logged training who wants to know what to change.

**Flow:** connect Hevy, read the report, follow the next six weeks, or run one suggested test.

## Decisions

- Compare people only with themselves. Hevy's terms rule out statistics across users, and it answers the question better.
- Every question ends in one of five answers: clear, hint, no difference seen, can't tell because it never varied or moved together, or not enough data.
- Suggestions stay inside amounts the lifter has already done.
- The sample lifter is simulated with hidden effects, and the page reveals them, so anyone can judge the analysis.
- Plain statistics, no AI service. The answer is the same every time and no data leaves the server.
- No database. The login is an encrypted cookie; the finished report stays in memory for up to 15 minutes.

## Hevy access

Scopes `read-workout` and `read-exercise` (muscle groups). Without the second, sets are counted per lift.

## Out of scope

Writing to Hevy, body measurements, comparisons between people. Sleep data is a later idea.
