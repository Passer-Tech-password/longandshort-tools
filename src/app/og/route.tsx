import { ImageResponse } from 'next/og';
import { APP_NAME } from '@/constants/app';

/**
 * Static Open Graph / Twitter card image served at a stable URL (`/og`).
 * Rendered with the edge runtime, which avoids the Node asset-resolution
 * failure that occurs on Windows project paths containing `&`.
 */
export const runtime = 'edge';

const SIZE = { width: 1200, height: 630 };

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: '#0B1014',
          padding: '72px',
          fontFamily: 'sans-serif',
          color: '#E6EDF3',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              width: 64,
              height: 64,
              borderRadius: 16,
              background: '#101820',
              border: '2px solid #344452',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#16A36A',
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            L&amp;S
          </div>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, letterSpacing: 1 }}>{APP_NAME}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }}>
            Plan every trade with precision.
          </div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 28, color: '#9AA8B4' }}>
            Trading calculators · Market analysis · Risk management
          </div>
          <div style={{ display: 'flex', marginTop: 40, width: 220, height: 6, background: '#16A36A', borderRadius: 3 }} />
        </div>
      </div>
    ),
    {
      ...SIZE,
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    }
  );
}
