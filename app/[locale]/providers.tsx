"use client";

import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import { LocaleProvider } from "@/lib/i18n/client";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { AnalyticsOptOut } from "@/components/analytics/analytics-opt-out";
import { UsernameSetupGate } from "@/components/username-dialog";
import { GuestClaimGate } from "@/components/guest-claim-gate";
import { ServiceNotice } from "@/components/service-notice";
import type { Dictionary, Locale } from "@/lib/i18n/config";

export function Providers({
  children,
  session,
  locale,
  dict,
}: {
  children: React.ReactNode;
  session?: Session | null;
  locale: Locale;
  dict?: Dictionary | null;
}) {
  return (
    <LocaleProvider locale={locale} dict={dict}>
      <PageViewTracker />
      {/* サービスが止まっているあいだだけ出るお知らせ */}
      <ServiceNotice />
      <SessionProvider session={session}>
        {/* 運営・本人のブラウザは計測しない */}
        <AnalyticsOptOut />
        {children}
        {/* Google でログインして、まだジサップ用の名前を決めていない人に名前を決めてもらう */}
        <UsernameSetupGate />
        {/* ゲストで公開したアプリを、ログインしたら本人の作品にする */}
        <GuestClaimGate />
      </SessionProvider>
    </LocaleProvider>
  );
}
