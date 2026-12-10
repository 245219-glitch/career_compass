import { CompassLogo } from './publicIcons.jsx';
import { MESSAGES } from '../../constants/messages.js';

// Laptop, books and graduation cap drawn with CSS and SVG (no image files needed). Decorative only.
function HeroIllustration() {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg className="hero-orbit" viewBox="0 0 520 420"><defs><linearGradient id="orb" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#ffb878" stopOpacity=".15" /></linearGradient></defs>
        <ellipse cx="270" cy="230" rx="240" ry="86" fill="none" stroke="url(#orb)" strokeWidth="5" transform="rotate(-14 270 230)" />
      </svg>
      <span className="spark s1">✦</span><span className="spark s2">✦</span><span className="spark s3">✦</span>
      <div className="books">
        <div className="book b-a"><span>Learn</span></div>
        <div className="book b-b"><span>Plan</span></div>
        <div className="book b-c"><span>Grow</span></div>
      </div>
      <div className="laptop">
        <div className="screen">
          <div className="screen-inner"><CompassLogo size={64} /><b>CareerCompass</b><small>{MESSAGES.tagline}</small></div>
        </div>
        <div className="deck"></div>
      </div>
      <svg className="grad-cap" viewBox="0 0 160 110"><path d="M80 8 6 40l74 32 74-32z" fill="#2c2420" /><path d="M36 58v26c0 10 20 20 44 20s44-10 44-20V58L80 74z" fill="#3a302a" /><path d="M80 40v52" stroke="#e0a25a" strokeWidth="3" /><path d="M148 44v38" stroke="#e0a25a" strokeWidth="3" /><circle cx="148" cy="88" r="6" fill="#e0a25a" /></svg>
    </div>
  );
}

export default HeroIllustration;
