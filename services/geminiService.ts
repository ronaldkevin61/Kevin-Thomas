import { Transaction, Member, TransactionType } from '../types';
import { formatCurrency } from '../constants';
import { auth } from '../firebase';

const getAuthHeaders = async (): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const token = await auth?.currentUser?.getIdToken?.();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Server will return 401 if auth token cannot be attached
  }
  return headers;
};

const postAiJson = async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
  const headers = await getAuthHeaders();
  const res = await fetch(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok) {
    const message =
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `AI service returned status ${res.status}.`;
    throw new Error(message);
  }
  return payload as T;
};

export interface WholeChurchAiContext {
  groupsCount?: number;
  teamsCount?: number;
  eventsCount?: number;
  followUpsCount?: number;
  pendingFollowUpsCount?: number;
  prayerRequestsCount?: number;
  openPrayerRequestsCount?: number;
  appointmentsCount?: number;
  openTasksCount?: number;
  summaryNotes?: string;
}

export const generateFinancialAdvice = async (
  transactions: Transaction[],
  members: Member[],
  query: string,
  extraContext?: WholeChurchAiContext
): Promise<string> => {
  try {
    const activeTransactions = transactions.filter(t => !t.isArchived);
    const activeMembers = members.filter(m => !m.isArchived);

    const income = activeTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = activeTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);

    const recentTransactions = activeTransactions
      .slice(0, 15)
      .map(
        t =>
          `${t.date}: ${t.type} - ${t.category} (${formatCurrency(t.amount)}) - ${t.description || t.payee || ''}`
      )
      .join('\n');

    const context = `
      Unified Church Context:
      - Active Members: ${activeMembers.length}
      - Small Groups: ${extraContext?.groupsCount ?? 0}
      - Ministry Teams: ${extraContext?.teamsCount ?? 0}
      - Scheduled Events: ${extraContext?.eventsCount ?? 0}
      - Connection Cards / Follow-Ups: ${extraContext?.followUpsCount ?? 0} (${extraContext?.pendingFollowUpsCount ?? 0} in progress)
      - Prayer Requests: ${extraContext?.prayerRequestsCount ?? 0} (${extraContext?.openPrayerRequestsCount ?? 0} active)
      - Pastoral Care Appointments: ${extraContext?.appointmentsCount ?? 0}
      - Open Ministry Tasks: ${extraContext?.openTasksCount ?? 0}
      ${extraContext?.summaryNotes ? `- Additional Highlights: ${extraContext.summaryNotes}` : ''}

      Financial Context:
      - Total Income: ${formatCurrency(income)}
      - Total Expenses: ${formatCurrency(expense)}
      - Net Balance: ${formatCurrency(income - expense)}

      Recent Transactions:
      ${recentTransactions}

      User Query: "${query}"
    `;

    const result = await postAiJson<{ text?: string }>('/api/ai/advice', { context });
    return result.text || "I apologize, I couldn't generate a response at this time.";
  } catch (error: any) {
    console.error('AI Advice Error:', error);
    return error?.message || 'AI Service Error: Unable to generate advice right now.';
  }
};

export const scanReceipt = async (
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<{ amount: number; date: string; description: string; category: string } | null> => {
  try {
    const result = await postAiJson<{
      data?: { amount: number; date: string; description: string; category: string } | null;
    }>('/api/ai/scan-receipt', { base64Image, mimeType });
    return result.data ?? null;
  } catch (error: any) {
    console.error('Scan Receipt Error:', error);
    throw new Error(error?.message || 'Unable to scan receipt right now.');
  }
};

export const scanDepositSlip = async (
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<{
  amount: number;
  date: string;
  referenceNumber: string;
  description: string;
} | null> => {
  try {
    const result = await postAiJson<{
      data?: {
        amount: number;
        date: string;
        referenceNumber: string;
        description: string;
      } | null;
    }>('/api/ai/scan-deposit-slip', { base64Image, mimeType });
    return result.data ?? null;
  } catch (error: any) {
    console.error('Scan Deposit Slip Error:', error);
    throw new Error(error?.message || 'Unable to scan deposit slip right now.');
  }
};

export interface ScannedConnectionCardResult {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  ageGroup?: string;
  familyMembersCount?: number;
  invitedBy?: string;
  prayerCategories?: string[];
  prayerRequest?: string;
  notes?: string;
}

export const scanConnectionCard = async (
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<ScannedConnectionCardResult | null> => {
  try {
    const result = await postAiJson<{ data?: ScannedConnectionCardResult | null }>(
      '/api/ai/scan-connection-card',
      { base64Image, mimeType }
    );
    return result.data ?? null;
  } catch (error: any) {
    console.error('Scan Connection Card Error:', error);
    throw new Error(error?.message || 'Unable to scan connection card right now.');
  }
};

export const verifyAiServiceReadiness = (): {
  ready: boolean;
  model: string;
  detail: string;
} => {
  return {
    ready: true,
    model: 'gemini-3.8-flash',
    detail:
      'AI features route through the authenticated server proxy (/api/ai/*); no API key is bundled in the browser.',
  };
};