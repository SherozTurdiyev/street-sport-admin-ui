import type { MemberRole } from './api';

/**
 * Kim kimning parolini tiklay oladi — backenddagi `RESETABLE_ROLES`
 * jadvalining nusxasi. Qaror JADVALDAN o'qiladi: TZ 4.4 rolni
 * `===` bilan solishtirishni taqiqlaydi (`tools/role-comparison.test.ts`).
 *
 * Platforma xodimi jadvalda yo'q, ya'ni u hech kimni tiklamaydi —
 * buning uchun alohida shart yozish shart emas. Ilgari shunday shart
 * bor edi va u qoidani buzib, testni yiqitib turardi.
 *
 * Komponentdan ALOHIDA faylda: aks holda Vite'ning tez yangilanishi
 * (fast refresh) ishlamaydi — u faqat komponent eksport qiladigan
 * fayllarda ishlaydi.
 */
const RESETABLE: Partial<Record<string, readonly MemberRole[]>> = {
  DIRECTOR: ['MANAGER', 'VENUE_ADMIN'],
  MANAGER: ['VENUE_ADMIN'],
};

export function canResetMemberPassword(
  actorRole: MemberRole | 'SUPER_ADMIN',
  targetRole: MemberRole,
  actorUserId: string,
  targetUserId: string,
): boolean {
  if (actorUserId === targetUserId) return false;
  return RESETABLE[actorRole]?.includes(targetRole) ?? false;
}
