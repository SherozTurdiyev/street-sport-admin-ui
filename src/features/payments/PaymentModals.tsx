import { useState } from 'react';
import { Alert, App, Form, Input, Modal, Select } from 'antd';
import { errorMessage } from '@/shared/api/error-handler';
import { formatMoney } from '@/shared/format/money';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { formatDateTime } from '@/shared/format/time';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  type BookingBalance,
  type Payment,
  type PaymentMethod,
} from './api';
import { useAcceptPayment, useRefundPayment } from './hooks';

type PaymentValues = {
  amount: string;
  method: PaymentMethod;
  reason?: string;
};

/**
 * Summa OLDINDAN to'ldiriladi — qolgan qarz bilan. Kassada eng ko'p
 * uchraydigan holat "hammasini to'ladi", ya'ni odam raqamni qayta
 * yozmasligi kerak.
 */
export function AcceptPaymentModal({
  bookingId,
  balance,
  open,
  onClose,
}: {
  bookingId: string;
  balance: BookingBalance;
  open: boolean;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<PaymentValues>();
  const [xato, setXato] = useState<string | null>(null);
  const accept = useAcceptPayment(bookingId);

  return (
    <Modal
      open={open}
      title="To‘lov qabul qilish"
      okText="Qabul qilish"
      cancelText="Bekor qilish"
      confirmLoading={accept.isPending}
      onOk={() => void form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      {xato !== null && (
        <Alert className="!mb-4" type="error" showIcon message={xato} />
      )}
      <Alert
        className="!mb-4"
        type="info"
        showIcon
        message={`Qolgan qarz: ${formatMoney(balance.debt)}`}
        description="Qarzdan ko‘p to‘lov qabul qilinmaydi — ortiqcha to‘lov (avans) hozircha yo‘q."
      />
      <Form<PaymentValues>
        form={form}
        layout="vertical"
        initialValues={{ amount: balance.debt, method: 'CASH' }}
        onFinish={(values) =>
          void accept
            .mutateAsync(values)
            .then(() => {
              message.success('To‘lov qabul qilindi');
              onClose();
            })
            .catch((e: unknown) => setXato(errorMessage(e)))
        }
      >
        <Form.Item
          name="amount"
          label="Summa"
          rules={[{ required: true, message: 'Summani kiriting' }]}
        >
          <MoneyInput autoFocus />
        </Form.Item>
        <Form.Item name="method" label="To‘lov usuli">
          {/* Naqd ochiq smenani talab qiladi — server aytadi, biz
              oldindan taxmin qilmaymiz. */}
          <Select options={PAYMENT_METHOD_OPTIONS} />
        </Form.Item>
        <Form.Item name="reason" label="Izoh">
          <Input placeholder="Ixtiyoriy" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

type RefundValues = {
  amount: string;
  method: PaymentMethod;
  reason: string;
  reversesPaymentId?: string;
};

export function RefundModal({
  bookingId,
  balance,
  payments,
  open,
  onClose,
}: {
  bookingId: string;
  balance: BookingBalance;
  payments: Payment[];
  open: boolean;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<RefundValues>();
  const [xato, setXato] = useState<string | null>(null);
  const refund = useRefundPayment(bookingId);

  /*
   * Har bir to'lovdan HALI qancha qaytarish mumkin: backend bitta
   * to'lovga bog'langan qaytarishlar yig'indisi uning summasidan
   * oshishini rad etadi (`REFUND_EXCEEDS_PAID`). Qoldig'i nol bo'lgan
   * to'lov ro'yxatda o'chirilgan holda turadi.
   */
  const qoldiq = new Map<string, bigint>();
  for (const p of payments) {
    if (p.type === 'PAYMENT') {
      qoldiq.set(p.id, (qoldiq.get(p.id) ?? 0n) + BigInt(p.amount));
    }
  }
  for (const p of payments) {
    if (p.type === 'REFUND' && p.reversesPaymentId !== null) {
      const joriy = qoldiq.get(p.reversesPaymentId);
      if (joriy !== undefined) {
        qoldiq.set(p.reversesPaymentId, joriy - BigInt(p.amount));
      }
    }
  }
  const aslTolovlar = payments
    .filter((p) => p.type === 'PAYMENT')
    .map((p) => {
      const mumkin = qoldiq.get(p.id) ?? 0n;
      return {
        value: p.id,
        disabled: mumkin <= 0n,
        label:
          `${formatMoney(p.amount)} · ${PAYMENT_METHOD_LABELS[p.method]} · ` +
          `${formatDateTime(p.paidAt)}` +
          (mumkin < BigInt(p.amount)
            ? ` (qaytarish mumkin: ${formatMoney(mumkin.toString())})`
            : ''),
      };
    });

  const tanlanganTolov = Form.useWatch('reversesPaymentId', form);
  /** Summaning yuqori chegarasi: bron bo'yicha yoki tanlangan to'lov bo'yicha. */
  const chegara =
    tanlanganTolov === undefined || tanlanganTolov === null
      ? BigInt(balance.paid)
      : (qoldiq.get(tanlanganTolov) ?? 0n);

  return (
    <Modal
      open={open}
      title="To‘lovni qaytarish"
      okText="Qaytarish"
      cancelText="Bekor qilish"
      okButtonProps={{ danger: true, loading: refund.isPending }}
      onOk={() => void form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      {xato !== null && (
        <Alert className="!mb-4" type="error" showIcon message={xato} />
      )}
      {/* Asl yozuv o'chirilmaydi — buni aytib qo'yish kerak, aks holda
          "to'lovni bekor qildim" deb o'ylanardi. */}
      <Alert
        className="!mb-4"
        type="info"
        showIcon
        message={`To‘langan: ${formatMoney(balance.paid)}`}
        description="Qaytarish alohida yozuv sifatida qo‘shiladi. Asl to‘lov tarixda o‘zgarishsiz qoladi."
      />
      <Form<RefundValues>
        form={form}
        layout="vertical"
        initialValues={{ amount: balance.paid, method: 'CASH' }}
        onFinish={(values) =>
          void refund
            .mutateAsync(values)
            .then(() => {
              message.success('Qaytarildi');
              onClose();
            })
            .catch((e: unknown) => setXato(errorMessage(e)))
        }
      >
        <Form.Item
          name="amount"
          label="Summa"
          dependencies={['reversesPaymentId']}
          rules={[
            { required: true, message: 'Summani kiriting' },
            {
              validator: (_q, qiymat: string | undefined) =>
                qiymat === undefined ||
                qiymat === '' ||
                (BigInt(qiymat) > 0n && BigInt(qiymat) <= chegara)
                  ? Promise.resolve()
                  : Promise.reject(
                      new Error(
                        `Ko‘pi bilan ${formatMoney(chegara.toString())} qaytarish mumkin`,
                      ),
                    ),
            },
          ]}
        >
          <MoneyInput autoFocus />
        </Form.Item>
        <Form.Item name="method" label="Qaytarish usuli">
          <Select options={PAYMENT_METHOD_OPTIONS} />
        </Form.Item>
        <Form.Item
          name="reason"
          label="Sabab"
          rules={[
            { required: true, whitespace: true, message: 'Sababni yozing' },
            // Backend 3–300 belgi qabul qiladi.
            { min: 3, message: 'Sabab kamida 3 belgi bo‘lsin' },
          ]}
        >
          <Input
            maxLength={300}
            placeholder="Masalan: yarim soat kech boshlandi"
          />
        </Form.Item>
        <Form.Item name="reversesPaymentId" label="Qaysi to‘lov uchun">
          <Select
            options={aslTolovlar}
            allowClear
            placeholder="Ixtiyoriy"
            onChange={(id?: string) => {
              // Pul odatda qanday kelgan bo'lsa, shunday qaytadi.
              const asl = payments.find((p) => p.id === id);
              if (asl) form.setFieldValue('method', asl.method);
            }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
