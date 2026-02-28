import React from 'react';

import { EmptyState } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';

export default function InsightsScreen() {
  return (
    <Screen title="Insights">
      <EmptyState title="Insights" body="Your trends will appear here." />
    </Screen>
  );
}
