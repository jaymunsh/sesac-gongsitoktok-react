import { useState } from 'react';

/**
 * 기업 로고 사각 썸네일.
 *
 * - `logoUrl` 이 있으면 정사각형으로 contain (잘림 없음, 비율 보존). 흰 배경 + 옅은 테두리로 다양한 로고 톤과 카드 배경의 대비 안정화.
 * - `logoUrl` 이 없거나 `<img>` 로드 실패면 `corpName` 머리글자 2자 fallback (CompanyPage 헤더의 동일 패턴).
 * - 부모 카드 안에서 `flex-shrink-0` 으로 사이즈 유지. 호출 측에서 `gap` 만 챙기면 됨.
 *
 * 사이즈는 `size` props 로 조정 (기본 40px = `h-10 w-10`). 너무 작으면 로고가 식별 안 되고 너무 크면 카드 균형이 깨져서 마이페이지·메인페이지 모두 이 수준이 적당.
 */
interface CompanyLogoProps {
  logoUrl: string | null | undefined;
  corpName: string;
  size?: number;
  className?: string;
}

export default function CompanyLogo({
  logoUrl,
  corpName,
  size = 40,
  className = '',
}: CompanyLogoProps) {
  const [broken, setBroken] = useState(false);
  const showImage = !!logoUrl && !broken;

  const boxStyle: React.CSSProperties = {
    width: size,
    height: size,
  };

  return (
    <div
      style={boxStyle}
      className={`
        flex-shrink-0 flex items-center justify-center
        rounded-lg bg-white border border-slate-100 overflow-hidden
        ${className}
      `}
      aria-label={corpName}
      title={corpName}
    >
      {showImage ? (
        <img
          src={logoUrl!}
          alt={corpName}
          onError={() => setBroken(true)}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <span className="text-[11px] font-bold text-green-700 select-none">
          {corpName.slice(0, 2)}
        </span>
      )}
    </div>
  );
}
