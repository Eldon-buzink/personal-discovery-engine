# Roadmap: tracking branch dimensions, and findings within a tag

Notes only. Nothing here is built.

## Making branch dimensions trackable (for example Autonomy)

Today only the 30 Ring 1 traits can be followed in the practice. A branch
such as Energy has its own dimensions (from self-determination theory:
autonomy, competence and relatedness, each as a fuel and a drain, labelled
"Having a say", "Feeling boxed in" and so on), but they live only in the
browser after the branch assessment and have no check-in. Making one
trackable needs five things.

1. **Server-side branch results.** The branch answers are saved only in
   `known_session` (browser). Persist them per user, the same way the Ring 1
   answers are recoverable from `anonymous_sessions.responses`: a row per
   branch attempt with the raw answers, claimed onto the account at sign-up.
   Scoring stays in code (`lib/known/energyScoring.ts`), recomputed from
   the stored answers.
2. **A baseline.** A low/mid/high position per dimension, the same
   vocabulary the practice uses. For Energy: map each category score with
   the same thresholds as Ring 1 (3.5 and up high, 2.5 and up mid), and a
   `fetchBranchBand(user, dimension)` alongside `fetchBaseAssessmentBand`,
   so reviews compare against it on any device.
3. **Check-in questions.** One question per dimension with three answers in
   that dimension's own words, written and approved by the owner, added to
   `CHECK_IN_PROMPTS` under a namespaced id (`energy:autonomy`) and to the
   snapshot test.
4. **Trait words.** Three words per dimension (low, mid, high) so the
   practice can name the person's position the way it does for Ring 1
   ("Take-charge"), plus a library page id if one is written.
5. **Joining the candidate pool.** `facet_activations.facet_id` accepts the
   namespaced id; `user_facet_reveals` gets a row when the branch is done,
   so the dimension appears in Manage and on the practice home next to the
   Ring 1 traits; `ACTIVE_FACET_CAP` stays shared. The finding engine and
   the experiment library work unchanged once the id, the question, the
   baseline and the words exist.

Open questions: which dimensions are worth tracking (fuels only, or the
drains too), and whether a dimension can be followed before its branch is
done.

## Findings within a tag (later)

The finding engine compares a trait's answers on days with a tag against
other days, or between two natural tags (people and time alone, work and
rest), across the whole window. A later extension: compare within one
context, for example only on work days, people against time alone. That
needs enough days in each sub-group, which most people will reach only over
a quarter, and the false-finding rate has to be measured again with the
seeded simulation (`scripts/lab-finding-sim.ts`) before any of it is shown,
because each extra split adds comparisons.
