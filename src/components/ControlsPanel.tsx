import React from 'react';
import { Undo2, Redo2, ArrowLeft, Sliders } from 'lucide-react';

interface ControlsPanelProps {
  gapInner: number;
  setGapInner: (val: number) => void;
  gapOuter: number;
  setGapOuter: (val: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  exportQuality: 'low' | 'medium' | 'high';
  setExportQuality: (q: 'low' | 'medium' | 'high') => void;
  onBackToUpload: () => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  gapInner,
  setGapInner,
  gapOuter,
  setGapOuter,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  exportQuality,
  setExportQuality,
  onBackToUpload,
}) => {
  return (
    <div className="horizontal-toolbar">
      {/* Left: Back button */}
      <div>
        <button 
          className="btn btn-secondary" 
          onClick={onBackToUpload}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={14} />
          <span>Volver</span>
        </button>
      </div>

      {/* Middle: Gap adjustments inline */}
      <div className="toolbar-sliders">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-ink-muted)' }}>
          <Sliders size={14} />
          <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bordes:</span>
        </div>
        
        <div className="toolbar-slider-group">
          <span className="toolbar-label">
            Interior: <strong>{gapInner}px</strong>
          </span>
          <input
            type="range"
            min="0"
            max="40"
            value={gapInner}
            className="slider toolbar-slider-input"
            onChange={(e) => setGapInner(parseInt(e.target.value))}
          />
        </div>

        <div className="toolbar-slider-group">
          <span className="toolbar-label">
            Exterior: <strong>{gapOuter}px</strong>
          </span>
          <input
            type="range"
            min="0"
            max="40"
            value={gapOuter}
            className="slider toolbar-slider-input"
            onChange={(e) => setGapOuter(parseInt(e.target.value))}
          />
        </div>
      </div>

      {/* Right: History & Export dropdown */}
      <div className="toolbar-right">
        {/* Undo / Redo */}
        <div className="toolbar-history">
          <button
            className="btn-icon toolbar-icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Deshacer (Ctrl+Z)"
            style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
          >
            <Undo2 size={14} />
          </button>
          <button
            className="btn-icon toolbar-icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Rehacer (Ctrl+Y)"
            style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
          >
            <Redo2 size={14} />
          </button>
        </div>

        {/* Quality select dropdown */}
        <div className="toolbar-quality">
          <span className="toolbar-label" style={{ fontWeight: 600 }}>Calidad:</span>
          <select
            value={exportQuality}
            onChange={(e) => setExportQuality(e.target.value as any)}
            className="toolbar-select"
            style={{
              padding: '0.4rem 1.5rem 0.4rem 0.6rem',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-surface)',
              fontFamily: 'var(--font-sans)',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--color-ink)',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="low">Baja (1x)</option>
            <option value="medium">Media (2x)</option>
            <option value="high">Alta (4x)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
