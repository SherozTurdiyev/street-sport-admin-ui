import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { server } from '@/test/msw';
import { renderApp } from '@/test/render';
import { ADMIN_ME, API, DIRECTOR_ME, authedHandlers } from '@/test/handlers';
import { AppRouter } from '@/app/router';

const ORG = {
  id: 'o-1',
  name: 'Chilonzor Arena MCHJ',
  logoUrl: null,
  phone: null,
  address: null,
  timezone: 'Asia/Tashkent',
  currency: 'UZS',
  subscriptionStatus: 'ACTIVE',
  subscriptionEndsAt: null,
  createdAt: '2026-08-25T12:54:16.392Z',
  updatedAt: '2026-08-25T12:54:16.392Z',
};

function orgHandler() {
  return http.get(`${API}/organizations/current`, () => HttpResponse.json(ORG));
}

describe('Menyu ruxsat bo`yicha yig`iladi', () => {
  it('administratorda "Xodimlar" bo`limi ko`rinmaydi', async () => {
    server.use(...authedHandlers(ADMIN_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    expect(
      await screen.findByRole('menuitem', { name: 'Tashkilot' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Xodimlar' }),
    ).not.toBeInTheDocument();
  });

  it('direktor ikkala bo`limni ham ko`radi', async () => {
    server.use(...authedHandlers(DIRECTOR_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    expect(
      await screen.findByRole('menuitem', { name: 'Xodimlar' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Tashkilot' }),
    ).toBeInTheDocument();
  });
});

describe('Ruxsatsiz bo`limga qo`lda kirish', () => {
  it('administratorga "ruxsat yo`q" sahifasi chiqadi', async () => {
    server.use(...authedHandlers(ADMIN_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/members' });

    expect(await screen.findByText("Ruxsat yo'q")).toBeInTheDocument();
    // Ro'yxatning o'zi umuman yuklanmaydi.
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

/**
 * Hisob bloki ilgari yon panelning tagida edi — menyu uzayganda u
 * ko'rinmay qolardi. Endi sarlavhada.
 */
describe('Sarlavhadagi hisob menyusi', () => {
  it('ism, telefon, profil va chiqish shu yerda', async () => {
    server.use(...authedHandlers(DIRECTOR_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Hisob menyusi' }),
    );

    expect(
      await screen.findByRole('menuitem', { name: 'Profil' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Chiqish' }),
    ).toBeInTheDocument();
    // Qaysi hisob bilan kirilgani — menyu ichida.
    expect(screen.getByText('+998 (90) 111-00-01')).toBeInTheDocument();
  });

  it('yon panelning tagida endi hisob bloki yo`q', async () => {
    server.use(...authedHandlers(DIRECTOR_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    await screen.findByRole('menuitem', { name: 'Tashkilot' });
    // Menyu ochilmaguncha hech qayerda "Chiqish" bo'lmasligi kerak.
    expect(screen.queryByText('Chiqish')).not.toBeInTheDocument();
  });
});

/**
 * Tor ekranda yon panel yo'qoladi. Ilgari uni ochadigan hech narsa
 * yo'q edi — ya'ni telefondan menyuga umuman kirib bo'lmasdi.
 */
describe('Tor ekranda menyu', () => {
  /** antd `Sider` chegarani `matchMedia` orqali o'qiydi. */
  function torEkran(): void {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tugma bosilganda menyu chetdan chiqadi', async () => {
    torEkran();
    server.use(...authedHandlers(DIRECTOR_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    const tugma = await screen.findByRole('button', {
      name: 'Menyuni ochish',
    });
    await userEvent.click(tugma);

    // Menyu mazmuni bitta joydan keladi, shuning uchun oynada ham
    // o'sha bo'limlar turadi.
    const bolimlar = await screen.findAllByRole('menuitem', {
      name: 'Xodimlar',
    });
    expect(bolimlar.length).toBeGreaterThan(0);
  });

  it('keng ekranda ochish tugmasi umuman chizilmaydi', async () => {
    server.use(...authedHandlers(DIRECTOR_ME), orgHandler());
    renderApp(<AppRouter />, { route: '/organization' });

    await screen.findByRole('menuitem', { name: 'Tashkilot' });
    expect(
      screen.queryByRole('button', { name: 'Menyuni ochish' }),
    ).not.toBeInTheDocument();
  });
});
