# Plateau Radar product spec

## Status

Scaffolding only. Trend, plateau/fatigue, and prediction insights are planned,
not implemented.

## User

An athlete who tracks individual lifts and wants to understand their progress
without mistaking noisy data for a definitive diagnosis.

## Core flow

1. Connect Hevy with minimum approved read access.
2. Select a lift and review its history across a clearly stated time window.
3. Explore trend summaries and possible plateau or fatigue signals.
4. Review an optional PR trajectory with assumptions and uncertainty visible.

## Must-have features

- Per-lift trends based on transparent, documented calculations.
- Plateau/fatigue signals presented as hypotheses with supporting evidence.
- PR predictions that disclose input window, assumptions, and uncertainty.
- Useful handling of sparse history, exercise-name variants, and missing data.
- Clear empty, loading, and error states and privacy-first data handling.
- Explicit wording that insights are not medical advice or guaranteed outcomes.

## Hevy scopes needed

Read access to workouts and exercise sets is needed to derive lift-level
history. The published API spec does not define OAuth scope names; verify exact
minimum read scope(s) in current official Hevy documentation before configuring
an app. No Hevy write scope is needed.

## Out of scope

- Medical diagnosis, injury-risk claims, or guaranteed PR outcomes.
- Automatic program changes or workout writes.
- Predictions that hide assumptions or overstate certainty.
- Implementing the analysis algorithms in this scaffold.

## Open questions

- What minimum history and data quality qualify for a trend or prediction?
- How should lift variations, units, and exercise renames be normalized?
- Which plateau/fatigue definitions are useful and appropriately cautious?
- Which prediction method and uncertainty display can be validated?
- What exact Hevy OAuth scopes support the required read access?
- How does the one-app-per-developer Labs rule affect the competition plan?
