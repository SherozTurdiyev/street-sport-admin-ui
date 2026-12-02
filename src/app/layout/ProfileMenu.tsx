import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Button, Dropdown, Typography } from 'antd';
import { Link } from 'react-router';
import { useAuth } from '@/features/auth/hooks';
import { displayPhone } from '@/shared/format/phone';
import { figma } from '@/shared/theme/tokens';

/** Ism va familiyaning bosh harflari — avatar rasmi API da yo'q. */
function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

/**
 * Sarlavhadagi hisob menyusi.
 *
 * Ilgari bu blok yon panelning TAGIDA turardi: u ekranning eng past
 * nuqtasi va menyu uzayganda ko'rinmay qolardi. Sarlavhada esa u har
 * doim ko'zda — va yon panel yopilganda ham yo'qolmaydi.
 *
 * Telefon raqami menyu ichida qoladi: u foydalanuvchiga QAYSI hisob
 * bilan kirganini aytadi, lekin sarlavhada doim turishga arzimaydi.
 */
export function ProfileMenu() {
  const { me, logout } = useAuth();

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: 'hisob',
            type: 'group',
            label: (
              <div className="py-1">
                <div className="truncate">
                  <Typography.Text strong style={{ fontSize: 14 }}>
                    {me?.fullName}
                  </Typography.Text>
                </div>
                <div
                  className="truncate"
                  style={{ color: figma.textMuted, fontSize: 12 }}
                >
                  {displayPhone(me?.phone)}
                </div>
              </div>
            ),
          },
          {
            key: 'profil',
            icon: <UserOutlined aria-hidden />,
            // Profilga yagona kirish yo'li.
            label: <Link to="/profile">Profil</Link>,
          },
          { key: 'ajratgich', type: 'divider' },
          {
            key: 'chiqish',
            icon: <LogoutOutlined aria-hidden />,
            label: 'Chiqish',
            onClick: () => void logout(),
          },
        ],
      }}
    >
      <Button
        type="text"
        aria-label="Hisob menyusi"
        className="!flex !h-auto items-center gap-2 !px-1 !py-1"
      >
        <Avatar size={32} style={{ border: `1px solid ${figma.primary}` }}>
          {me ? initials(me.fullName) : ''}
        </Avatar>
        {/* Tor ekranda faqat avatar qoladi — sarlavhada joy kam. */}
        <span className="hidden max-w-[160px] truncate sm:inline">
          {me?.fullName}
        </span>
      </Button>
    </Dropdown>
  );
}
