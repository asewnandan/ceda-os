import { Component, createElement as h, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

// Een Spline-scène als voorbeeld van smaak. Laadt de scène van spline.design: zonder internet blijft er een melding staan.
const Spline = lazy(() => import('@splinetool/react-spline'));

class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? h('p', { className: 'spline-msg' }, 'Scène niet geladen (geen verbinding?)') : this.props.children; }
}

export function mountSpline(el, scene) {
  createRoot(el).render(
    h(Fallback, null, h(Suspense, { fallback: h('p', { className: 'spline-msg' }, 'Laden…') }, h(Spline, { scene, style: { width: '100%', height: '100%' } }))),
  );
}
