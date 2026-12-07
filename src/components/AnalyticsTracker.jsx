import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { initAnalytics, trackPageview, trackEvent, isAnalyticsEnabled } from '../lib/analytics.js';
import { captureInboundAttribution, parseAttributionParams } from '../lib/uaAttribution.js';

/**
 * Mount once inside the Router. Bootstraps gtag on first render, then
 * fires a pageview on every route change and records first-party UA attribution.
 */
export default function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    if (isAnalyticsEnabled()) initAnalytics();
  }, []);

  useEffect(() => {
    if (location.search) {
      const parsed = parseAttributionParams(location.search);
      if (parsed) {
        captureInboundAttribution(location.search);
        trackEvent('ua_ad_landing', parsed);
      }
    }
    if (!isAnalyticsEnabled()) return;
    // Small delay so document.title has updated after route render
    const id = setTimeout(() => {
      trackPageview(location.pathname + location.search, document.title);
    }, 50);
    return () => clearTimeout(id);
  }, [location.pathname, location.search]);

  return null;
}
