import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
// import { SketchPicker } from 'react-color';
import heic2any from 'heic2any';
import Homepage from './Homepage';
import './App.css';

interface AspectRatio {
  label: string;
  value: number;
}

const aspectRatios: AspectRatio[] = [
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4/3 },
  { label: '3:4', value: 3/4 },
  { label: '16:9', value: 16/9 },
  { label: '9:16', value: 9/16 }
];

const AlignmentGuides: React.FC = () => {
  return (
    <div className="alignment-guides">
      <div className="guide-line guide-center-v"></div>
      <div className="guide-line guide-center-h"></div>
      <div className="guide-line guide-third-v guide-third-v-1"></div>
      <div className="guide-line guide-third-v guide-third-v-2"></div>
      <div className="guide-line guide-third-h guide-third-h-1"></div>
      <div className="guide-line guide-third-h guide-third-h-2"></div>
    </div>
  );
};

interface ShadowSettings {
  blur: number;
  spread: number;
  color: string;
  opacity: number;
}



interface ExportPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: () => void;
  exportFormat: 'png' | 'jpg';
  setExportFormat: (format: 'png' | 'jpg') => void;
  exportScale: number;
  setExportScale: (scale: number) => void;
  outputResolution: string;
}

const ExportPopup: React.FC<ExportPopupProps> = ({
  isOpen,
  onClose,
  onExport,
  exportFormat,
  setExportFormat,
  exportScale,
  setExportScale,
  outputResolution
}) => {
  if (!isOpen) return null;

  return (
    <div className="export-popup-overlay">
      <div className="export-popup-background" onClick={onClose} />
      <div className="export-popup">
        <div className="export-section">
          <h4>Image Format</h4>
          <div className="format-buttons">
            <button
              className={`format-button ${exportFormat === 'png' ? 'active' : ''}`}
              onClick={() => setExportFormat('png')}
            >
              PNG
            </button>
            <button
              className={`format-button ${exportFormat === 'jpg' ? 'active' : ''}`}
              onClick={() => setExportFormat('jpg')}
            >
              JPG
            </button>
          </div>
        </div>

        <div className="export-section">
          <h4>Image Quality</h4>
          <div className="quality-buttons">
            <button
              className={`quality-button ${exportScale === 1 ? 'active' : ''}`}
              onClick={() => setExportScale(1)}
            >
              1x
            </button>
            <button
              className={`quality-button ${exportScale === 2 ? 'active' : ''}`}
              onClick={() => setExportScale(2)}
            >
              2x
            </button>
            <button
              className={`quality-button ${exportScale === 3 ? 'active' : ''}`}
              onClick={() => setExportScale(3)}
            >
              3x
            </button>
          </div>
        </div>

        <div className="export-section">
          <div className="resolution-display">
            <span className="resolution-label">Output Resolution</span>
            <span className="resolution-value">{outputResolution}</span>
          </div>
        </div>

        <button className="download-button" onClick={onExport}>
          ⬇ Download {exportFormat.toUpperCase()} {exportScale}x
        </button>
      </div>
    </div>
  );
};

function EditorComponent() {
  const navigate = useNavigate();
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [text, setText] = useState('The summer I ');
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>(aspectRatios[0]);
  const [canvasKey, setCanvasKey] = useState(0);
  const [showSettings, setShowSettings] = useState(true);
  const [textColor, setTextColor] = useState('#ffffff');
  const [allCaps, setAllCaps] = useState(true);
  const [shadow, setShadow] = useState(false);
  const [shadowSettings, setShadowSettings] = useState<ShadowSettings>({
    blur: 4,
    spread: 0,
    color: '#000000',
    opacity: 0.5
  });

  const [backgroundOverlay, setBackgroundOverlay] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.3);
  const [textSize, setTextSize] = useState(50);

  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedWordIndex, setSelectedWordIndex] = useState<number | null>(null);
  const [wordPositions, setWordPositions] = useState<{ x: number; y: number }[]>([]);
  const [showGuides, setShowGuides] = useState(false);
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [imageDragStart, setImageDragStart] = useState({ x: 0, y: 0 });
  const [imageZoom, setImageZoom] = useState(1.0); // Start at 100% - perfect fit
  const [isDragOver, setIsDragOver] = useState(false);
  const [showExportPopup, setShowExportPopup] = useState(false);
  const [exportFormat, setExportFormat] = useState<'png' | 'jpg'>('png');
  const [exportScale, setExportScale] = useState(2);
  const [verticalSpacing, setVerticalSpacing] = useState(40);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [touchStartDistance, setTouchStartDistance] = useState(0);
  const [lastTouchCenter, setLastTouchCenter] = useState({ x: 0, y: 0 });
  
  const placeholderTexts = [
    'locked in my major',
    'fell in love',
    'found myself', 
    'changed my life',
    'learned to code',
    'grew up'
  ];


  
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const processImageFile = useCallback(async (file: File) => {
    if (!file) return;

    // Check if it's a HEIC/HEIF file
    const isHEIC = file.type === 'image/heic' || file.type === 'image/heif' || 
                   file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif');

    try {
      let processedFile = file;

      if (isHEIC) {
        console.log('Converting HEIC file...');
        // Convert HEIC to JPEG
        const convertedBlob = await heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: 0.8
        }) as Blob;
        
        processedFile = new File([convertedBlob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), {
          type: 'image/jpeg'
        });
      }

      // Process the file (original or converted)
      if (processedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setUploadedImage(e.target?.result as string);
        };
        reader.readAsDataURL(processedFile);
      }
    } catch (error) {
      console.error('Error processing image file:', error);
      alert('Failed to process the image file. Please try a different format.');
    }
  }, []);

  const handleImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  }, [processImageFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => 
      file.type.startsWith('image/') || 
      file.name.toLowerCase().endsWith('.heic') || 
      file.name.toLowerCase().endsWith('.heif')
    );
    
    if (imageFile) {
      processImageFile(imageFile);
    }
  }, [processImageFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const createExactPreviewImage = useCallback(async (scale: number) => {
    if (!canvasRef.current) return null;
    
    // Get canvas dimensions (this is the frame size)
    const maxWidth = isMobile ? Math.min(window.innerWidth - 40, 400) : 600;
    const frameWidth = maxWidth;
    const frameHeight = Math.round(frameWidth / selectedAspectRatio.value);
    
    // Create a new canvas with exact frame dimensions
    const outputCanvas = document.createElement('canvas');
    outputCanvas.width = frameWidth * scale;
    outputCanvas.height = frameHeight * scale;
    const ctx = outputCanvas.getContext('2d');
    
    if (!ctx) return null;
    
    // Scale the context to match our export scale
    ctx.scale(scale, scale);
    
    // If there's a background image, draw it first
    if (uploadedImage) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      return new Promise<HTMLCanvasElement>((resolve, reject) => {
        img.onload = () => {
          // Calculate how the image should be drawn to match the preview
          const imgAspectRatio = img.naturalWidth / img.naturalHeight;
          const frameAspectRatio = frameWidth / frameHeight;
          
          // Image dimensions when fitted to cover the frame
          let drawWidth, drawHeight;
          if (imgAspectRatio > frameAspectRatio) {
            // Image is wider relative to frame - fit by height
            drawHeight = frameHeight;
            drawWidth = drawHeight * imgAspectRatio;
          } else {
            // Image is taller relative to frame - fit by width
            drawWidth = frameWidth;
            drawHeight = drawWidth / imgAspectRatio;
          }
          
          // Apply zoom
          drawWidth *= imageZoom;
          drawHeight *= imageZoom;
          
          // Center the image and apply position offset
          const drawX = (frameWidth - drawWidth) / 2 + imagePosition.x;
          const drawY = (frameHeight - drawHeight) / 2 + imagePosition.y;
          
          // Draw the image
          ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
          
          // Add background overlay if enabled
          if (backgroundOverlay) {
            ctx.fillStyle = `rgba(0, 0, 0, ${overlayOpacity})`;
            ctx.fillRect(0, 0, frameWidth, frameHeight);
          }
          
          // Draw text overlay
          const words = text.split(/\s+/).filter(word => word.length > 0);
          const textLines: string[] = [];
          
          if (words[0]) textLines.push(words[0]);
          if (words.length > 1) {
            if (words.length > 2) {
              textLines.push(`${words[1]} ${words[2]}`);
            } else {
              textLines.push(words[1]);
            }
          }
          
          let i = 3;
          while (i < words.length) {
            const currentWord = words[i];
            const nextWord = words[i + 1];
            
            if (currentWord && nextWord && (currentWord.length + nextWord.length + 1) <= 9) {
              textLines.push(`${currentWord} ${nextWord}`);
              i += 2;
            } else {
              textLines.push(currentWord);
              i += 1;
            }
          }
          
          const shadowColor = `${shadowSettings.color}${Math.round(shadowSettings.opacity * 255).toString(16).padStart(2, '0')}`;
          const textShadowValue = shadow ? `2px 2px ${shadowSettings.blur}px ${shadowColor}` : 'none';
          
          const textStyle = {
            fontFamily: 'TimesNewRomanStdCondensedItalic, "Times New Roman", serif',
            fontSize: `${textSize}px`,
            color: textColor,
            textTransform: allCaps ? 'uppercase' : 'none',
            textShadow: textShadowValue,
            fontStyle: 'italic',
            fontWeight: 'normal',
            lineHeight: `${0.85 + (verticalSpacing / 100) * 0.5}`
          };
          
          ctx.font = `${textStyle.fontStyle} ${textStyle.fontWeight} ${textStyle.fontSize} ${textStyle.fontFamily}`;
          ctx.fillStyle = String(textStyle.color || '#ffffff');
          ctx.textAlign = 'center';
          
          // Apply text shadow if enabled
          if (shadow) {
            const shadowColor = `${shadowSettings.color}${Math.round(shadowSettings.opacity * 255).toString(16).padStart(2, '0')}`;
            ctx.shadowColor = shadowColor;
            ctx.shadowBlur = shadowSettings.blur;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 2;
          }
          
          // Draw each text line
          const centerX = frameWidth / 2 + textPosition.x;
          const centerY = frameHeight / 2 + textPosition.y;
          const fontSize = parseInt(String(textStyle.fontSize || '50'));
          const lineHeightValue = parseFloat(String(textStyle.lineHeight || '1'));
          const lineHeight = fontSize * lineHeightValue;
          
          textLines.forEach((line, index) => {
            const yPos = centerY + (index - (textLines.length - 1) / 2) * lineHeight;
            
            // Calculate line indent (alternating pattern)
            const baseOffset = textSize * 0.4;
            const patterns = [
              0,                      // Line 1: THE (center)
              -baseOffset,            // Line 2: SUMMER I (left)
              baseOffset,             // Line 3: (right)
              -baseOffset * 0.7,      // Line 4: (left)
              baseOffset * 0.7,       // Line 5: (right)
              -baseOffset * 0.5       // Line 6: (left)
            ];
            const indent = patterns[index % patterns.length] || 0;
            
            const wordPos = wordPositions[index] || { x: 0, y: 0 };
            
            ctx.fillText(
              allCaps ? line.toUpperCase() : line,
              centerX + indent + wordPos.x,
              yPos + wordPos.y
            );
          });
          
          resolve(outputCanvas);
        };
        
        img.onerror = reject;
        img.src = uploadedImage;
      });
    } else {
      // No image, just draw text
      const words = text.split(/\s+/).filter(word => word.length > 0);
      const textLines: string[] = [];
      
      if (words[0]) textLines.push(words[0]);
      if (words.length > 1) {
        if (words.length > 2) {
          textLines.push(`${words[1]} ${words[2]}`);
        } else {
          textLines.push(words[1]);
        }
      }
      
      let i = 3;
      while (i < words.length) {
        const currentWord = words[i];
        const nextWord = words[i + 1];
        
        if (currentWord && nextWord && (currentWord.length + nextWord.length + 1) <= 9) {
          textLines.push(`${currentWord} ${nextWord}`);
          i += 2;
        } else {
          textLines.push(currentWord);
          i += 1;
        }
      }
      
      const shadowColor = `${shadowSettings.color}${Math.round(shadowSettings.opacity * 255).toString(16).padStart(2, '0')}`;
      const textShadowValue = shadow ? `2px 2px ${shadowSettings.blur}px ${shadowColor}` : 'none';
      
      const textStyle = {
        fontFamily: 'TimesNewRomanStdCondensedItalic, "Times New Roman", serif',
        fontSize: `${textSize}px`,
        color: textColor,
        textTransform: allCaps ? 'uppercase' : 'none',
        textShadow: textShadowValue,
        fontStyle: 'italic',
        fontWeight: 'normal',
        lineHeight: `${0.85 + (verticalSpacing / 100) * 0.5}`
      };
      
      ctx.font = `${textStyle.fontStyle} ${textStyle.fontWeight} ${textStyle.fontSize} ${textStyle.fontFamily}`;
      ctx.fillStyle = String(textStyle.color || '#ffffff');
      ctx.textAlign = 'center';
      
      if (shadow) {
        const shadowColor = `${shadowSettings.color}${Math.round(shadowSettings.opacity * 255).toString(16).padStart(2, '0')}`;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowSettings.blur;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }
      
      const centerX = frameWidth / 2 + textPosition.x;
      const centerY = frameHeight / 2 + textPosition.y;
      const fontSize = parseInt(String(textStyle.fontSize || '50'));
      const lineHeightValue = parseFloat(String(textStyle.lineHeight || '1'));
      const lineHeight = fontSize * lineHeightValue;
      
      textLines.forEach((line, index) => {
        const yPos = centerY + (index - (textLines.length - 1) / 2) * lineHeight;
        
        // Calculate line indent (alternating pattern)
        const baseOffset = textSize * 0.4;
        const patterns = [
          0,                      // Line 1: THE (center)
          -baseOffset,            // Line 2: SUMMER I (left)
          baseOffset,             // Line 3: (right)
          -baseOffset * 0.7,      // Line 4: (left)
          baseOffset * 0.7,       // Line 5: (right)
          -baseOffset * 0.5       // Line 6: (left)
        ];
        const indent = patterns[index % patterns.length] || 0;
        
        const wordPos = wordPositions[index] || { x: 0, y: 0 };
        
        ctx.fillText(
          allCaps ? line.toUpperCase() : line,
          centerX + indent + wordPos.x,
          yPos + wordPos.y
        );
      });
      
      return Promise.resolve(outputCanvas);
    }
  }, [uploadedImage, imageZoom, imagePosition, backgroundOverlay, overlayOpacity, shadow, shadowSettings, textPosition, wordPositions, allCaps, selectedAspectRatio, isMobile, textSize, textColor, verticalSpacing, text]);

  const handleExport = useCallback(async () => {
    try {
      const scale = isMobile ? Math.min(exportScale * 1.5, 4) : exportScale * 1.5;
      const canvas = await createExactPreviewImage(scale);
      
      if (!canvas) {
        console.error('Failed to create preview image');
        return;
      }
      
      const link = document.createElement('a');
      const mimeType = exportFormat === 'png' ? 'image/png' : 'image/jpeg';
      const quality = exportFormat === 'jpg' ? 0.95 : undefined;
      
      link.download = `text-overlay-image.${exportFormat}`;
      link.href = canvas.toDataURL(mimeType, quality);
      link.click();
      setShowExportPopup(false);
    } catch (error) {
      console.error('Export failed:', error);
    }
  }, [exportFormat, exportScale, isMobile, createExactPreviewImage]);

  const handleDirectDownload = useCallback(async () => {
    try {
      const scale = isMobile ? 3 : 4;
      const canvas = await createExactPreviewImage(scale);
      
      if (!canvas) {
        console.error('Failed to create preview image');
        return;
      }
      
      const link = document.createElement('a');
      link.download = `text-overlay-image.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Download failed:', error);
    }
  }, [isMobile, createExactPreviewImage]);



  const getOutputResolution = () => {
    const baseWidth = 400;
    const height = baseWidth / selectedAspectRatio.value;
    return `${baseWidth * exportScale}x${Math.round(height * exportScale)}`;
  };

  const handleMouseDown = useCallback((e: React.MouseEvent, wordIndex?: number) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setShowGuides(true);
    
    if (wordIndex !== undefined) {
      setSelectedWordIndex(wordIndex);
    } else {
      setSelectedWordIndex(null);
    }
  }, []);

  const handleTouchStartText = useCallback((e: React.TouchEvent, wordIndex?: number) => {
    e.preventDefault();
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({ x: touch.clientX, y: touch.clientY });
    setShowGuides(true);
    
    if (wordIndex !== undefined) {
      setSelectedWordIndex(wordIndex);
    } else {
      setSelectedWordIndex(null);
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;
    
    if (selectedWordIndex !== null) {
      // Move individual word
      setWordPositions(prev => {
        const newPositions = [...prev];
        newPositions[selectedWordIndex] = {
          x: (newPositions[selectedWordIndex]?.x || 0) + deltaX,
          y: (newPositions[selectedWordIndex]?.y || 0) + deltaY
        };
        return newPositions;
      });
    } else {
      // Move entire text block
      setTextPosition(prev => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
    }
    
    setDragStart({ x: e.clientX, y: e.clientY });
  }, [isDragging, dragStart, selectedWordIndex]);

  const handleTouchMoveText = useCallback((e: React.TouchEvent) => {
    if (!isDragging) return;
    
    e.preventDefault();
    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStart.x;
    const deltaY = touch.clientY - dragStart.y;
    
    if (selectedWordIndex !== null) {
      // Move individual word
      setWordPositions(prev => {
        const newPositions = [...prev];
        newPositions[selectedWordIndex] = {
          x: (newPositions[selectedWordIndex]?.x || 0) + deltaX,
          y: (newPositions[selectedWordIndex]?.y || 0) + deltaY
        };
        return newPositions;
      });
    } else {
      // Move entire text block
      setTextPosition(prev => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
    }
    
    setDragStart({ x: touch.clientX, y: touch.clientY });
  }, [isDragging, dragStart, selectedWordIndex]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsDraggingImage(false);
    setShowGuides(false);
    setSelectedWordIndex(null);
  }, []);

  const handleTouchEndText = useCallback(() => {
    setIsDragging(false);
    setShowGuides(false);
    setSelectedWordIndex(null);
  }, []);

  const getImageBounds = useCallback(() => {
    const baseWidth = 400;
    const frameHeight = baseWidth / selectedAspectRatio.value;
    
    // When zoomed in, we need MORE movement range, not less
    // The constraint should be: image edge can touch frame edge, but not go beyond
    const scaledImageWidth = baseWidth * imageZoom;
    const scaledImageHeight = frameHeight * imageZoom;
    
    // Maximum movement = (scaled size - frame size) / 2
    // This allows the image to be positioned so any part can be centered
    const maxMoveX = Math.max(0, (scaledImageWidth - baseWidth) / 2);
    const maxMoveY = Math.max(0, (scaledImageHeight - frameHeight) / 2);
    
    return {
      minX: -maxMoveX,
      maxX: maxMoveX,
      minY: -maxMoveY,
      maxY: maxMoveY
    };
  }, [imageZoom, selectedAspectRatio]);

  const constrainImagePosition = useCallback((newPosition: { x: number; y: number }) => {
    const bounds = getImageBounds();
    console.log('Image bounds at zoom', imageZoom, ':', bounds);
    console.log('Requested position:', newPosition);
    
    const constrained = {
      x: Math.max(bounds.minX, Math.min(bounds.maxX, newPosition.x)),
      y: Math.max(bounds.minY, Math.min(bounds.maxY, newPosition.y))
    };
    
    console.log('Constrained position:', constrained);
    return constrained;
  }, [getImageBounds, imageZoom]);

  const handleImageZoom = useCallback((delta: number) => {
    const newZoom = Math.max(1, Math.min(3, imageZoom + delta));
    setImageZoom(newZoom);
    
    // Constrain position after zoom change
    setImagePosition(prev => constrainImagePosition(prev));
  }, [imageZoom, constrainImagePosition]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const newZoom = Math.max(1, Math.min(3, imageZoom + delta));
      setImageZoom(newZoom);
      
      // Constrain position after zoom change
      setImagePosition(prev => constrainImagePosition(prev));
    }
  }, [imageZoom, constrainImagePosition]);

  // Touch gesture helpers
  const getTouchCenter = (touches: React.TouchList) => {
    if (touches.length === 1) {
      return { x: touches[0].clientX, y: touches[0].clientY };
    } else if (touches.length === 2) {
      return {
        x: (touches[0].clientX + touches[1].clientX) / 2,
        y: (touches[0].clientY + touches[1].clientY) / 2
      };
    }
    return { x: 0, y: 0 };
  };

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Touch event handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch gesture start
      e.preventDefault();
      setTouchStartDistance(getTouchDistance(e.touches));
      setLastTouchCenter(getTouchCenter(e.touches));
    } else if (e.touches.length === 1) {
      // Single touch drag
      const touch = e.touches[0];
      setIsDraggingImage(true);
      setImageDragStart({ x: touch.clientX, y: touch.clientY });
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom
      e.preventDefault();
      const currentDistance = getTouchDistance(e.touches);
      const currentCenter = getTouchCenter(e.touches);
      
      if (touchStartDistance > 0) {
        const scale = currentDistance / touchStartDistance;
        const newZoom = Math.max(1, Math.min(3, imageZoom * scale));
        setImageZoom(newZoom);
        setTouchStartDistance(currentDistance);
        
        // Pan based on center movement
        const deltaX = currentCenter.x - lastTouchCenter.x;
        const deltaY = currentCenter.y - lastTouchCenter.y;
        
        setImagePosition(prev => constrainImagePosition({
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }));
        
        setLastTouchCenter(currentCenter);
      }
    } else if (e.touches.length === 1 && isDraggingImage) {
      // Single touch drag
      const touch = e.touches[0];
      const deltaX = touch.clientX - imageDragStart.x;
      const deltaY = touch.clientY - imageDragStart.y;
      
      setImagePosition(prev => constrainImagePosition({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
      
      setImageDragStart({ x: touch.clientX, y: touch.clientY });
    }
  }, [touchStartDistance, lastTouchCenter, isDraggingImage, imageDragStart, imageZoom, constrainImagePosition]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      setIsDraggingImage(false);
      setTouchStartDistance(0);
    }
  }, []);

  const getOptimalTextSize = useCallback((aspectRatio: AspectRatio) => {
    // Base size for 1:1 (square)
    const baseSize = 50;
    
    // Adjust based on aspect ratio height
    const aspectHeight = 1 / aspectRatio.value;
    
    // Scale text size inversely with height - taller images get smaller text
    // Wide images (16:9) get smaller text, tall images (9:16) get larger text
    if (aspectRatio.value > 1) {
      // Landscape (wider than square) - reduce text size
      return Math.round(baseSize * (0.6 + (0.4 * aspectHeight)));
    } else if (aspectRatio.value < 1) {
      // Portrait (taller than square) - increase text size slightly
      return Math.round(baseSize * (0.8 + (0.3 * aspectRatio.value)));
    } else {
      // Square - use base size
      return baseSize;
    }
  }, []);

  const handleImageMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Image drag started at:', e.clientX, e.clientY);
    setIsDraggingImage(true);
    setImageDragStart({ x: e.clientX, y: e.clientY });
  }, []);

  // Check for mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || 'ontouchstart' in window);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Placeholder cycling animation
  useEffect(() => {
    if (text === 'The summer I ' || text === '') {
      const interval = setInterval(() => {
        setPlaceholderIndex(prev => (prev + 1) % placeholderTexts.length);
      }, 2000); // Change every 2 seconds
      
      return () => clearInterval(interval);
    }
  }, [text, placeholderTexts.length]);

  // Auto-adjust text size when aspect ratio changes
  useEffect(() => {
    const optimalSize = getOptimalTextSize(selectedAspectRatio);
    setTextSize(optimalSize);
    // Reset image position and zoom when aspect ratio changes
    setImagePosition({ x: 0, y: 0 });
    setImageZoom(1.0);
    // Reset text position to center
    setTextPosition({ x: 0, y: 0 });
    setWordPositions([]);
    console.log('Applied aspect ratio change:', selectedAspectRatio.label);
    setCanvasKey(prev => prev + 1);
  }, [selectedAspectRatio, getOptimalTextSize]);

  // Auto-resize textarea when text changes programmatically
  useEffect(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      textarea.style.height = 'auto';
      textarea.style.height = Math.max(48, textarea.scrollHeight) + 'px';
    }
  }, [text]);

  // Global mouse event handlers for better drag experience
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDraggingImage) return;
      
      console.log('Dragging image to:', e.clientX, e.clientY);
      
      const deltaX = e.clientX - imageDragStart.x;
      const deltaY = e.clientY - imageDragStart.y;
      
      const newPosition = {
        x: imagePosition.x + deltaX,
        y: imagePosition.y + deltaY
      };
      
      const constrainedPosition = constrainImagePosition(newPosition);
      console.log('New position:', constrainedPosition);
      
      setImagePosition(constrainedPosition);
      setImageDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleGlobalMouseUp = () => {
      console.log('Image drag ended');
      setIsDraggingImage(false);
    };

    if (isDraggingImage) {
      console.log('Adding global mouse listeners');
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDraggingImage, imageDragStart, imagePosition, constrainImagePosition]);

  const getCanvasStyle = useCallback(() => {
    const maxWidth = isMobile ? Math.min(window.innerWidth - 40, 400) : 600;
    const baseWidth = maxWidth;
    const height = Math.round(baseWidth / selectedAspectRatio.value);
    console.log('📐 Canvas dimensions:', baseWidth + 'x' + height + 'px for', selectedAspectRatio.label);
    return {
      width: `${baseWidth}px`,
      height: `${height}px`,
      minWidth: `${baseWidth}px`,
      minHeight: `${height}px`,
      maxWidth: `${baseWidth}px`,
      maxHeight: `${height}px`,
      imageRendering: 'crisp-edges' as const,
      backfaceVisibility: 'hidden' as const,
      transform: 'translateZ(0)'
    };
  }, [selectedAspectRatio, isMobile]);

  const getTextStyle = (): React.CSSProperties => {
    const shadowColor = `${shadowSettings.color}${Math.round(shadowSettings.opacity * 255).toString(16).padStart(2, '0')}`;
    const textShadowValue = shadow 
      ? `2px 2px ${shadowSettings.blur}px ${shadowColor}`
      : 'none';
    
    return {
      fontFamily: 'TimesNewRomanStdCondensedItalic, "Times New Roman", serif',
      fontSize: `${textSize}px`,
      color: textColor,
      textTransform: allCaps ? 'uppercase' : 'none',
      textShadow: textShadowValue,
      fontStyle: 'italic',
      fontWeight: 'normal',
      lineHeight: `${0.85 + (verticalSpacing / 100) * 0.5}`,
      textRendering: 'optimizeLegibility',
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      fontFeatureSettings: '"kern" 1',
      letterSpacing: '0.02em'
    };
  };

  const getTextLines = (): string[] => {
    const words = text.split(/\s+/).filter(word => word.length > 0);
    if (words.length === 0) return [];
    
    const lines: string[] = [];
    
    // First line: always "THE" (or first word)
    if (words[0]) {
      lines.push(words[0]);
    }
    
    // Second line: "SUMMER I" (if available)
    if (words.length > 1) {
      if (words.length > 2) {
        lines.push(`${words[1]} ${words[2]}`);
      } else {
        lines.push(words[1]);
      }
    }
    
    // Remaining words: group based on total combined length
    let i = 3;
    while (i < words.length) {
      const currentWord = words[i];
      const nextWord = words[i + 1];
      
      // If total length of both words + space is 9 characters or less, combine them
      if (currentWord && nextWord && (currentWord.length + nextWord.length + 1) <= 9) {
        lines.push(`${currentWord} ${nextWord}`);
        i += 2; // Skip both words
      } else {
        lines.push(currentWord);
        i += 1; // Move to next word
      }
    }
    
    return lines;
  };

  const getLineIndent = (lineIndex: number): string => {
    // Alternating staggered pattern for the postcard trend
    const baseOffset = textSize * 0.4; // Base offset relative to text size
    const patterns = [
      '0px',                      // Line 1: THE (center)
      `-${baseOffset}px`,         // Line 2: SUMMER I (left)
      `${baseOffset}px`,          // Line 3: (right)
      `-${baseOffset * 0.7}px`,   // Line 4: (left)
      `${baseOffset * 0.7}px`,    // Line 5: (right)
      `-${baseOffset * 0.5}px`    // Line 6: (left)
    ];
    
    return patterns[lineIndex % patterns.length] || '0px';
  };

  return (
    <div className="app">
      <div className="header">
        <button className="back-button" onClick={() => navigate('/')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
      </div>
      
      <div className="main-content">
        <div className="left-panel">
          <div className="upload-section">
            {!uploadedImage ? (
              <div 
                className={`upload-drop-zone ${isDragOver ? 'drag-over' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <svg className="upload-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7,10 12,15 17,10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <div className="upload-text">Click to Upload</div>
                <div className="upload-subtext">Or drag and drop image here</div>
              </div>
            ) : (
              <div className="image-display-container">
                <button 
                  className="remove-image-btn" 
                  onClick={() => setUploadedImage(null)}
                  title="Remove image"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
                <div 
                  ref={canvasRef}
                  className="image-canvas"
                  style={getCanvasStyle()}
                  key={`${selectedAspectRatio.label}-${canvasKey}`}
                >
                  {/* Hidden export canvas without styling */}
                  <div 
                    className="export-canvas"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      visibility: 'hidden',
                      pointerEvents: 'none',
                      borderRadius: 0,
                      border: 'none',
                      boxShadow: 'none'
                    }}
                  />
                  <div 
                    className="image-container"
                    onWheel={handleWheel}
                    style={{
                      cursor: isDraggingImage ? 'grabbing' : 'grab'
                    }}
                  >
                    <img 
                      src={uploadedImage} 
                      alt="Uploaded" 
                      className="uploaded-image"
                      style={{
                        transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${imageZoom})`,
                        opacity: isDraggingImage ? 0.8 : 1,
                        pointerEvents: 'none',
                        imageRendering: 'crisp-edges' as const,
                        WebkitBackfaceVisibility: 'hidden',
                        backfaceVisibility: 'hidden'
                      }}
                      draggable={false}
                      onLoad={(e) => {
                        const img = e.target as HTMLImageElement;
                        console.log('Image loaded:', img.naturalWidth + 'x' + img.naturalHeight);
                      }}
                    />
                    <div 
                      className="image-drag-overlay"
                      onMouseDown={handleImageMouseDown}
                      onTouchStart={handleTouchStart}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        cursor: isDraggingImage ? 'grabbing' : 'grab',
                        zIndex: 2,
                        touchAction: 'none'
                      }}
                    />
                  </div>
                  {backgroundOverlay && (
                    <div 
                      className="background-overlay"
                      style={{ 
                        backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})` 
                      }}
                    />
                  )}
                  <div 
                    className="text-overlay-container"
                    style={{
                      transform: `translate(-50%, -50%) translate(${textPosition.x}px, ${textPosition.y}px)`,
                      cursor: isDragging ? 'grabbing' : 'grab'
                    }}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchMove={handleTouchMoveText}
                    onTouchEnd={handleTouchEndText}
                  >
                    {getTextLines().map((line, index) => (
                      <div 
                        key={index}
                        className={`text-line ${selectedWordIndex === index ? 'selected' : ''}`}
                        style={{
                          ...getTextStyle(),
                          transform: `translateX(${getLineIndent(index)}) translate(${wordPositions[index]?.x || 0}px, ${wordPositions[index]?.y || 0}px)`,
                          cursor: 'pointer'
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          handleMouseDown(e, index);
                        }}
                        onTouchStart={(e) => {
                          e.stopPropagation();
                          handleTouchStartText(e, index);
                        }}
                      >
                        {line}
                      </div>
                    ))}
                    {showGuides && <AlignmentGuides />}
                  </div>
                </div>
              </div>
            )}
            {uploadedImage && (
              <div className="drag-instruction">
                Drag text on the image to move it around
              </div>
            )}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*,.heic,.heif"
              style={{ display: 'none' }}
            />
          </div>
        </div>

        <div className="right-panel">
          <div className="text-input-section">
            <div className="dynamic-text-input">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  // Auto-resize textarea based on content
                  const textarea = e.target as HTMLTextAreaElement;
                  textarea.style.height = 'auto';
                  textarea.style.height = Math.max(48, textarea.scrollHeight) + 'px';
                }}
                className="main-text-input"
                placeholder={`The summer I ${placeholderTexts[placeholderIndex]}`}
                rows={1}
                onFocus={(e) => {
                  // Position cursor at the end when focused
                  const textarea = e.target as HTMLTextAreaElement;
                  setTimeout(() => {
                    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
                  }, 0);
                }}
                onInput={(e) => {
                  // Auto-resize on input as well
                  const textarea = e.target as HTMLTextAreaElement;
                  textarea.style.height = 'auto';
                  textarea.style.height = Math.max(48, textarea.scrollHeight) + 'px';
                }}
              />
            </div>
            
            <div className="all-caps-section">
              <div className="shadow-toggle-container">
                <label>All Caps</label>
                <div className={`toggle-switch ${allCaps ? 'active' : ''}`} onClick={() => setAllCaps(!allCaps)}>
                  <div className={`toggle-slider ${allCaps ? 'active' : ''}`}></div>
                </div>
              </div>
            </div>
            
            <div className="settings-header">
              <h3>Settings</h3>
              <span 
                onClick={() => setShowSettings(!showSettings)}
                className="settings-header-toggle"
              >
                {showSettings ? 'Hide' : 'Show'}
              </span>
            </div>
            
            {showSettings && (
              <div className="settings-container">
                <div className="slider-group">
                  <span 
                    onClick={() => {
                      setTextPosition({ x: 0, y: 0 });
                      setWordPositions([]);
                      setImagePosition({ x: 0, y: 0 });
                    }} 
                    className="reset-position-text"
                  >
                    Reset Text Position
                  </span>
                </div>



                <div className="slider-controls">
                <div className="slider-group">
                  <label>Text Size</label>
                  <div className="slider-container">
                <button className="slider-btn" onClick={() => setTextSize(Math.max(20, textSize - 1))}>−</button>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={textSize}
                  onChange={(e) => setTextSize(parseInt(e.target.value))}
                  className="modern-slider"
                />
                <button className="slider-btn" onClick={() => setTextSize(Math.min(100, textSize + 1))}>+</button>
                <input
                  type="number"
                  min="20"
                  max="100"
                  value={textSize}
                  onChange={(e) => setTextSize(parseInt(e.target.value) || 20)}
                  className="slider-input"
                />
                <button className="reset-btn-small" onClick={() => setTextSize(50)}>
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                  </svg>
                </button>
              </div>
            </div>

            <div className="slider-group">
              <label>Vertical Spacing</label>
              <div className="slider-container">
                <button className="slider-btn" onClick={() => setVerticalSpacing(Math.max(0, verticalSpacing - 1))}>−</button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={verticalSpacing}
                  onChange={(e) => setVerticalSpacing(parseInt(e.target.value))}
                  className="modern-slider"
                />
                <button className="slider-btn" onClick={() => setVerticalSpacing(Math.min(100, verticalSpacing + 1))}>+</button>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={verticalSpacing}
                  onChange={(e) => setVerticalSpacing(parseInt(e.target.value) || 0)}
                  className="slider-input"
                />
                <button className="reset-btn-small" onClick={() => setVerticalSpacing(40)}>
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                  </svg>
                </button>
              </div>
            </div>

            <div className="slider-group">
              <label>Background Opacity</label>
              <div className="slider-container">
                <button className="slider-btn" onClick={() => {
                  const newValue = Math.max(0, overlayOpacity - 0.1);
                  setOverlayOpacity(newValue);
                  if (newValue > 0) setBackgroundOverlay(true);
                }}>−</button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={overlayOpacity}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setOverlayOpacity(value);
                    setBackgroundOverlay(value > 0);
                  }}
                  className="modern-slider"
                />
                <button className="slider-btn" onClick={() => {
                  const newValue = Math.min(1, overlayOpacity + 0.1);
                  setOverlayOpacity(newValue);
                  setBackgroundOverlay(true);
                }}>+</button>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={Math.round(overlayOpacity * 100)}
                  onChange={(e) => {
                    const value = Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) / 100;
                    setOverlayOpacity(value);
                    setBackgroundOverlay(value > 0);
                  }}
                  className="slider-input"
                />
                <button className="reset-btn-small" onClick={() => {
                  setOverlayOpacity(0.3);
                  setBackgroundOverlay(true);
                }}>
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                  </svg>
                </button>
              </div>
            </div>

            <div className="slider-group">
              <label>Background Zoom</label>
              <div className="slider-container">
                <button className="slider-btn" onClick={() => handleImageZoom(-0.1)}>−</button>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.01"
                  value={imageZoom}
                  onChange={(e) => setImageZoom(parseFloat(e.target.value))}
                  className="modern-slider"
                />
                <button className="slider-btn" onClick={() => handleImageZoom(0.1)}>+</button>
                <input
                  type="number"
                  min="100"
                  max="300"
                  value={Math.round(imageZoom * 100)}
                  onChange={(e) => {
                    const value = Math.max(100, Math.min(300, parseInt(e.target.value) || 100)) / 100;
                    setImageZoom(value);
                  }}
                  className="slider-input"
                />
                <button className="reset-btn-small" onClick={() => setImageZoom(1)}>
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                  </svg>
                </button>
              </div>
            </div>

            <div className="slider-group">
              <label>Text Color</label>
              <div className="shadow-color-container">
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="shadow-color-input"
                />
                <span className="color-hex">{textColor.toUpperCase()}</span>
              </div>
            </div>

            <div className="slider-group">
              <div className="shadow-toggle-container">
                <label>Text Shadow</label>
                <div className={`toggle-switch ${shadow ? 'active' : ''}`} onClick={() => setShadow(!shadow)}>
                  <div className={`toggle-slider ${shadow ? 'active' : ''}`}></div>
                </div>
              </div>
            </div>

                {shadow && (
              <>
                <div className="slider-group">
                  <label>Shadow Blur</label>
                  <div className="slider-container">
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, blur: Math.max(0, prev.blur - 1) }))}>−</button>
                    <input
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={shadowSettings.blur}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, blur: parseInt(e.target.value) }))}
                      className="modern-slider"
                    />
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, blur: Math.min(20, prev.blur + 1) }))}>+</button>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={shadowSettings.blur}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, blur: Math.max(0, Math.min(20, parseInt(e.target.value) || 0)) }))}
                      className="slider-input"
                    />
                    <button className="reset-btn-small" onClick={() => setShadowSettings(prev => ({ ...prev, blur: 4 }))}>
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                      </svg>
                  </button>
              </div>
            </div>

                <div className="slider-group">
                  <label>Shadow Spread</label>
                  <div className="slider-container">
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, spread: Math.max(-10, prev.spread - 1) }))}>−</button>
                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="1"
                      value={shadowSettings.spread}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, spread: parseInt(e.target.value) }))}
                      className="modern-slider"
                    />
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, spread: Math.min(10, prev.spread + 1) }))}>+</button>
                    <input
                      type="number"
                      min="-10"
                      max="10"
                      value={shadowSettings.spread}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, spread: Math.max(-10, Math.min(10, parseInt(e.target.value) || 0)) }))}
                      className="slider-input"
                    />
                    <button className="reset-btn-small" onClick={() => setShadowSettings(prev => ({ ...prev, spread: 0 }))}>
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="slider-group">
                  <label>Shadow Opacity</label>
                  <div className="slider-container">
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, opacity: Math.max(0, prev.opacity - 0.1) }))}>−</button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={shadowSettings.opacity}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, opacity: parseFloat(e.target.value) }))}
                      className="modern-slider"
                    />
                    <button className="slider-btn" onClick={() => setShadowSettings(prev => ({ ...prev, opacity: Math.min(1, prev.opacity + 0.1) }))}>+</button>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={Math.round(shadowSettings.opacity * 100)}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, opacity: Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) / 100 }))}
                      className="slider-input"
                    />
                    <button className="reset-btn-small" onClick={() => setShadowSettings(prev => ({ ...prev, opacity: 0.5 }))}>
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="slider-group">
                  <label>Shadow Color</label>
                  <div className="shadow-color-container">
                    <input
                      type="color"
                      value={shadowSettings.color}
                      onChange={(e) => setShadowSettings(prev => ({ ...prev, color: e.target.value }))}
                      className="shadow-color-input"
                    />
                    <span className="color-hex">{shadowSettings.color.toUpperCase()}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
            )}

            <div className="aspect-ratio-section">
              <label>Select an Aspect Ratio</label>
              <div className="aspect-ratio-buttons">
                {aspectRatios.map((ratio) => (
                  <button
                    key={ratio.label}
                    onClick={() => {
                      console.log('🔄 Changing aspect ratio to:', ratio.label, '(' + ratio.value + ')');
                      setSelectedAspectRatio(ratio);
                      setCanvasKey(prev => prev + 1);
                    }}
                    className={`aspect-btn ${selectedAspectRatio.label === ratio.label ? 'active' : ''}`}
                  >
                    <div 
                      className="aspect-shape"
                      style={{
                        width: ratio.value >= 1 ? '24px' : `${24 * ratio.value}px`,
                        height: ratio.value <= 1 ? '24px' : `${24 / ratio.value}px`,
                      }}
                    />
                    <span>{ratio.label}</span>
                  </button>
                ))}
              </div>
            </div>
            
            <button 
              onClick={handleDirectDownload} 
              className="download-button"
              style={{ marginTop: '20px' }}
            >
              Download
            </button>
          </div>
        </div>
      </div>

      <ExportPopup
        isOpen={showExportPopup}
        onClose={() => setShowExportPopup(false)}
        onExport={handleExport}
        exportFormat={exportFormat}
        setExportFormat={setExportFormat}
        exportScale={exportScale}
        setExportScale={setExportScale}
        outputResolution={getOutputResolution()}
      />
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/editor" element={<EditorComponent />} />
      </Routes>
    </Router>
  );
}

export default App;
