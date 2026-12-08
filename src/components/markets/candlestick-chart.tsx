'use client';

import { useEffect, useRef } from 'react';
import {
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { Candle } from '@/types/market';

export interface OverlayLine {
  label: string;
  color: string;
  values: (number | null)[];
}

/**
 * Candlestick chart with optional indicator overlays.
 * Renders only supplied candles — no synthetic data is ever drawn.
 */
export function CandlestickChart({
  candles,
  overlays = [],
  height = 320,
}: {
  candles: Candle[];
  overlays?: OverlayLine[];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeries = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lineSeries = useRef<ISeriesApi<'Line'>[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#AAB8C5',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(52,68,82,0.35)' },
        horzLines: { color: 'rgba(52,68,82,0.35)' },
      },
      rightPriceScale: { borderColor: '#344452' },
      timeScale: { borderColor: '#344452', timeVisible: true, secondsVisible: false },
      crosshair: { mode: 1 },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });
    chartRef.current = chart;

    const series = chart.addCandlestickSeries({
      upColor: '#16A36A',
      downColor: '#E04F5F',
      borderUpColor: '#16A36A',
      borderDownColor: '#E04F5F',
      wickUpColor: '#16A36A',
      wickDownColor: '#E04F5F',
    });
    candleSeries.current = series;

    const onResize = () => chart.applyOptions({ width: containerRef.current?.clientWidth ?? undefined });
    onResize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      chart.remove();
      chartRef.current = null;
      candleSeries.current = null;
      lineSeries.current = [];
    };
  }, [height]);

  // Update candles
  useEffect(() => {
    if (!candleSeries.current) return;
    candleSeries.current.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  // Update overlays
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    lineSeries.current.forEach((s) => chart.removeSeries(s));
    lineSeries.current = [];

    for (const overlay of overlays) {
      const line = chart.addLineSeries({ color: overlay.color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
      line.setData(
        overlay.values
          .map((v, i) => (v === null ? null : { time: candles[i]?.time as UTCTimestamp, value: v }))
          .filter((p): p is { time: UTCTimestamp; value: number } => p !== null && p.time !== undefined)
      );
      lineSeries.current.push(line);
    }
  }, [overlays, candles]);

  return <div ref={containerRef} className="w-full" aria-label="Price chart" role="img" />;
}
