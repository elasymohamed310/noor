import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { toBlob } from 'html-to-image';

export interface SharePayload {
  text: string;
  reference?: string;
  kind: 'ayah' | 'dhikr' | 'hadith';
}

const FILENAME = 'noor.png';

async function download(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILENAME;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function useShareImage() {
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const nodeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!payload) return;
    const node = nodeRef.current;
    if (!node) return;
    let cancelled = false;

    (async () => {
      try {
        await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
        const blob = await toBlob(node, {
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          width: node.offsetWidth,
          height: node.offsetHeight,
        });
        if (!blob || cancelled) return;
        const file = new File([blob], FILENAME, { type: 'image/png' });
        const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
        if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
          await nav.share({ files: [file], title: 'نور' });
        } else {
          await download(blob);
        }
      } catch {
        // المستخدم قفل نافذة المشاركة أو المتصفح رفض — مفيش حاجة نعملها
      } finally {
        if (!cancelled) setPayload(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [payload]);

  const share = useCallback((next: SharePayload) => setPayload(next), []);

  const overlay = payload
    ? createPortal(
        <div
          aria-hidden
          style={{ position: 'fixed', top: 0, left: -10000, zIndex: -1, pointerEvents: 'none' }}
        >
          <ShareCard payload={payload} nodeRef={nodeRef} />
        </div>,
        document.body,
      )
    : null;

  return { share, overlay };
}

function ShareCard({
  payload,
  nodeRef,
}: {
  payload: SharePayload;
  nodeRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={nodeRef}
      dir="rtl"
      style={{
        width: 360,
        padding: 22,
        background: '#ffffff',
        fontFamily: '"Noto Kufi Arabic", system-ui, sans-serif',
        color: '#1f2a28',
      }}
    >
      <div
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          border: '1px solid #d8e6e3',
          background: '#f6faf9',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            background: 'linear-gradient(135deg,#0f766e,#0b5d57)',
            color: '#ffffff',
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700 }}>نور</span>
          <span style={{ fontSize: 10.5, opacity: 0.85 }}>
            {payload.kind === 'ayah' ? 'من القرآن الكريم' : payload.kind === 'hadith' ? 'حديث' : 'ذكر'}
          </span>
        </div>

        <div style={{ padding: '20px 16px 14px' }}>
          <p
            style={{
              margin: 0,
              fontSize: payload.text.length > 220 ? 15 : 17.5,
              lineHeight: 2.05,
              textAlign: 'center',
              whiteSpace: 'pre-wrap',
            }}
          >
            {payload.text}
          </p>

          {payload.reference && (
            <p
              style={{
                margin: '14px 0 0',
                fontSize: 11.5,
                color: '#0f766e',
                textAlign: 'center',
                fontWeight: 600,
              }}
            >
              {payload.reference}
            </p>
          )}
        </div>

        <div
          style={{
            borderTop: '1px solid #d8e6e3',
            padding: '8px 16px',
            textAlign: 'center',
            fontSize: 9.5,
            color: '#6b7d79',
          }}
        >
          تطبيق نور — مواقيت وأذكار ومصحف
        </div>
      </div>
    </div>
  );
}
