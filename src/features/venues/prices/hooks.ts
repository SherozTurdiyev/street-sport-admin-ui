import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pricesApi, type PriceRuleInput } from './api';

export const priceKeys = {
  all: (venueId: string) => ['prices', venueId] as const,
  rules: (venueId: string) => ['prices', venueId, 'rules'] as const,
  table: (venueId: string) => ['prices', venueId, 'table'] as const,
};

export function usePriceRules(venueId: string) {
  return useQuery({
    queryKey: priceKeys.rules(venueId),
    queryFn: () => pricesApi.list(venueId),
  });
}

export function usePriceTable(venueId: string) {
  return useQuery({
    queryKey: priceKeys.table(venueId),
    queryFn: () => pricesApi.table(venueId),
  });
}

/**
 * Qoida o'zgarsa panjara ham qayta so'raladi: `priceKeys.all` prefiksi
 * ikkalasini ham qamrab oladi. Aks holda ro'yxatda yangi qoida turib,
 * panjara eski narxni ko'rsatardi.
 */
function usePriceAction<TInput, TOutput>(
  venueId: string,
  mutationFn: (input: TInput) => Promise<TOutput>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: priceKeys.all(venueId) });
    },
  });
}

export function useCreatePriceRule(venueId: string) {
  return usePriceAction(venueId, (input: PriceRuleInput) =>
    pricesApi.create(venueId, input),
  );
}

export function useUpdatePriceRule(venueId: string, ruleId: string) {
  return usePriceAction(venueId, (input: Partial<PriceRuleInput>) =>
    pricesApi.update(venueId, ruleId, input),
  );
}

export function useDeletePriceRule(venueId: string) {
  return usePriceAction(venueId, (ruleId: string) =>
    pricesApi.remove(venueId, ruleId),
  );
}

/**
 * Bitta oraliqning narxi. Mutatsiyadan farqi — chaqiruv o'zi
 * yangilanadi: oraliq o'zgarsa (masalan bron oynasida davomiylik),
 * yangi narx `useEffect` siz keladi.
 *
 * Oraliq `null` bo'lishi mumkin: ovozli yordamchi vaqtni tanimagan
 * bo'lsa, operator uni oynada tanlamaguncha so'rov YUBORILMAYDI.
 */
export function useSlotPrice(
  venueId: string,
  startsAt: string | null,
  endsAt: string | null,
) {
  return useQuery({
    queryKey: ['prices', 'calculate', venueId, startsAt, endsAt],
    queryFn: () =>
      pricesApi.calculate(venueId, startsAt as string, endsAt as string),
    enabled: startsAt !== null && endsAt !== null,
    // Narx qoidalari kamdan-kam o'zgaradi; oyna ochilib-yopilganda
    // bir xil oraliq uchun qayta so'rov yubormaydi.
    staleTime: 60_000,
    retry: false,
  });
}

/** Kalkulyator hech narsani o'zgartirmaydi — shuning uchun mutatsiya. */
export function useCalculatePrice(venueId: string) {
  return useMutation({
    mutationFn: (range: { startsAt: string; endsAt: string }) =>
      pricesApi.calculate(venueId, range.startsAt, range.endsAt),
  });
}
