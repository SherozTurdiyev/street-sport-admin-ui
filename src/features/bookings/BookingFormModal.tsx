import { useState } from 'react';
import {
  Alert,
  App,
  Checkbox,
  DatePicker,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  TimePicker,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { errorMessage } from '@/shared/api/error-handler';
import { formatMoney } from '@/shared/format/money';
import { formatTime, tashkentToIso } from '@/shared/format/time';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { PhoneInput } from '@/shared/ui/PhoneInput';
import { TIME_PICKER_PANEL } from '@/shared/ui/timePicker';
import { useCan } from '@/features/auth/hooks';
import type { Customer } from '@/features/customers/api';
import { useCustomerLookup } from '@/features/customers/hooks';
import { useVenueOptions } from '@/features/venues/hooks';
import {
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from '@/features/payments/api';
import { useAcceptPaymentFor } from '@/features/payments/hooks';
import { useSlotPrice } from '@/features/venues/prices/hooks';
import type { CalendarVenue } from './api';
import type { Slot } from './slots';
import { useCreateBooking } from './hooks';

const SANA = 'YYYY-MM-DD';
const SOAT = 'HH:mm';

type Values = {
  multiplier: number;
  /**
   * Bu uchtasi faqat stadion yoki vaqt oldindan ma'lum BO'LMAGANDA —
   * ovozli yordamchi uchun. Kalendarda ular katakdan keladi.
   */
  venueId?: string;
  date?: Dayjs;
  time?: Dayjs;
  phone?: string;
  fullName?: string;
  chegirmaBor?: boolean;
  discount?: string;
  note?: string;
  payment?: string;
  paymentMethod?: PaymentMethod;
};

/** Pul SATR holida qoladi (BR-13) — hisob `BigInt` da. */
function ayir(jami: string, chegirma: string | undefined): bigint {
  const qoldiq =
    BigInt(jami) - BigInt(chegirma && chegirma !== '' ? chegirma : '0');
  return qoldiq > 0n ? qoldiq : 0n;
}

/**
 * `slot` — `null` bo'lishi MUMKIN: stadion ma'lum, vaqt esa yo'q.
 * Bu holat faqat ovozli yordamchida uchraydi (nutqda vaqt aytilmagan
 * yoki tanilmagan); oyna u holda sana va soat maydonlarini chiqaradi.
 * Kalendardan kelgan tanlovda slot doim bor.
 */
export type SelectedSlot = { venue: CalendarVenue; slot: Slot | null };

/**
 * Oldindan to'ldirilgan qiymatlar — ovozli yordamchi uchun.
 *
 * Ataylab faqat UCHTA maydon: telefon, davomiylik va to'lov summasi.
 * Chegirma bu yerda YO'Q — uni operator ongli ravishda belgilashi
 * kerak, ovoz orqali jimgina qo'llanib ketmasligi uchun.
 */
export type Boshlangich = {
  phone?: string;
  multiplier?: number;
  payment?: string;
  paymentMethod?: 'CASH' | 'CARD' | 'TRANSFER';
};

/**
 * Tez bron: stadion va vaqt katakdan keladi, foydalanuvchi faqat
 * mijozni ko'rsatadi.
 *
 * Narx frontendda HISOBLANMAYDI — u serverdan `calculate` orqali
 * keladi. Aks holda ikki tomonda ikki xil raqam paydo bo'lish xavfi
 * bor edi. Operator shu yerda darhol to'lov ham qabul qila oladi:
 * mijoz pulni o'yin oldidan beradi va buning uchun bronni qaytadan
 * ochish ortiqcha.
 */
function Form_({
  selected,
  boshlangich,
  stadionTanlovi = false,
  onDone,
}: {
  selected: SelectedSlot;
  boshlangich?: Boshlangich;
  stadionTanlovi?: boolean;
  onDone: () => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const [xato, setXato] = useState<string | null>(null);
  /*
   * Topilgan mijoz QAYSI raqam uchun topilgani bilan birga saqlanadi.
   * Ilgari faqat mijozning o'zi saqlanardi: operator raqamni
   * o'zgartirib, maydondan chiqmasdan Enter bossa, bron avvalgi
   * raqamning egasiga yozilib ketardi.
   */
  const [topilma, setTopilma] = useState<{
    phone: string;
    customer: Customer;
  } | null>(null);
  const [ismSoraladi, setIsmSoraladi] = useState(false);
  const lookup = useCustomerLookup();
  const create = useCreateBooking();

  const can = useCan();
  const tolovQabul = useAcceptPaymentFor();

  const { venue: boshVenue, slot } = selected;
  // Vaqt tanilmagan — operator uni shu oynada o'zi ko'rsatadi.
  const vaqtKerak = slot === null;

  /*
   * Stadion ovozdan noto'g'ri tanilgan bo'lishi mumkin, shuning uchun
   * ovozli oqimda u QOTIRILMAYDI: ro'yxatdan almashtirsa bo'ladi.
   * Ro'yxat kelmaguncha (yoki kalendar oqimida) katakdan kelgan
   * stadion ishlatiladi.
   */
  const venues = useVenueOptions(stadionTanlovi);
  const tanlanganId =
    Form.useWatch('venueId', form) ?? boshVenue.venueId;
  const almashgan = venues.data?.find((v) => v.id === tanlanganId);
  const venueId = stadionTanlovi ? tanlanganId : boshVenue.venueId;
  // Qadam stadionga bog'liq: 30 daqiqalik stadionda davomiylik ham
  // 30 daqiqadan sanaladi.
  const step = almashgan?.slotMinutes ?? boshVenue.slotMinutes;

  const multiplier = Form.useWatch('multiplier', form) ?? 1;
  // BR-04 — chegirma ruxsat talab qiladi. Backend ham tekshiradi;
  // bu yerda maydon umuman ko'rsatilmaydi.
  const chegirmaMumkin = can('discount.grant');
  const belgilandi = Form.useWatch('chegirmaBor', form) ?? false;
  const chegirmaBor = chegirmaMumkin && belgilandi;
  const kiritilganChegirma = Form.useWatch('discount', form);
  // Belgilanmagan bo'lsa chegirma YO'Q: maydonda eski qiymat qolib
  // ketgan bo'lsa ham hisobga olinmaydi. (`useWatch` shart ichida
  // chaqirilmaydi — hook tartibi buzilardi.)
  const chegirma = chegirmaBor ? kiritilganChegirma : undefined;
  const tolov = Form.useWatch('payment', form);

  /*
   * Boshlanish vaqti: katakdan kelgan slot, yoki operator tanlagan
   * sana va soat. Tanlov BRAUZER mintaqasida qaytadi, stadion esa
   * Toshkentda — shuning uchun `tashkentToIso` (BR-12).
   */
  const sana = Form.useWatch('date', form);
  const soat = Form.useWatch('time', form);
  const startsAt =
    slot !== null
      ? slot.startsAt
      : sana && soat
        ? tashkentToIso(`${sana.format(SANA)} ${soat.format(SOAT)}`)
        : null;
  const endsAt =
    startsAt === null
      ? null
      : dayjs(startsAt).add(step * multiplier, 'minute').toISOString();

  // Vaqt tanlanmaguncha narx ham, to'lov maydoni ham bo'lmaydi.
  const narx = useSlotPrice(venueId, startsAt, endsAt);
  // Bazaviy narx qoidasi yo'q stadionda bron ham yaratilmaydi, shuning
  // uchun bu yerda faqat to'lov qismi yashiriladi.
  const jami = narx.data?.totalPrice ?? null;
  const qarz = jami === null ? null : ayir(jami, chegirma);
  const tolovMumkin = can('payment.accept') && qarz !== null;

  const joriyTelefon = (
    Form.useWatch('phone', form) as string | undefined
  )?.trim();
  const topilgan =
    topilma !== null && topilma.phone === joriyTelefon
      ? topilma.customer
      : null;

  async function qidir(): Promise<void> {
    const phone = (form.getFieldValue('phone') as string | undefined)?.trim();
    if (!phone) return;
    setXato(null);
    try {
      const natija = await lookup.mutateAsync({ phone });
      setTopilma(
        natija.customer === null ? null : { phone, customer: natija.customer },
      );
      // Raqam topilmadi: mijozni yaratish uchun ism kerak.
      setIsmSoraladi(natija.customer === null);
    } catch (e) {
      setXato(errorMessage(e));
    }
  }

  async function onFinish(values: Values): Promise<void> {
    setXato(null);
    // Maydonlar majburiy — bu yerga vaqtsiz kelinmaydi.
    if (startsAt === null) return;
    const phone = values.phone?.trim();
    let customerId: string | undefined;

    try {
      if (phone) {
        const mijoz =
          (topilma?.phone === phone ? topilma.customer : null) ??
          (await lookup.mutateAsync({ phone, fullName: values.fullName }))
            .customer;
        if (!mijoz) {
          setIsmSoraladi(true);
          setXato('Bu raqam topilmadi — mijoz ismini kiriting.');
          return;
        }
        customerId = mijoz.id;
      }

      const natija = await create.mutateAsync({
        venueId,
        customerId,
        startsAt,
        endsAt: dayjs(startsAt)
          .add(step * values.multiplier, 'minute')
          .toISOString(),
        discount: (chegirmaBor && values.discount) || undefined,
        note: values.note?.trim() || undefined,
      });

      const summa = values.payment;
      if (tolovMumkin && summa !== undefined && summa !== '' && summa !== '0') {
        try {
          await tolovQabul.mutateAsync({
            bookingId: natija.id,
            input: {
              amount: summa,
              method: values.paymentMethod ?? 'CASH',
            },
          });
          message.success('Bron yaratildi va to‘lov yozildi');
        } catch (e) {
          /*
           * Bron O'CHIRILMAYDI: vaqt band qilingan, mijoz kelmoqda va
           * operator hamma narsani qaytadan kiritishi kerak bo'lardi.
           * Eng ehtimolli sabab — naqd to'lov uchun ochiq smena yo'q.
           */
          message.warning(
            `Bron yaratildi, lekin to‘lov yozilmadi: ${errorMessage(e)} ` +
              'To‘lovni bron oynasidan qo‘shishingiz mumkin.',
          );
        }
      } else {
        message.success('Bron yaratildi');
      }

      // Qora ro'yxat bronni to'smaydi — qaror operatorda, lekin u
      // ogohlantirishni ko'rishi shart.
      if (natija.warnings.includes('CUSTOMER_BLACKLISTED')) {
        message.warning('Mijoz qora ro‘yxatda');
      }
      onDone();
    } catch (e) {
      setXato(errorMessage(e));
    }
  }

  return (
    <>
      {xato !== null && (
        <Alert className="!mb-4" type="error" showIcon message={xato} />
      )}

      {/* Faqat O'ZGARMAS qiymatlar. Almashtirsa bo'ladigani quyida,
          forma maydoni bo'lib turadi. */}
      {(!stadionTanlovi || slot !== null) && (
        <Descriptions
          className="!mb-4"
          column={1}
          size="small"
          items={[
            ...(stadionTanlovi
              ? []
              : [
                  {
                    key: 'stadion',
                    label: 'Stadion',
                    children: boshVenue.name,
                  },
                ]),
            ...(slot === null
              ? []
              : [
                  {
                    key: 'vaqt',
                    label: 'Boshlanishi',
                    children: formatTime(slot.startsAt),
                  },
                ]),
          ]}
        />
      )}

      <Form<Values>
        form={form}
        layout="vertical"
        id="booking-form"
        initialValues={{
          multiplier: 1,
          ...(stadionTanlovi ? { venueId: boshVenue.venueId } : {}),
          ...boshlangich,
        }}
        onFinish={onFinish}
      >
        {stadionTanlovi && (
          <Form.Item
            name="venueId"
            label="Stadion"
            rules={[{ required: true, message: 'Stadionni tanlang' }]}
          >
            <Select
              loading={venues.isPending}
              showSearch
              optionFilterProp="label"
              options={(venues.data ?? []).map((v) => ({
                value: v.id,
                label: v.name,
              }))}
            />
          </Form.Item>
        )}

        {vaqtKerak && (
          <>
            <Form.Item
              name="date"
              label="Sana"
              extra="Ovozdan vaqt tanilmadi — uni qo‘lda ko‘rsating"
              rules={[{ required: true, message: 'Sanani tanlang' }]}
            >
              <DatePicker className="w-full" format={SANA} />
            </Form.Item>

            <Form.Item
              name="time"
              label="Boshlanishi"
              rules={[{ required: true, message: 'Vaqtni tanlang' }]}
            >
              <TimePicker
                className="w-full"
                format={SOAT}
                {...TIME_PICKER_PANEL}
              />
            </Form.Item>
          </>
        )}

        <Form.Item name="multiplier" label="Davomiyligi">
          <Select
            options={[1, 2, 3].map((n) => ({
              value: n,
              label: `${(step * n) / 60} soat`,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="phone"
          label="Mijoz telefoni"
          extra="Bo‘sh qoldirilsa — anonim bron"
        >
          <PhoneInput onBlur={() => void qidir()} />
        </Form.Item>

        {topilgan !== null && (
          <Alert
            className="!mb-4"
            type="success"
            showIcon
            message={topilgan.fullName}
          />
        )}

        {ismSoraladi && (
          <Form.Item
            name="fullName"
            label="Mijoz ismi"
            extra="Bu raqam bazada yo‘q — yangi mijoz yaratiladi"
            rules={[{ required: true, message: 'Ismni kiriting' }]}
          >
            <Input />
          </Form.Item>
        )}

        <Form.Item name="note" label="Izoh">
          <Input maxLength={500} />
        </Form.Item>

        {tolovMumkin && (
          <>
            <Form.Item
              name="payment"
              label="To‘lov"
              extra={
                <span>
                  {`Shu vaqt uchun: ${formatMoney(jami)}`}
                  {qarz !== null && jami !== null && BigInt(jami) !== qarz
                    ? ` · chegirmadan keyin: ${formatMoney(qarz.toString())}`
                    : ''}
                </span>
              }
              rules={[
                {
                  validator: (_q, qiymat: string | undefined) =>
                    qiymat === undefined ||
                    qiymat === '' ||
                    (qarz !== null && BigInt(qiymat) <= qarz)
                      ? Promise.resolve()
                      : Promise.reject(
                          new Error('Summa qarzdan ko‘p bo‘lishi mumkin emas'),
                        ),
                },
              ]}
            >
              <MoneyInput />
            </Form.Item>

            {tolov !== undefined && tolov !== '' && (
              <Form.Item
                name="paymentMethod"
                label="To‘lov usuli"
                initialValue="CASH"
              >
                <Select options={PAYMENT_METHOD_OPTIONS} />
              </Form.Item>
            )}
          </>
        )}

        {chegirmaMumkin && (
          <>
            <Form.Item
              name="chegirmaBor"
              valuePropName="checked"
              className="!mb-2"
            >
              <Checkbox
                onChange={() => {
                  // Belgi olib tashlanganda qiymat TOZALANADI —
                  // ko'rinmaydigan chegirma jimgina qo'llanib ketmasligi
                  // kerak.
                  form.setFieldValue('discount', undefined);
                  // To'lov chegarasi chegirmaga bog'liq: eski xato qolib
                  // ketmasligi uchun maydon qayta tekshiriladi.
                  void form.validateFields(['payment']).catch(() => undefined);
                }}
              >
                Chegirma berish
              </Checkbox>
            </Form.Item>

            {chegirmaBor && (
              <Form.Item
                name="discount"
                label="Chegirma"
                rules={[
                  {
                    // Backend ham rad etadi (`BOOKING_DISCOUNT_EXCEEDS_PRICE`),
                    // lekin xato yuborishdan OLDIN maydon yonida ko'rinsin.
                    validator: (_q, qiymat: string | undefined) =>
                      qiymat === undefined ||
                      qiymat === '' ||
                      jami === null ||
                      BigInt(qiymat) <= BigInt(jami)
                        ? Promise.resolve()
                        : Promise.reject(
                            new Error('Chegirma bron summasidan katta'),
                          ),
                  },
                ]}
              >
                <MoneyInput
                  onChange={() => {
                    void form
                      .validateFields(['payment'])
                      .catch(() => undefined);
                  }}
                />
              </Form.Item>
            )}
          </>
        )}
      </Form>
    </>
  );
}

export function BookingFormModal({
  selected,
  boshlangich,
  stadionTanlovi = false,
  title = 'Yangi bron',
  onClose,
}: {
  selected: SelectedSlot | null;
  boshlangich?: Boshlangich;
  /** Stadionni almashtirsa bo'ladimi (ovozli yordamchi uchun). */
  stadionTanlovi?: boolean;
  title?: string;
  onClose: () => void;
}) {
  return (
    <Modal
      open={selected !== null}
      title={title}
      okText="Yaratish"
      cancelText="Bekor qilish"
      onCancel={onClose}
      // Oynada endi narx, to'lov va chegirma ham bor — standart 520px
      // da maydonlar siqilib qolardi. Telefonda ekran kengligiga tushadi.
      width="min(640px, 94vw)"
      okButtonProps={{ htmlType: 'submit', form: 'booking-form' }}
      destroyOnHidden
    >
      {selected !== null && (
        <Form_
          selected={selected}
          boshlangich={boshlangich}
          stadionTanlovi={stadionTanlovi}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}
