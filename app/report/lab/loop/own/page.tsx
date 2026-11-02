'use client'

// Report lab: the own-trait board. Entry points, the creation form, how it
// looks in the check-in, the reviews and Manage, what it can't have, and the
// data and rules (drafts; nothing is applied). Lab only.

import type { ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { BoardH2, BoardH3, BoardNote, Desktop, Phone, useFrameHeights } from '../labFrame'
import { LIMITS, type OwnViewId } from './ownTrait'

const src = (s: OwnViewId, extra = '') => `/report/lab/loop/own/view?s=${s}${extra}`

function Row({ items, heights }: { items: { s: OwnViewId; label: string; extra?: string }[]; heights: Record<string, number> }) {
  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 12 }}>
      {items.map((x) => <Phone key={x.s + (x.extra ?? '')} src={src(x.s, x.extra)} id={`${x.s}${x.extra ?? ''}-390`} heights={heights} label={x.label} />)}
    </div>
  )
}

const Pre = ({ children }: { children: string }) => (
  <pre style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12.5, lineHeight: 1.5, background: color.bg, border: '1px solid #DAD3C3', borderRadius: 12, padding: 16, overflowX: 'auto', maxWidth: 900, margin: '12px 0 0', color: color.ink }}>{children}</pre>
)
const List = ({ items }: { items: ReactNode[] }) => <ul style={{ ...type.body, color: color.body, maxWidth: 820, margin: '8px 0 0', paddingLeft: 20 }}>{items.map((x, i) => <li key={i} style={{ marginTop: 4 }}>{x}</li>)}</ul>

const SQL = `-- DRAFT, not applied. A trait of your own: your words in custom_traits; it is
-- switched on like any trait (a facet_activations row with source 'custom'), so
-- check_ins, periods, tags, findings and the cap of 4 work unchanged.
create table public.custom_traits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and ${LIMITS.name}),
  question text not null check (char_length(btrim(question)) between 1 and ${LIMITS.question}),
  answer_low text not null check (char_length(btrim(answer_low)) between 1 and ${LIMITS.word}),
  answer_mid text not null check (char_length(btrim(answer_mid)) between 1 and ${LIMITS.word}),
  answer_high text not null check (char_length(btrim(answer_high)) between 1 and ${LIMITS.word}),
  line_low text check (char_length(line_low) <= ${LIMITS.sentence}),
  line_mid text check (char_length(line_mid) <= ${LIMITS.sentence}),
  line_high text check (char_length(line_high) <= ${LIMITS.sentence}),
  starter text check (starter in ('autonomy', 'competence', 'relatedness')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.custom_traits enable row level security;
create policy "Users can read their own custom traits" on public.custom_traits for select using (auth.uid() = user_id);
create policy "Users can insert their own custom traits" on public.custom_traits for insert with check (auth.uid() = user_id);
create policy "Users can update their own custom traits" on public.custom_traits for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own custom traits" on public.custom_traits for delete using (auth.uid() = user_id);

alter table public.facet_activations drop constraint facet_activations_source_check;
alter table public.facet_activations add constraint facet_activations_source_check
  check (source in ('base_assessment', 'mini_assessment', 'custom'));
alter table public.facet_activations
  add column custom_trait_id uuid references public.custom_traits(id) on delete cascade,
  add constraint custom_has_trait check ((source = 'custom') = (custom_trait_id is not null));
-- facet_id for your own trait is 'custom:' || custom_trait_id, so unique (user_id, facet_id) holds.
-- Deleting the custom_traits row cascades to its activation, periods and check-ins.

-- delete_user_data(): add, before facet_activations:
--   delete from public.custom_traits where user_id = p_user_id;`

export default function OwnTraitBoard() {
  const heights = useFrameHeights()
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: color.ink, margin: 0 }}>Add your own trait</h1>
        <BoardNote>
          The demo person tracks 3 traits; their own is Connected (the relatedness starter). Every screen is a real lab page at 390; Manage and the form are also shown at 1280.
          Your own trait uses a warm grey, outside the five cluster hues, so it never looks like it came from the report. All copy is [LAB COPY].
        </BoardNote>

        <BoardH2>Entry points</BoardH2>
        <BoardH3>From Manage, and from a finding</BoardH3>
        <BoardNote>Add your own sits under the list as a quiet link. Opening it shows the three starters and Start from nothing. At 4 of 4 the link is replaced by one line. From a month finding, Track something else on these days opens the same form.</BoardNote>
        <Row heights={heights} items={[{ s: 'manage', label: 'Manage' }, { s: 'manage-add', label: 'Add your own open' }, { s: 'manage-full', label: 'At the cap (4 of 4)' }, { s: 'finding-entry', label: 'From a finding (tap the link)' }]} />
        <div style={{ marginTop: 24 }}><Desktop src={src('manage-add')} id="manage-add-1280" heights={heights} label="Add your own open, 1280 at half size" /></div>

        <BoardH2>Creation flow</BoardH2>
        <BoardNote>One screen: a plain explanation, name, question, three answers in order (a word, and a short line if you like), the counts, and a live preview in the stacked check-in rows. Problems show in plain words when you tap Add it. Limits: name {LIMITS.name}, question {LIMITS.question}, answer word {LIMITS.word}, line {LIMITS.sentence}.</BoardNote>
        <Row heights={heights} items={[{ s: 'create', label: 'From nothing' }, { s: 'create-starter', label: 'From a starter (Connected)', extra: '&starter=relatedness' }, { s: 'create-errors', label: 'With problems' }]} />
        <div style={{ marginTop: 24 }}><Desktop src={src('create-starter', '&starter=relatedness')} id="create-1280" heights={heights} label="From a starter, 1280 at half size" /></div>

        <BoardH2>How it looks</BoardH2>
        <BoardNote>In the check-in (its own grey blob and the line &ldquo;This one is yours. It isn&apos;t part of your assessment.&rdquo;), the week (range only, no direction line: there is no report word), the month (a finding by tags works the same; Try offers only Write your own), and Manage (Edit, Delete with a plain confirm).</BoardNote>
        <Row heights={heights} items={[{ s: 'checkin', label: 'Check-in' }, { s: 'review-week', label: 'Week review' }, { s: 'review-month', label: 'Month review (tap Try)' }, { s: 'manage-own', label: 'Manage with it added' }]} />

        <BoardH2>What it can&apos;t have</BoardH2>
        <List items={[
          'No report word, so no baseline: no "Your report" caption, no direction line in the week, no report-fit picture in the month, no report blob in the quarter.',
          'No library experiments: Try offers only Write your own.',
          'No library link (there is nothing to read about it) and no pattern copy.',
          'Findings by tag work as for any trait, with the same rule.',
        ]} />

        <BoardH2>Data and rules</BoardH2>
        <List items={[
          <>The cap of 4 is shared: your own traits and assessment traits count together (ACTIVE_FACET_CAP). At 4, Add your own is replaced by &ldquo;Pause one to add your own.&rdquo;</>,
          'Privacy: only you can read it (row level security on every table). It is shown only to you.',
          'No model ever receives its text: today no practice data goes to a model (only report traits go to the pattern copy prompt). The build adds a guard and a test: the prompt builder rejects any facet id that starts with "custom:".',
          'Deleting it deletes its activation, periods and check-ins (cascade). Deleting your account deletes it (delete_user_data gets one line). Your data export includes it (exportMyData adds custom_traits).',
          'Editing the words keeps past check-ins: they store low, mid or high, so a renamed answer shows the new word for old days. Proposed: the edit form says this in one line.',
        ]} />
        <Pre>{SQL}</Pre>
      </div>
    </main>
  )
}
