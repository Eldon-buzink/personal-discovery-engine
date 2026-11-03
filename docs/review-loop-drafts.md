# Review loop: drafts for review

Everything here is a draft for the owner to approve. Nothing is applied: no migration has run, and no flag is set anywhere. All copy is [LAB COPY].

Boards (local only, `/report/lab/*` is a 404 outside development):

- `/report/lab/loop`: week (options A and B, untagged, More), month (finding, no finding, experiment result, excluded trait), quarter, frames, the old board beside the new one.
- `/report/lab/loop/checkin`: stacked option A beside the current check-in.
- `/report/lab/loop/own`: track something else (suggestions from your report).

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

## 2. Track something else: no new data, one privacy line

Replaced on 2026-11-03 (owner feedback): no traits of your own. You say what you want to track, the platform suggests up to 3 traits from your report, and you pick. A suggestion is an ordinary trait, so there is no new table and the `custom_traits` draft is gone.

- `lib/known/traitSuggest.ts` (tested) and `app/actions/suggestTraits.ts`: Claude Opus 5.5 at low effort, refusal fallback to Claude Opus 4.8, output schema limited to the listed trait ids, then checked again. Signed in only, 20 an hour. The text is never stored or logged. Values is never suggested.
- This changes the earlier rule that no model sees this text.

**Under the field:** What you write is used once to find a match and isn't saved.

**Privacy page sentence (draft, in the Anthropic paragraph):** When you use Track something else, we send what you typed to Anthropic once to find matching traits from your report. We don't save it.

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

## 4. Screen lines that aren't templates

- Week: What did you notice about this trait this week? / A line is plenty / Save / Nothing new / Saved. It will be in your month review. / Saved as nothing new this week. / More (n) / Less
- Month: See every day / Hide the days / n more / What do you make of this? / That fits / That surprises me / Not sure / Only you decide what it means. / What you noticed / Want to try something small? / For one week. You can stop any time. / Draft, not approved yet / Write your own / Start on Monday / Starts Monday, for one week. Each check-in will ask if you did it. You can stop any time. / Keep going / Change it / Stop / Done with this for now / Paused. Your check-ins and what you noticed stay. You can pick it up again any time.
- Quarter: Still the right traits? / Keep going / Make changes / Your next quarter starts Monday with the same traits. / You can swap, pause or add a trait in Manage. / Your report and this quarter
- Track something else: Track something else / Say what you'd like to keep an eye on, and we'll find the traits in your report that fit. / Suggest / What you write is used once to find a match and isn't saved. / Nothing in your report fits that closely. Try saying it another way, or look through the rest of your report below. / You're tracking 4. Turn one off above to add another. / More from your report / See all n

## 5. Wording to decide

- "Your quarter fits your report" may read as a verdict. A plainer option: "Steady came up most this quarter, the same word as your report."
- "Done with this for now" pauses the trait. It is the same action as the switch in Manage, said kindly.

## 6. The review in plain words (`lib/known/reviewPlain.ts`, after the owner's feedback)

Board: `/report/lab/loop/plain`. The review shows only the trait you know (its blob and your report word); answers, tags and notes are behind "What is this based on". Each trait has two plain directions in `TRAIT_PLAIN` (all 30 drafted, [LAB COPY], for the owner to edit), e.g. Activity Level: slower / busier; Anxiety: calmer / more on edge.

- `plainHeadline`: This week was slower than your report suggests. / This week was much like your report. / This month was more on edge than your report suggests.
- `plainTagLine` (a week: an interpretation from few days): Days with people were busier than days alone.
- `plainFinding` (a month, only after the finding engine): Days with people tend to be busier than other days. / Work days tend to be more on edge than rest days.
- `plainSustained`: It has been that way every week this month.
