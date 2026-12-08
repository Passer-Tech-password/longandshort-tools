/**
 * Price alert evaluation.
 *
 * Runs on a schedule, reads every active alert (across all users) and compares
 * the target against the LIVE price from a configured provider. When a target
 * is reached the alert is deactivated and a notification document is written,
 * which in turn triggers the push dispatcher.
 *
 * Prices are never fabricated: if a provider is unavailable or a symbol is
 * unmapped, the alert is simply left untouched for the next run.
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore } from 'firebase-admin/firestore';
import { ALERT_EVALUATION_MINUTES } from '../config';
import { fetchPrice } from '../market-data/prices';

const MAX_ALERTS_PER_RUN = 200;

export const evaluatePriceAlerts = onSchedule(
  { schedule: `every ${ALERT_EVALUATION_MINUTES} minutes`, timeZone: 'UTC' },
  async () => {
    const db = getFirestore();
    const snapshot = await db
      .collectionGroup('alerts')
      .where('active', '==', true)
      .limit(MAX_ALERTS_PER_RUN)
      .get();

    const priceCache = new Map<string, number | null>();
    const batch = db.batch();
    let triggered = 0;

    for (const doc of snapshot.docs) {
      const alert = doc.data() as {
        symbol?: unknown;
        type?: unknown;
        targetPrice?: unknown;
      };
      const symbol = typeof alert.symbol === 'string' ? alert.symbol : null;
      const target = typeof alert.targetPrice === 'number' ? alert.targetPrice : null;
      const type = typeof alert.type === 'string' ? alert.type : null;
      if (!symbol || target === null || !type) continue;

      let price = priceCache.get(symbol);
      if (price === undefined) {
        price = await fetchPrice(symbol);
        priceCache.set(symbol, price);
      }
      if (price === null) continue;

      const reached =
        type === 'price-above'
          ? price >= target
          : type === 'price-below'
            ? price <= target
            : false;
      if (!reached) continue;

      const userId = doc.ref.parent.parent?.id;
      if (!userId) continue;

      const now = Date.now();
      const direction = type === 'price-above' ? 'rose above' : 'fell below';
      batch.update(doc.ref, { active: false, triggeredAt: now });
      batch.set(db.collection('users').doc(userId).collection('notifications').doc(), {
        userId,
        category: 'price',
        title: `${symbol} alert triggered`,
        body: `${symbol} ${direction} your target of ${target}. Last price ${price}.`,
        read: false,
        createdAt: now,
        link: `/markets/chart?symbol=${encodeURIComponent(symbol)}`,
      });
      triggered += 1;
    }

    if (triggered > 0) await batch.commit();
    console.log(`evaluatePriceAlerts: triggered ${triggered} of ${snapshot.size} active alert(s).`);
  }
);
