# Review loop: drafts for review

Everything here is a draft for the owner to approve. Nothing is applied: no migration has run, and no flag is set anywhere. All copy is [LAB COPY].

Boards (local only, `/report/lab/*` is a 404 outside development):

- `/report/lab/loop`: week (options A and B, untagged, More), month (finding, no finding, experiment result, excluded trait), quarter, frames, the old board beside the new one.
- `/report/lab/loop/checkin`: stacked option A beside the current check-in.
- `/report/lab/loop/own`: add your own trait.

## 1. `user_learnings` (the week question): migration draft

```sql
-- DRAFT, not applied. One row per trait per week: what you noticed, or "Nothing new".
create table public.user_learnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  facet_activation_id uuid not null references public.facet_activations(id) on delete cascade,
  week_start date not null,               -- the Monday of the reviewed week
  body text check (char_length(btrim(body)) between 1 and 280),
  nothing_new boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (facet_activation_id, week_start),
  check (extract(isodow from week_start) = 1),
  check (nothing_new = (body is null))    -- either a line, or "Nothing new"
);
alter table public.user_learnings enable row level security;
create policy "Users can read their own learnings" on public.user_learnings for select using (auth.uid() = user_id);
create policy "Users can insert their own learnings" on public.user_learnings for insert with check (auth.uid() = user_id);
create policy "Users can update their own learnings" on public.user_learnings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own learnings" on public.user_learnings for delete using (auth.uid() = user_id);

-- delete_user_data(): add, before facet_activations:
--   delete from public.user_learnings where user_id = p_user_id;
-- exportMyData (app/actions/account.ts): add user_learnings.
```

**Privacy sentence (on the screen, under the question):** Only you can see this. You can delete it any time.

**Privacy page sentence (draft):** What you write about what you noticed each week is stored with your account. Only you can see it, it is never sent to an AI model, and deleting your account deletes it.

## 2. A trait of your own: data model draft

The full draft is on `/report/lab/loop/own` (Data and rules). In short:

- `custom_traits` holds your words: name (20), question (80), three answer words (16 each), an optional line under each (40), the starter it came from. Row level security on all four actions.
- It is switched on like any trait: a `facet_activations` row with `source = 'custom'`, a new `custom_trait_id`, and `facet_id = 'custom:' || id`. So `check_ins`, periods, tags, findings and the shared cap of 4 work unchanged.
- Deleting it cascades to its activation, periods and check-ins. `delete_user_data` and `exportMyData` each get one line.
- No model ever receives its text. Today nothing from practice goes to a model. The build adds a guard and a test: the pattern copy prompt builder rejects any facet id starting with `custom:`.

## 3. Every sentence template, with sample outputs

From `lib/known/reviewLoop.ts`, run on the demo person (`app/report/lab/loop/scenario.ts`) and a few small cases. "(nothing shown)" means the function returns nothing and the line is left out.

- `rangeSentence`
  - You weren't one thing this week: Active on 4 days, Energized on 2, Measured on 1.
  - Every check-in this week was Energized.
  - You weren't one thing this month: Steady on 17 days, Fluid on 6, Disciplined on 5.
- `directionSentence`
  - Your report found Energized. This week was one step toward Measured.
  - Your report found Steady. This week matched it.
  - Your report found Energized. This week was at the other end, Measured.
  - Your report found Energized. This week had no single most common answer.
- `endCoincidence`
  - Both of your Energized days were tagged People.
  - Both of your Measured days were tagged Time alone.
  - (nothing shown: no tags)
- `underMinimumLine`
  - A trait shows here once it has check-ins on 3 days of the week.
  - (nothing shown: every trait has 3 days)
- `captureLine`
  - Tag a few more days and your month review can compare them.
  - (nothing shown: most days have a tag)
- `findingSentence`
  - On People days you answered Energized on 7 of 8 days. On other days, on 1 of 20.
  - On Rest days you answered Alert on 8 of 8 days. On Work days, on 0 of 20.
- `fitSentence`
  - You answered Steady, the word from your report, on 17 of 28 days.
  - You weren't one thing this month: Steady on 17 days, Fluid on 6, Disciplined on 5. (no report)
- `MISSING_FOR_FINDING`
  - A comparison needs at least 3 days with a tag and 3 without, and a clear difference. That usually takes a few weeks of tagged days.
- `movedLine`
  - Week by week: Active, Active, Active, Active.
  - Week by week: too few, mixed.
- `sustainedLine` (only when it differs from the report)
  - Active came up most in each of the last 4 weeks. Your report found Energized.
  - (nothing shown: Steady matches the report)
- `experimentLine`
  - On the 3 days you did it, 3 were Energized. On the 4 days you did not, 1 was.
  - On the 1 day you did it, 1 was Energized. On the 2 days you did not, 0 were.
- `quarterFitSentence`
  - Your report found Energized. This quarter, Active came up most.
  - Your quarter fits your report: Steady came up most.
  - No single answer came up most this quarter.
- `changeSentence`
  - In your first 4 weeks, Energized came up most. In your last 4 weeks, Active.
  - Steady came up most at the start and at the end.

Your own trait uses the same templates with its own words and has no `directionSentence`, `fitSentence`, `sustainedLine` or `quarterFitSentence` (no report word).

## 4. Screen lines that aren't templates

- Week: What did you notice about this trait this week? / A line is plenty / Save / Nothing new / Saved. It will be in your month review. / Saved as nothing new this week. / More (n) / Less
- Month: See every day / Hide the days / n more / What do you make of this? / That fits / That surprises me / Not sure / Only you decide what it means. / What you noticed / Want to try something small? / For one week. You can stop any time. / Draft, not approved yet / Write your own / Start on Monday / Starts Monday, for one week. Each check-in will ask if you did it. You can stop any time. / Keep going / Change it / Stop / Done with this for now / Paused. Your check-ins and what you noticed stay. You can pick it up again any time.
- Quarter: Still the right traits? / Keep going / Make changes / Your next quarter starts Monday with the same traits. / You can swap, pause or add a trait in Manage. / Your report and this quarter
- Your own trait: Add your own / Something that matters to you, in your own words. Start from one of these or from nothing. / Start from nothing / Track something else on these days / This one is yours. It isn't part of your assessment. / You're tracking 4 traits. Pause one to add your own. / the form's explanation, hints, limits and problem messages (see the board).

## 5. Wording to decide

- "Your quarter fits your report" may read as a verdict. A plainer option: "Steady came up most this quarter, the same word as your report."
- "Done with this for now" pauses the trait. It is the same action as the switch in Manage, said kindly.
