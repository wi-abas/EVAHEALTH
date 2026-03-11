import { router } from 'expo-router';
import React, { useMemo } from 'react';

import { PhaseCard } from '@/components/cycle/phase-card';
import { AskEvaCard } from '@/components/home/ask-eva-card';
import { Greeting } from '@/components/home/greeting';
import { TodayCard } from '@/components/home/today-card';
import { WeekOverview } from '@/components/home/week-overview';
import { InsightCard } from '@/components/insights/insight-card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { AppText } from '@/components/ui/text';
import { useHealthStore } from '@/context/health-store';
import { loggingStreak } from '@/lib/insights/engine';
import { todaySuggestions } from '@/lib/insights/suggestions';

/**
 * Home answers, in order:
 * 1. Where am I in my cycle?            → PhaseCard
 * 2. What should I be tracking today?   → TodayCard
 * 3. How have I been feeling recently?  → WeekOverview
 * 4. Any patterns worth understanding?  → top insights
 * 5. What has changed since last week?  → WeekOverview deltas + change insights
 */
export default function HomeScreen() {
  const { data, cycle, report, today, recoveryNotice, dismissRecoveryNotice, error } = useHealthStore();
  const suggestions = useMemo(() => todaySuggestions(data, cycle, report, today), [data, cycle, report, today]);
  const streak = loggingStreak(data.logs, today);

  // Signals first, then patterns/correlations, then changes. Max two on Home.
  const ranked = [...report.insights].sort((a, b) => rank(a.kind) - rank(b.kind)).slice(0, 2);

  return (
    <Screen>
      <Greeting name={data.profile.name} today={today} />

      {recoveryNotice && (
        <Notice tone="caution" title="Data recovered">
          <AppText variant="callout" tone="muted">
            {`${recoveryNotice} `}
            <AppText variant="callout" tone="primary" onPress={dismissRecoveryNotice}>
              Dismiss
            </AppText>
          </AppText>
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <PhaseCard summary={cycle} today={today} compact />
      <TodayCard log={data.logs[today]} suggestions={suggestions} />

      <Section title="Your last 7 days">
        <WeekOverview report={report} />
        {streak > 1 && (
          <AppText variant="caption" tone="muted">
            {`You’ve checked in ${streak} days in a row.`}
          </AppText>
        )}
      </Section>

      {ranked.length > 0 && (
        <Section title="Worth knowing" action="All insights" onAction={() => router.push('/insights')}>
          {ranked.map((i) => (
            <InsightCard key={i.id} insight={i} compact />
          ))}
        </Section>
      )}

      <AskEvaCard />
    </Screen>
  );
}

function rank(kind: string) {
  return { signal: 0, pattern: 1, correlation: 2, change: 3, observation: 4 }[kind] ?? 5;
}
