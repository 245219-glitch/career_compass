import { useEffect, useRef, useState } from 'react';

// Shows a wide page at a smaller scale inside a card (used for the portfolio mini preview).
function ScaledFrame({ children, width = 1000, height = 300 }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => setScale(el.clientWidth / width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div className="scale-frame" ref={ref} style={{ height: height * scale }}>
      <div className="scale-inner" style={{ width, transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}

export default ScaledFrame;
