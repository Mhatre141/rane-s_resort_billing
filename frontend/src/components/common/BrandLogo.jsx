import React, { useState } from 'react';
import { Waves } from 'lucide-react';

/**
 * BrandLogo Component
 * Reusable resort logo that attempts to load the official asset from /assets/ranes-resort-logo.png
 * Falls back gracefully to an elegant, typography-driven coastal emblem when no image file is found.
 */
export default function BrandLogo({ size = 'md', showSubtitle = true, className = '' }) {
  const [imageError, setImageError] = useState(false);

  // Size configurations
  const sizeConfig = {
    sm: {
      imgHeight: 'h-8',
      iconBox: 'w-8 h-8 rounded-md',
      iconSize: 'w-4 h-4',
      title: 'text-base',
      subtitle: 'text-[10px]',
    },
    md: {
      imgHeight: 'h-10',
      iconBox: 'w-10 h-10 rounded-lg',
      iconSize: 'w-5 h-5',
      title: 'text-xl',
      subtitle: 'text-xs',
    },
    lg: {
      imgHeight: 'h-14',
      iconBox: 'w-14 h-14 rounded-xl',
      iconSize: 'w-7 h-7',
      title: 'text-2xl sm:text-3xl',
      subtitle: 'text-xs sm:text-sm',
    },
  };

  const currentSize = sizeConfig[size] || sizeConfig.md;

  return (
    <div className={`flex items-center space-x-3 select-none ${className}`}>
      {/* If placeholder image is available and hasn't failed, show it */}
      {!imageError ? (
        <img
          src="/assets/ranes-resort-logo.png"
          alt="Rane's Resort Logo"
          className={`${currentSize.imgHeight} w-auto object-contain`}
          onError={() => setImageError(true)}
        />
      ) : null}

      {/* When no logo image exists or on image error, render the elegant coastal fallback emblem */}
      {imageError && (
        <div className="flex items-center space-x-3">
          <div
            className={`${currentSize.iconBox} bg-ocean-600 flex items-center justify-center text-ivory shadow-sm border border-ocean-700/30 flex-shrink-0`}
          >
            <Waves className={`${currentSize.iconSize} text-seafoam-200`} />
          </div>

          <div className="leading-tight">
            <span
              className={`font-resort font-bold text-ocean-900 tracking-tight block ${currentSize.title}`}
            >
              Rane's Resort
            </span>
            {showSubtitle && (
              <span
                className={`uppercase tracking-widest text-driftwood-500 font-semibold block ${currentSize.subtitle}`}
              >
                Beachside Cottages
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

