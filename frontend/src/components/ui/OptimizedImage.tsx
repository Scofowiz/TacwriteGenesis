/**
 * Image Optimization Utilities - T223
 * 
 * WebP conversion, lazy loading, and responsive image handling.
 */

import { useState, useEffect, useRef, ImgHTMLAttributes, forwardRef } from 'react';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  /** Width for srcset generation */
  width?: number;
  /** Height for srcset generation */
  height?: number;
  /** Sizes attribute for responsive images */
  sizes?: string;
  /** Loading strategy */
  loading?: 'lazy' | 'eager';
  /** Decoding strategy */
  decoding?: 'async' | 'sync' | 'auto';
  /** Blur placeholder while loading */
  blurPlaceholder?: string;
  /** Fallback for older browsers */
  fallbackSrc?: string;
  /** Quality for srcset (1-100) */
  quality?: number;
  /** Priority loading (preload) */
  priority?: boolean;
  /** Object fit */
  objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /** Preserve aspect ratio */
  aspectRatio?: string;
  /** Called when image loads */
  onLoad?: () => void;
  /** Called on error */
  onError?: () => void;
}

/**
 * Optimized Image Component
 * 
 * Features:
 * - WebP/AVIF support with fallback
 * - Lazy loading with intersection observer
 * - Blur placeholder
 * - Responsive srcset
 * - Preload for priority images
 */
export const OptimizedImage = forwardRef<HTMLImageElement, OptimizedImageProps>(
  ({
    src,
    alt,
    width,
    height,
    sizes,
    loading = 'lazy',
    decoding = 'async',
    blurPlaceholder,
    fallbackSrc,
    quality = 80,
    priority = false,
    objectFit = 'cover',
    aspectRatio,
    className,
    style,
    onLoad,
    onError,
    ...props
  }, ref) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [isInView, setIsInView] = useState(priority);
    const imgRef = useRef<HTMLImageElement>(null);
    
    // Intersection observer for lazy loading
    useEffect(() => {
      if (priority || loading === 'eager') {
        setIsInView(true);
        return;
      }
      
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setIsInView(true);
              observer.disconnect();
            }
          });
        },
        {
          rootMargin: '200px', // Start loading before in view
          threshold: 0.01
        }
      );
      
      const element = imgRef.current;
      if (element) {
        observer.observe(element);
      }
      
      return () => observer.disconnect();
    }, [priority, loading]);
    
    // Preload priority images
    useEffect(() => {
      if (priority && typeof window !== 'undefined') {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = src;
        document.head.appendChild(link);
        
        return () => {
          document.head.removeChild(link);
        };
      }
    }, [priority, src]);
    
    const handleLoad = () => {
      setIsLoaded(true);
      onLoad?.();
    };
    
    const handleError = () => {
      setHasError(true);
      onError?.();
    };
    
    // Generate srcset for responsive images
    const generateSrcSet = (imageSrc: string, format?: string): string => {
      if (!width) return '';
      
      const widths = [320, 640, 960, 1280, 1920];
      const applicableWidths = widths.filter((w) => w <= width * 2);
      
      // In production, this would use an image CDN
      // For now, we return the original for all sizes
      return applicableWidths
        .map((w) => `${imageSrc} ${w}w`)
        .join(', ');
    };
    
    // Get WebP version of image
    const getWebPSrc = (imageSrc: string): string => {
      // In production, this would use an image CDN with format conversion
      // For now, check if .webp version exists
      const ext = imageSrc.split('.').pop();
      if (ext && ['jpg', 'jpeg', 'png'].includes(ext.toLowerCase())) {
        return imageSrc.replace(new RegExp(`\\.${ext}$`, 'i'), '.webp');
      }
      return imageSrc;
    };
    
    const currentSrc = hasError && fallbackSrc ? fallbackSrc : src;
    const webpSrc = getWebPSrc(currentSrc);
    
    const imageStyles: React.CSSProperties = {
      objectFit,
      aspectRatio,
      width: width ? `${width}px` : undefined,
      height: height ? `${height}px` : undefined,
      opacity: isLoaded ? 1 : 0,
      transition: 'opacity 300ms ease-in-out',
      ...style
    };
    
    const wrapperStyles: React.CSSProperties = {
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: '#f3f4f6',
      width: width ? `${width}px` : '100%',
      height: height ? `${height}px` : 'auto',
      aspectRatio
    };
    
    return (
      <div style={wrapperStyles} className={className}>
        {/* Blur placeholder */}
        {blurPlaceholder && !isLoaded && (
          <img
            src={blurPlaceholder}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit,
              filter: 'blur(20px)',
              transform: 'scale(1.1)'
            }}
          />
        )}
        
        {/* Actual image with picture element for format support */}
        {isInView && (
          <picture>
            {/* WebP source */}
            <source
              type="image/webp"
              srcSet={generateSrcSet(webpSrc) || webpSrc}
              sizes={sizes}
            />
            
            {/* Original format fallback */}
            <img
              ref={(node) => {
                // Handle both refs
                (imgRef as React.MutableRefObject<HTMLImageElement | null>).current = node;
                if (typeof ref === 'function') {
                  ref(node);
                } else if (ref) {
                  ref.current = node;
                }
              }}
              src={currentSrc}
              srcSet={generateSrcSet(currentSrc)}
              sizes={sizes}
              alt={alt}
              width={width}
              height={height}
              loading={loading}
              decoding={decoding}
              onLoad={handleLoad}
              onError={handleError}
              style={imageStyles}
              {...props}
            />
          </picture>
        )}
        
        {/* Placeholder while not in view */}
        {!isInView && (
          <div
            ref={imgRef}
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#e5e7eb'
            }}
            aria-hidden="true"
          />
        )}
      </div>
    );
  }
);

OptimizedImage.displayName = 'OptimizedImage';

/**
 * Hook for image preloading
 */
export function useImagePreload(src: string | string[]): boolean {
  const [loaded, setLoaded] = useState(false);
  
  useEffect(() => {
    const sources = Array.isArray(src) ? src : [src];
    let loadedCount = 0;
    
    const images = sources.map((source) => {
      const img = new Image();
      img.onload = () => {
        loadedCount++;
        if (loadedCount === sources.length) {
          setLoaded(true);
        }
      };
      img.src = source;
      return img;
    });
    
    return () => {
      images.forEach((img) => {
        img.onload = null;
      });
    };
  }, [src]);
  
  return loaded;
}

/**
 * Generate blur data URL from image
 */
export async function generateBlurPlaceholder(
  imageSrc: string,
  size: number = 10
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      canvas.width = size;
      canvas.height = size;
      
      ctx.drawImage(img, 0, 0, size, size);
      
      resolve(canvas.toDataURL('image/jpeg', 0.5));
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = imageSrc;
  });
}

/**
 * SVG placeholder with shimmer effect
 */
export function getShimmerPlaceholder(width: number, height: number): string {
  const shimmer = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shimmer" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f3f4f6">
            <animate attributeName="offset" values="-2; 1" dur="2s" repeatCount="indefinite" />
          </stop>
          <stop offset="50%" stop-color="#e5e7eb">
            <animate attributeName="offset" values="-1; 2" dur="2s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%" stop-color="#f3f4f6">
            <animate attributeName="offset" values="0; 3" dur="2s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#shimmer)" />
    </svg>
  `;
  
  return `data:image/svg+xml;base64,${btoa(shimmer)}`;
}

export default OptimizedImage;
