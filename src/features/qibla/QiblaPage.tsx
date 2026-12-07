import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { qiblaBearing } from '../../lib/qibla';

type CompassState = 'idle' | 'active' | 'denied' | 'unsupported';

type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

const CARDINALS = [
  { label: 'ش', className: 'left-1/2 top-3 -translate-x-1/2' },
  { label: 'ج', className: 'bottom-3 left-1/2 -translate-x-1/2' },
  { label: 'غ', className: 'left-3 top-1/2 -translate-y-1/2' },
  { label: 'ق', className: 'right-3 top-1/2 -translate-y-1/2' },
];

export function QiblaPage() {
  const city = useSettings((s) => s.city);
  const bearing = (qiblaBearing(city.lat, city.lng) + 360) % 360;
  const [heading, setHeading] = useState<number | null>(null);
  const [state, setState] = useState<CompassState>('idle');
  const [started, setStarted] = useState(false);
  const listener = useRef<((event: DeviceOrientationEvent) => void) | null>(null);

  useEffect(() => {
    if (!started) return;
    const supported =
      typeof window !== 'undefined' &&
      ('DeviceOrientationEvent' in window || 'ondeviceorientationabsolute' in window);
    if (!supported) {
      setState('unsupported');
      return;
    }

    const onOrientation = (event: DeviceOrientationEvent) => {
      const e = event as CompassEvent;
      let value: number | null = null;
      if (typeof e.webkitCompassHeading === 'number') value = e.webkitCompassHeading;
      else if (typeof e.alpha === 'number') value = 360 - e.alpha;
      if (value === null || Number.isNaN(value)) return;
      setHeading(value);
      setState('active');
    };

    listener.current = onOrientation;
    const absoluteSupported = 'ondeviceorientationabsolute' in window;
    if (absoluteSupported) window.addEventListener('deviceorientationabsolute', onOrientation, true);
    else window.addEventListener('deviceorientation', onOrientation, true);

    return () => {
      if (listener.current) {
        window.removeEventListener('deviceorientationabsolute', listener.current, true);
        window.removeEventListener('deviceorientation', listener.current, true);
        listener.current = null;
      }
    };
  }, [started]);

  const start = async () => {
    const requestPermission = (
      window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    )?.requestPermission;
    if (typeof requestPermission === 'function') {
      try {
        const result = await requestPermission();
        if (result !== 'granted') {
          setState('denied');
          return;
        }
      } catch {
        setState('denied');
        return;
      }
    }
    setStarted(true);
  };

  const rotation = heading === null ? bearing : bearing - heading;

  return (
    <div className="fade-up space-y-3">
      <PageHeader to="/" title="اتجاه القبلة" subtitle={`محسوبة من ${city.name}`} />

      <Card className="text-center">
        <div className="relative mx-auto my-2 grid h-[260px] w-[260px] place-items-center">
          <div className="absolute inset-0 rounded-full border border-line bg-surface-2" />
          <div className="absolute inset-[10px] rounded-full border border-line/70" />

          <div
            className="absolute inset-0 transition-transform duration-200 ease-[var(--ease)]"
            style={{ transform: `rotate(${heading === null ? 0 : -heading}deg)` }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <span
                key={i}
                aria-hidden
                className={
                  'absolute left-1/2 top-[10px] w-px -translate-x-1/2 origin-bottom bg-line-strong ' +
                  (i % 6 === 0 ? 'h-3' : 'h-1.5')
                }
                style={{ transform: `rotate(${i * 15}deg) translateY(0)`, transformOrigin: '50% 120px' }}
              />
            ))}
            {CARDINALS.map((item) => (
              <span
                key={item.label}
                className={'absolute text-[12px] font-medium text-muted ' + item.className}
              >
                {item.label}
              </span>
            ))}
          </div>

          <div
            className="absolute inset-0 transition-transform duration-200 ease-[var(--ease)]"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            <div className="absolute left-1/2 top-1/2 h-[86px] w-[3px] -translate-x-1/2 -translate-y-full rounded-full bg-accent" />
            <div className="absolute left-1/2 top-[calc(50%-92px)] grid h-7 w-7 -translate-x-1/2 place-items-center rounded-full bg-gold text-bg">
              <Icon name="pin" size={14} />
            </div>
          </div>

          <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-ink/60" />
        </div>

        <p className="num mt-1 text-[26px] font-bold leading-none text-accent">
          {toArabicDigits(Math.round(bearing))}°
        </p>
        <p className="mt-1 text-[11.5px] text-muted">من الشمال، في اتجاه عقارب الساعة</p>

        {state === 'idle' && (
          <button
            type="button"
            onClick={start}
            className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-md)] bg-accent px-5 text-[13.5px] font-semibold text-white active:opacity-90"
          >
            <Icon name="compass" size={17} />
            شغّل البوصلة
          </button>
        )}
        {state === 'active' && heading !== null && (
          <p className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-accent-soft px-3 text-[12px] text-accent">
            <Icon name="compass" size={14} />
            البوصلة شغالة · اتجاهك {toArabicDigits(Math.round(heading))}°
          </p>
        )}
        {state === 'denied' && (
          <p className="mt-3 rounded-[var(--radius-md)] border border-danger/40 bg-danger-soft p-2.5 text-[12px] leading-relaxed text-danger">
            المتصفح رفض إذن البوصلة. افتح الإذن من إعدادات الموقع وجرب تاني.
          </p>
        )}
        {state === 'unsupported' && (
          <p className="mt-3 rounded-[var(--radius-md)] border border-line bg-surface-2 p-2.5 text-[12px] leading-relaxed text-muted">
            الجهاز ده مفيهوش حساس بوصلة، استخدم الزاوية فوق.
          </p>
        )}
      </Card>

      <Card className="text-[11.5px] leading-relaxed text-muted">
        الزاوية محسوبة من إحداثيات مدينتك. لو البوصلة مش دقيقة، ابعد الموبايل عن أي حاجة معدنية وحرّكه
        على شكل ٨ مرة واحدة.
      </Card>
    </div>
  );
}
