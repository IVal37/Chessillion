"use client";

import { LoadError, Page } from "@/components/layout/Page";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Page title="Something slipped">
      <LoadError message="This page could not be shown. Your progress is saved." onRetry={reset} />
    </Page>
  );
}
