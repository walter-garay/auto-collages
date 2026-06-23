import { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  Download,
  Shuffle,
  Sparkles,
  ArrowRight,
  Printer,
  Grid
} from 'lucide-react';
import { generateCollageLayout } from './utils/layoutEngine';
import type { CollageLayout, ImageItem } from './utils/layoutEngine';
import { UploadZone } from './components/UploadZone';
import { CollageFrame } from './components/CollageFrame';
import { ControlsPanel } from './components/ControlsPanel';

type AspectRatio = '9:16' | '16:9' | '1:1';

interface HistoryState {
  selectedLayouts: Record<AspectRatio, CollageLayout>;
  gapInner: number;
  gapOuter: number;
  images: ImageItem[];
}

function App() {
  // Views
  const [activeView, setActiveView] = useState<'upload' | 'results'>('upload');

  // Input states
  const [images, setImages] = useState<ImageItem[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<AspectRatio[]>(['9:16', '16:9', '1:1']);
  
  // Customization states
  const [gapInner, setGapInner] = useState<number>(10);
  const [gapOuter, setGapOuter] = useState<number>(10);
  const [exportQuality, setExportQuality] = useState<'low' | 'medium' | 'high'>('medium');

  // Priorities enabled state (disabled by default)
  const [usePriorities, setUsePriorities] = useState<boolean>(false);

  // Active aspect ratio format tab inside editor
  const [activeFormatTab, setActiveFormatTab] = useState<AspectRatio | null>(null);

  // Collages results
  const [selectedLayouts, setSelectedLayouts] = useState<Record<AspectRatio, CollageLayout>>({
    '9:16': { type: 'grid', slots: [] },
    '16:9': { type: 'grid', slots: [] },
    '1:1': { type: 'grid', slots: [] },
  });

  // Secondary variants (pre-generated structured layouts)
  const [layoutVariants, setLayoutVariants] = useState<Record<AspectRatio, CollageLayout[]>>({
    '9:16': [],
    '16:9': [],
    '1:1': [],
  });

  // Shuffled position variants (pre-generated image order variations of the ACTIVE layout)
  const [positionVariants, setPositionVariants] = useState<Record<AspectRatio, CollageLayout[]>>({
    '9:16': [],
    '16:9': [],
    '1:1': [],
  });

  // Tab state for variants: 'layouts' (different structures) or 'positions' (shuffled orders)
  const [variantTab, setVariantTab] = useState<Record<AspectRatio, 'layouts' | 'positions'>>({
    '9:16': 'layouts',
    '16:9': 'layouts',
    '1:1': 'layouts',
  });

  // Swap states (stores the selected image ID per aspect ratio)
  const [swapSelectedId, setSwapSelectedId] = useState<Record<AspectRatio, string | null>>({
    '9:16': null,
    '16:9': null,
    '1:1': null,
  });

  // History Stack
  const [historyStack, setHistoryStack] = useState<HistoryState[]>([]);
  const [historyPointer, setHistoryPointer] = useState<number>(-1);

  // Helper to push a new state to the history stack
  const pushHistoryState = (
    nextLayouts: Record<AspectRatio, CollageLayout>,
    nextGapInner: number,
    nextGapOuter: number,
    nextImages: ImageItem[]
  ) => {
    const newState: HistoryState = {
      selectedLayouts: JSON.parse(JSON.stringify(nextLayouts)),
      gapInner: nextGapInner,
      gapOuter: nextGapOuter,
      images: JSON.parse(JSON.stringify(nextImages)),
    };

    const currentHistory = historyStack.slice(0, historyPointer + 1);
    const updatedHistory = [...currentHistory, newState];

    setHistoryStack(updatedHistory);
    setHistoryPointer(updatedHistory.length - 1);
  };

  // Undo / Redo Actions
  const handleUndo = () => {
    if (historyPointer > 0) {
      const prevIndex = historyPointer - 1;
      const state = historyStack[prevIndex];
      setHistoryPointer(prevIndex);
      
      setSelectedLayouts(JSON.parse(JSON.stringify(state.selectedLayouts)));
      setGapInner(state.gapInner);
      setGapOuter(state.gapOuter);
      setImages(JSON.parse(JSON.stringify(state.images)));
    }
  };

  const handleRedo = () => {
    if (historyPointer < historyStack.length - 1) {
      const nextIndex = historyPointer + 1;
      const state = historyStack[nextIndex];
      setHistoryPointer(nextIndex);

      setSelectedLayouts(JSON.parse(JSON.stringify(state.selectedLayouts)));
      setGapInner(state.gapInner);
      setGapOuter(state.gapOuter);
      setImages(JSON.parse(JSON.stringify(state.images)));
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeView !== 'results') return;

      const isCtrl = e.ctrlKey || e.metaKey;
      if (isCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (isCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, historyPointer, historyStack]);

  // Image Upload Handlers
  const handleAddImages = (newImgs: { url: string; file: File; name: string }[]) => {
    const added: ImageItem[] = newImgs.map((img) => ({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      url: img.url,
      name: img.name,
      priority: 1, // Default priority
    }));
    setImages((prev) => [...prev, ...added]);
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleChangePriority = (id: string, priority: number) => {
    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, priority } : img))
    );
  };

  const handleFormatToggle = (format: AspectRatio) => {
    if (selectedFormats.includes(format)) {
      if (selectedFormats.length > 1) {
        setSelectedFormats((prev) => prev.filter((f) => f !== format));
      }
    } else {
      setSelectedFormats((prev) => [...prev, format]);
    }
  };

  // Collage Generation
  const handleGenerateCollages = () => {
    if (images.length < 2) return;

    const initialLayouts: Record<AspectRatio, CollageLayout> = {
      '9:16': { type: 'grid', slots: [] },
      '16:9': { type: 'grid', slots: [] },
      '1:1': { type: 'grid', slots: [] },
    };

    const initialLayoutVariants: Record<AspectRatio, CollageLayout[]> = {
      '9:16': [],
      '16:9': [],
      '1:1': [],
    };

    const initialPositionVariants: Record<AspectRatio, CollageLayout[]> = {
      '9:16': [],
      '16:9': [],
      '1:1': [],
    };

    selectedFormats.forEach((format) => {
      const ratioNum = format === '9:16' ? 9 / 16 : format === '16:9' ? 16 / 9 : 1.0;

      // Fallback: If user priorities are disabled, internally assign random priority weights
      // (1, 2, or 3) to generate a beautiful, dynamic layout rather than a flat, uniform grid.
      const imagesForLayout = usePriorities
        ? images
        : images.map((img, index) => {
            // Assign priorities procedurally to mix large, medium, and small blocks beautifully
            const pVal = (index % 5 === 0) ? 1 : (index % 3 === 0) ? 2 : 3;
            return { ...img, priority: pVal };
          });

      // 1. Principal Collage: Grid strategy respecting priorities (greedy growth, no duplicates)
      const mainLayout = generateCollageLayout(imagesForLayout, ratioNum, 'grid', true, 0);
      initialLayouts[format] = mainLayout;

      // 2. Structural Layout Variants
      const variants: CollageLayout[] = [
        // Variant A: BSP respecting priorities
        generateCollageLayout(imagesForLayout, ratioNum, 'bsp', true, 1),
        // Variant B: BSP ignoring priorities (fully organic split coordinates)
        generateCollageLayout(images, ratioNum, 'bsp', false, 2),
        // Variant C: Stripe layout respecting priorities
        generateCollageLayout(imagesForLayout, ratioNum, 'stripe', true, 3),
        // Variant D: Stripe layout ignoring priorities
        generateCollageLayout(images, ratioNum, 'stripe', false, 4),
      ];
      initialLayoutVariants[format] = variants;

      // 3. Position Variants: Shuffled image positions inside the ACTIVE layout
      initialPositionVariants[format] = generatePositionVariantsForLayout(mainLayout, imagesForLayout);
    });

    setSelectedLayouts(initialLayouts);
    setLayoutVariants(initialLayoutVariants);
    setPositionVariants(initialPositionVariants);
    setVariantTab({
      '9:16': 'layouts',
      '16:9': 'layouts',
      '1:1': 'layouts',
    });
    setSwapSelectedId({
      '9:16': null,
      '16:9': null,
      '1:1': null,
    });

    // Set first selected format as default active tab
    setActiveFormatTab(selectedFormats[0]);

    // Initialize history stack
    const initialHistoryState: HistoryState = {
      selectedLayouts: JSON.parse(JSON.stringify(initialLayouts)),
      gapInner,
      gapOuter,
      images: JSON.parse(JSON.stringify(images)),
    };
    setHistoryStack([initialHistoryState]);
    setHistoryPointer(0);

    setActiveView('results');
  };

  // Position Variants Generator: Same layout structure, shuffled image assignments
  const generatePositionVariantsForLayout = (
    baseLayout: CollageLayout,
    _currentImages: ImageItem[]
  ): CollageLayout[] => {
    const list: CollageLayout[] = [];
    const imageIds = baseLayout.slots.map((s) => s.imageId);

    for (let i = 0; i < 4; i++) {
      // Shuffle image IDs array
      const shuffledIds = [...imageIds];
      for (let j = shuffledIds.length - 1; j > 0; j--) {
        const rand = Math.floor(Math.random() * (j + 1));
        [shuffledIds[j], shuffledIds[rand]] = [shuffledIds[rand], shuffledIds[j]];
      }

      // Re-assign shuffled IDs to the same coordinate slots
      const shuffledSlots = baseLayout.slots.map((slot, idx) => ({
        ...slot,
        imageId: shuffledIds[idx % shuffledIds.length],
      }));

      list.push({
        type: baseLayout.type,
        slots: shuffledSlots,
      });
    }

    return list;
  };

  // Image Swap Selection Logic
  const handleSelectForSwap = (format: AspectRatio, imageId: string) => {
    const currentSelected = swapSelectedId[format];

    if (!currentSelected) {
      setSwapSelectedId((prev) => ({ ...prev, [format]: imageId }));
    } else if (currentSelected === imageId) {
      setSwapSelectedId((prev) => ({ ...prev, [format]: null }));
    } else {
      const activeLayout = selectedLayouts[format];
      const newSlots = activeLayout.slots.map((slot) => {
        if (slot.imageId === currentSelected) return { ...slot, imageId };
        if (slot.imageId === imageId) return { ...slot, imageId: currentSelected };
        return slot;
      });

      const nextLayouts = {
        ...selectedLayouts,
        [format]: {
          ...activeLayout,
          slots: newSlots,
        },
      };

      setSelectedLayouts(nextLayouts);
      setSwapSelectedId((prev) => ({ ...prev, [format]: null }));

      // Update position variants to adapt to the new swap context
      const newPosVariants = generatePositionVariantsForLayout(nextLayouts[format], images);
      setPositionVariants((prev) => ({ ...prev, [format]: newPosVariants }));

      // Save history
      pushHistoryState(nextLayouts, gapInner, gapOuter, images);
    }
  };

  // Shuffle Action: Randomly reorder images keeping layout intact
  const handleShufflePositions = (format: AspectRatio) => {
    const activeLayout = selectedLayouts[format];
    const imageIds = activeLayout.slots.map((s) => s.imageId);

    for (let i = imageIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imageIds[i], imageIds[j]] = [imageIds[j], imageIds[i]];
    }

    const shuffledSlots = activeLayout.slots.map((slot, index) => ({
      ...slot,
      imageId: imageIds[index],
    }));

    const nextLayouts = {
      ...selectedLayouts,
      [format]: {
        ...activeLayout,
        slots: shuffledSlots,
      },
    };

    setSelectedLayouts(nextLayouts);

    const newPosVariants = generatePositionVariantsForLayout(nextLayouts[format], images);
    setPositionVariants((prev) => ({ ...prev, [format]: newPosVariants }));

    // Save history
    pushHistoryState(nextLayouts, gapInner, gapOuter, images);
  };

  // Select a variant layout/position from the carousel
  const handleSelectVariant = (format: AspectRatio, variantLayout: CollageLayout) => {
    const nextLayouts = {
      ...selectedLayouts,
      [format]: variantLayout,
    };

    setSelectedLayouts(nextLayouts);

    const newPosVariants = generatePositionVariantsForLayout(variantLayout, images);
    setPositionVariants((prev) => ({ ...prev, [format]: newPosVariants }));

    // Save history
    pushHistoryState(nextLayouts, gapInner, gapOuter, images);
  };

  // History hooks for layout adjustment sliders (saves state on MouseUp)
  const handleGapChangeComplete = () => {
    pushHistoryState(selectedLayouts, gapInner, gapOuter, images);
  };

  // Helper to load an image asynchronously
  const loadImageHelper = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = url;
    });
  };

  // High Quality Export (PNG & PDF) via Canvas
  const handleExportCollage = async (format: AspectRatio, exportType: 'png' | 'pdf') => {
    const activeLayout = selectedLayouts[format];
    if (!activeLayout || activeLayout.slots.length === 0) return;

    let baseW = 1200;
    if (format === '9:16') baseW = 1080;
    else if (format === '16:9') baseW = 1920;

    let scale = 2;
    if (exportQuality === 'low') scale = 1;
    if (exportQuality === 'high') scale = 4;

    const canvasW = baseW * scale;
    let canvasH = canvasW;
    if (format === '9:16') canvasH = (canvasW * 16) / 9;
    else if (format === '16:9') canvasH = (canvasW * 9) / 16;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // High fidelity gap scaling
    const uiRepWidth = 500;
    const gapScale = canvasW / uiRepWidth;
    const scaledGapInner = gapInner * gapScale;
    const scaledGapOuter = gapOuter * gapScale;

    try {
      const imageMap = new Map(images.map((img) => [img.id, img]));
      const imagePromises = activeLayout.slots.map(async (slot) => {
        const imgItem = imageMap.get(slot.imageId);
        if (!imgItem) return null;
        try {
          const imgObj = await loadImageHelper(imgItem.url);
          return { slot, imgObj };
        } catch {
          return null;
        }
      });

      const loadedImages = await Promise.all(imagePromises);

      loadedImages.forEach((data) => {
        if (!data) return;
        const { slot, imgObj } = data;
        const { x, y, w, h } = slot;

        const tx = x * canvasW;
        const ty = y * canvasH;
        const tw = w * canvasW;
        const th = h * canvasH;

        const isLeftEdge = x < 0.01;
        const isRightEdge = (x + w) > 0.99;
        const isTopEdge = y < 0.01;
        const isBottomEdge = (y + h) > 0.99;

        const padLeft = isLeftEdge ? scaledGapOuter : scaledGapInner / 2;
        const padRight = isRightEdge ? scaledGapOuter : scaledGapInner / 2;
        const padTop = isTopEdge ? scaledGapOuter : scaledGapInner / 2;
        const padBottom = isBottomEdge ? scaledGapOuter : scaledGapInner / 2;

        const dx = tx + padLeft;
        const dy = ty + padTop;
        const dw = tw - padLeft - padRight;
        const dh = th - padTop - padBottom;

        if (dw <= 0 || dh <= 0) return;

        const imgAspect = imgObj.width / imgObj.height;
        const destAspect = dw / dh;

        let srcX = 0;
        let srcY = 0;
        let srcW = imgObj.width;
        let srcH = imgObj.height;

        if (imgAspect > destAspect) {
          srcW = imgObj.height * destAspect;
          srcX = (imgObj.width - srcW) / 2;
        } else {
          srcH = imgObj.width / destAspect;
          srcY = (imgObj.height - srcH) / 2;
        }

        ctx.drawImage(imgObj, srcX, srcY, srcW, srcH, dx, dy, dw, dh);
      });

      if (exportType === 'png') {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `collage-${format.replace(':', '-')}-${exportQuality}.png`;
        link.href = dataUrl;
        link.click();
      } else {
        const dataUrl = canvas.toDataURL('image/png', 0.95);
        let orientation: 'p' | 'l' = 'p';
        if (format === '16:9') orientation = 'l';

        const pdf = new jsPDF({
          orientation,
          unit: 'pt',
          format: [canvasW, canvasH]
        });

        pdf.addImage(dataUrl, 'PNG', 0, 0, canvasW, canvasH);
        pdf.save(`collage-${format.replace(':', '-')}-${exportQuality}.pdf`);
      }
    } catch (err) {
      console.error('Error generating canvas export:', err);
      alert('Hubo un problema al exportar el collage.');
    }
  };

  return (
    <>
      {/* Navbar Header */}
      <header>
        <div className="container header-content">
          <div className="logo" onClick={() => setActiveView('upload')}>
            <Grid size={24} style={{ color: 'var(--color-primary)' }} />
            <span>AutoCollage</span>
          </div>
          <div>
            {images.length > 0 && activeView === 'upload' && (
              <button
                className="btn btn-primary"
                onClick={handleGenerateCollages}
                disabled={images.length < 2}
              >
                Generar Collage
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {activeView === 'upload' ? (
          <div style={{ padding: '2.5rem 0' }}>
            {/* Landing Hero */}
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)', color: 'var(--color-ink)', fontWeight: 800 }}>
                Genera Collages Profesionales <br />
                <span style={{ color: 'var(--color-primary)' }}>al instante</span>
              </h1>
              <p style={{ color: 'var(--color-ink-muted)', fontSize: '1.15rem', maxWidth: '600px', margin: '1rem auto 0', lineHeight: 1.5 }}>
                Sube tus fotos, elige prioridades de tamaño y obtén distribuciones perfectas para tus redes sociales en segundos.
              </p>
            </div>

            {/* Step 1 Title Aligned */}
            <h2 className="step-title">1. Selecciona Formatos de Salida</h2>
            
            {/* Formats Selection Panel */}
            <div className="options-card">
              <div className="format-grid">
                <div
                  className={`format-checkbox ${selectedFormats.includes('9:16') ? 'active' : ''}`}
                  onClick={() => handleFormatToggle('9:16')}
                >
                  <div className="format-icon-shape format-9-16" />
                  <span>9:16 Vertical</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.8, marginTop: '0.25rem' }}>Stories / TikTok</span>
                </div>
                <div
                  className={`format-checkbox ${selectedFormats.includes('16:9') ? 'active' : ''}`}
                  onClick={() => handleFormatToggle('16:9')}
                >
                  <div className="format-icon-shape format-16-9" />
                  <span>16:9 Horizontal</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.8, marginTop: '0.25rem' }}>Presentación / YouTube</span>
                </div>
                <div
                  className={`format-checkbox ${selectedFormats.includes('1:1') ? 'active' : ''}`}
                  onClick={() => handleFormatToggle('1:1')}
                >
                  <div className="format-icon-shape format-1-1" />
                  <span>1:1 Cuadrado</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.8, marginTop: '0.25rem' }}>Feed / Instagram</span>
                </div>
              </div>
            </div>

            {/* Step 2 Title Aligned */}
            <h2 className="step-title" style={{ marginTop: '2.5rem' }}>2. Sube tus Imágenes</h2>

            {/* Upload Zone & Priority Assigner */}
            <div style={{ marginTop: '0.75rem' }}>
              <UploadZone
                images={images}
                onAddImages={handleAddImages}
                onRemoveImage={handleRemoveImage}
                onChangePriority={handleChangePriority}
                usePriorities={usePriorities}
                onTogglePriorities={setUsePriorities}
                onClearAll={() => setImages([])}
              />
            </div>

            {/* Large Generate Button */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '3rem' }}>
              <button
                className="btn btn-primary"
                style={{ padding: '1rem 3rem', fontSize: '1.1rem' }}
                onClick={handleGenerateCollages}
                disabled={images.length < 2}
              >
                <Sparkles size={20} />
                Generar Collage
              </button>
            </div>
            {images.length > 0 && images.length < 2 && (
              <p style={{ textAlign: 'center', color: 'oklch(60% 0.18 20)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                * Necesitas subir al menos 2 imágenes para poder generar los collages.
              </p>
            )}
          </div>
        ) : (
          /* Results View with Horizontal Toolbar & Spacious Editor */
          <div className="app-layout" onMouseUp={handleGapChangeComplete} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
            
            {/* COMPACT TOP TOOLBAR */}
            <ControlsPanel
              gapInner={gapInner}
              setGapInner={setGapInner}
              gapOuter={gapOuter}
              setGapOuter={setGapOuter}
              canUndo={historyPointer > 0}
              canRedo={historyPointer < historyStack.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
              exportQuality={exportQuality}
              setExportQuality={setExportQuality}
              onBackToUpload={() => setActiveView('upload')}
            />

            {/* TABS SWITCH FOR ASPECT RATIOS (NAV SWITCH) */}
            <div className="format-nav-switch">
              {selectedFormats.map((format) => (
                <button
                  key={format}
                  className={`format-nav-btn ${activeFormatTab === format ? 'active' : ''}`}
                  onClick={() => {
                    setActiveFormatTab(format);
                    // Clear pending swap selections
                    setSwapSelectedId((prev) => ({ ...prev, [format]: null }));
                  }}
                >
                  {format === '9:16' && 'Vertical (9:16)'}
                  {format === '16:9' && 'Horizontal (16:9)'}
                  {format === '1:1' && 'Cuadrado (1:1)'}
                </button>
              ))}
            </div>

            {/* Spacious Editor Workspace */}
            <div className="results-area" style={{ width: '100%' }}>
              {selectedFormats
                .filter((f) => f === activeFormatTab)
                .map((format) => {
                  const activeLayout = selectedLayouts[format];
                  if (!activeLayout) return null;

                  const layoutsList = layoutVariants[format] || [];
                  const positionsList = positionVariants[format] || [];
                  const activeTab = variantTab[format] || 'layouts';

                  return (
                    <div key={format} className="collage-section" style={{ padding: '1.5rem' }}>
                      <div className="spacious-workspace-grid">
                        
                        {/* LEFT COLUMN: Large High-Fidelity Collage Rendering (65% width) */}
                        <div className="workspace-main-panel">
                          <div className="main-collage-container" style={{ width: '100%' }}>
                            <CollageFrame
                              layout={activeLayout}
                              images={images}
                              aspectRatio={format}
                              gapInner={gapInner}
                              gapOuter={gapOuter}
                              swapSelectedId={swapSelectedId[format]}
                              onSelectForSwap={(imgId) => handleSelectForSwap(format, imgId)}
                              showPriorities={usePriorities && activeLayout.type === 'grid'}
                            />
                          </div>
                        </div>

                        {/* RIGHT COLUMN: Action and Variation Panels (35% width) */}
                        <div className="workspace-sidebar-panel">
                          {/* Collage Actions */}
                          <div className="sidebar-action-card">
                            <h3 className="sidebar-card-title">Acciones de Edición</h3>
                            
                            <div className="sidebar-action-buttons">
                              <button
                                className="btn btn-secondary"
                                style={{ width: '100%' }}
                                onClick={() => handleShufflePositions(format)}
                                title="Reordena aleatoriamente la ubicación de las imágenes en este collage"
                              >
                                <Shuffle size={16} />
                                Reordenar Posiciones
                              </button>
                              
                              <button
                                className="btn btn-primary"
                                style={{ width: '100%', marginTop: '0.5rem' }}
                                onClick={() => handleExportCollage(format, 'png')}
                              >
                                <Download size={16} />
                                Descargar PNG
                              </button>
                              
                              <button
                                className="btn btn-primary"
                                style={{ width: '100%', marginTop: '0.5rem', backgroundColor: 'var(--color-primary)' }}
                                onClick={() => handleExportCollage(format, 'pdf')}
                              >
                                <Printer size={16} />
                                Descargar PDF
                              </button>
                            </div>

                            {/* Swap helper text info */}
                            <p style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginTop: '0.75rem', lineHeight: 1.4 }}>
                              💡 <strong>Intercambiar:</strong> Haz clic en una foto para seleccionarla (se marcará con borde naranja), luego haz clic en otra foto para intercambiar posiciones.
                            </p>
                          </div>

                          {/* Variations Section */}
                          <div className="sidebar-action-card" style={{ marginTop: '1rem' }}>
                            <h3 className="sidebar-card-title">Variantes de Collage</h3>

                            {/* Tab toggles */}
                            <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', gap: '1rem', marginBottom: '0.75rem' }}>
                              <button
                                onClick={() => setVariantTab((prev) => ({ ...prev, [format]: 'layouts' }))}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  padding: '0.4rem 0.25rem',
                                  fontFamily: 'var(--font-heading)',
                                  fontWeight: 600,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  color: activeTab === 'layouts' ? 'var(--color-primary)' : 'var(--color-ink-muted)',
                                  borderBottom: activeTab === 'layouts' ? '2px solid var(--color-primary)' : '2px solid transparent',
                                  transition: 'var(--transition)',
                                }}
                              >
                                Grillas (Estructuras)
                              </button>
                              <button
                                onClick={() => setVariantTab((prev) => ({ ...prev, [format]: 'positions' }))}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  padding: '0.4rem 0.25rem',
                                  fontFamily: 'var(--font-heading)',
                                  fontWeight: 600,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  color: activeTab === 'positions' ? 'var(--color-primary)' : 'var(--color-ink-muted)',
                                  borderBottom: activeTab === 'positions' ? '2px solid var(--color-primary)' : '2px solid transparent',
                                  transition: 'var(--transition)',
                                }}
                              >
                                Posiciones (Aleatorio)
                              </button>
                            </div>

                            {/* Scrollable list of variant thumbnails */}
                            <div className="variants-vertical-list">
                              {(activeTab === 'layouts' ? layoutsList : positionsList).map((variant, vIdx) => {
                                const isActive = JSON.stringify(variant.slots) === JSON.stringify(activeLayout.slots);

                                return (
                                  <div
                                    key={vIdx}
                                    className={`variant-list-item-card ${isActive ? 'active' : ''}`}
                                    onClick={() => handleSelectVariant(format, variant)}
                                  >
                                    <div className="variant-item-thumb">
                                      <div
                                        style={{
                                          position: 'relative',
                                          width: '54px',
                                          aspectRatio: format === '9:16' ? '9/16' : format === '16:9' ? '16/9' : '1/1',
                                          backgroundColor: '#ffffff',
                                          borderRadius: '4px',
                                          overflow: 'hidden',
                                          boxShadow: 'var(--shadow-sm)',
                                        }}
                                      >
                                        {variant.slots.map((slot, sIdx) => {
                                          const img = images.find((i) => i.id === slot.imageId);
                                          if (!img) return null;
                                          return (
                                            <div
                                              key={sIdx}
                                              style={{
                                                position: 'absolute',
                                                left: `${slot.x * 100}%`,
                                                top: `${slot.y * 100}%`,
                                                width: `${slot.w * 100}%`,
                                                height: `${slot.h * 100}%`,
                                                padding: '0.5px',
                                                boxSizing: 'border-box',
                                              }}
                                            >
                                              <img
                                                src={img.url}
                                                alt=""
                                                style={{
                                                  width: '100%',
                                                  height: '100%',
                                                  objectFit: 'cover',
                                                  display: 'block',
                                                }}
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                    
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-ink)' }}>
                                        {activeTab === 'layouts'
                                          ? `Distribución ${variant.type === 'bsp' ? 'Fraccionada' : variant.type === 'grid' ? 'Priorizada' : 'Bandas'}`
                                          : `Combinación #${vIdx + 1}`}
                                      </div>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)', marginTop: '0.1rem' }}>
                                        Haz clic para aplicar este diseño
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer>
        <div className="container">
          <p>&copy; {new Date().getFullYear()} AutoCollage. Creado con amor y código limpio.</p>
        </div>
      </footer>

      {/* Floating WhatsApp Support Button */}
      <a
        href="https://wa.me/51934519338?text=Hola!%20Vengo%20desde%20AutoCollage%20y%20necesito%20soporte%20con%20la%20aplicaci%C3%B3n."
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-support-btn"
        title="Soporte por WhatsApp"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="currentColor"
        >
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.49-3.23c1.657.982 3.284 1.517 5.454 1.518 5.511 0 9.993-4.485 9.996-10.001.002-2.673-1.026-5.186-2.9-7.062-1.874-1.876-4.382-2.909-7.062-2.91-5.524 0-10.007 4.484-10.01 10.002-.001 2.008.528 3.967 1.537 5.717l-.986 3.6 3.693-.97.292.172zm11.595-5.01c-.32-.16-1.89-.933-2.181-1.038-.293-.106-.506-.16-.719.16-.213.319-.824.103-1.01.127-.188.024-.374-.16-.694-.32-1.354-.604-2.203-1.066-2.997-2.422-.203-.347.203-.322.58-.98.08-.133.04-.253-.02-.373-.06-.12-.507-1.222-.694-1.674-.183-.44-.383-.38-.507-.38-.13-.002-.277-.002-.423-.002-.147 0-.387.054-.587.272-.2.217-.765.748-.765 1.822 0 1.074.78 2.114.89 2.263.11.149 1.535 2.343 3.716 3.283.518.224.922.357 1.237.457.52.165.993.142 1.368.086.417-.06 1.89-.773 2.156-1.48.266-.707.266-1.314.187-1.44-.08-.127-.293-.207-.613-.367z" />
        </svg>
        <span className="whatsapp-text">Soporte</span>
      </a>
    </>
  );
}

export default App;
