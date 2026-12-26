import { connection } from 'next/server';
import { isConfigured, readSession } from '@/lib/finance/session';
import { FinanceLogin } from '@/components/finance/FinanceLogin';
import { FinanceApp } from '@/components/finance/FinanceApp';

// Not in the menu and kept out of search results: only people given the link find it.
export const metadata = {
    title: 'Finance | Team ARC',
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function FinancePage() {
    // Always decided per request, never built once as a static page.
    await connection();
    const configured = isConfigured();
    const session = configured ? await readSession() : null;
    if (!session) return <FinanceLogin configured={configured} showSetup={process.env.NODE_ENV !== 'production'} />;
    return <FinanceApp session={{ role: session.role, name: session.name }} />;
}
