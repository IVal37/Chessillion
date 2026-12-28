import type { Metadata } from "next";
import { Suspense } from "react";
import { Account } from "@/components/layout/Account";
import { Page } from "@/components/layout/Page";

export const metadata: Metadata = { title: "Player" };

export default function AuthPage() {
  return (
    <Page title="Player">
      <Suspense>
        <Account />
      </Suspense>
    </Page>
  );
}
