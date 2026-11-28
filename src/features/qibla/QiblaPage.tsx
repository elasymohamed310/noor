import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { qiblaBearing } from '../../lib/qibla';

type CompassState = 'idle' | 'active' | 'denied' | 'unsupported';

type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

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
      <Card className="text-center">
        <p className="text-[13px] text-muted">اتجاه القبلة من {city.name}</p>

        <div className="relative mx-auto my-5 h-60 w-60 rounded-full border border-line bg-bg">
          <div
            className="absolute inset-0 transition-transform duration-200"
            style={{ transform: `rotate(${heading === null ? 0 : -heading}deg)` }}
          >
            <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[12px] text-muted">ش</span>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[12px] text-muted">ج</span>
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[12px] text-muted">غ</span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[12px] text-muted">ق</span>
          </div>

          <div className="absolute inset-0" style={{ transform: `rotate(${rotation}deg)` }}>
            <div className="absolute left-1/2 top-[16%] h-[34%] w-[3px] -translate-x-1/2 rounded-full bg-accent" />
            <div className="absolute left-1/2 top-[10%] h-4 w-4 -translate-x-1/2 rounded-[4px] bg-gold" />
          </div>

          <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/50" />
        </div>

        <p className="num text-[22px] font-bold text-accent">{toArabicDigits(Math.round(bearing))}°</p>

        {state === 'idle' && (
          <button
            type="button"
            onClick={start}
            className="mt-3 rounded-[14px] bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white"
          >
            شغّل البوصلة
          </button>
        )}
        {state === 'active' && heading !== null && (
          <p className="mt-2 text-[12px] text-muted">
            بوصلة الجهاز شغالة · {toArabicDigits(Math.round(heading))}°
          </p>
        )}
        {state === 'denied' && (
          <p className="mt-2 text-[12px] text-danger">
            المتصفح رفض إذن البوصلة. افتح الإذن من إعدادات الموقع وجرب تاني.
          </p>
        )}
        {state === 'unsupported' && (
          <p className="mt-2 text-[12px] text-danger">الجهاز ده مفيهوش حساس بوصلة، استخدم الزاوية فوق.</p>
        )}

        <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
          الزاوية محسوبة من إحداثيات مدينتك. لو البوصلة مش دقيقة، قرّب الموبايل من حاجة معدنية بعيدة
          وحرّكه على شكل ٨.
        </p>
      </Card>
    </div>
  );
}
