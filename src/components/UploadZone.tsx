import React, { useRef, useState } from 'react';
import { Upload, FolderOpen, Trash2, Image } from 'lucide-react';
import type { ImageItem } from '../utils/layoutEngine';

interface UploadZoneProps {
  images: ImageItem[];
  onAddImages: (newImages: { url: string; file: File; name: string }[]) => void;
  onRemoveImage: (id: string) => void;
  onChangePriority: (id: string, priority: number) => void;
  usePriorities: boolean;
  onTogglePriorities: (val: boolean) => void;
  onClearAll: () => void;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
  images,
  onAddImages,
  onRemoveImage,
  onChangePriority,
  usePriorities,
  onTogglePriorities,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const processFiles = (files: FileList) => {
    const validImages: { url: string; file: File; name: string }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        validImages.push({
          url,
          file,
          name: file.name,
        });
      }
    }
    if (validImages.length > 0) {
      onAddImages(validImages);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files);
    }
  };

  const triggerFileInput = () => fileInputRef.current?.click();
  const triggerFolderInput = () => folderInputRef.current?.click();

  return (
    <div className="upload-grid">
      {/* Left side: Upload area */}
      <div className="upload-controls-container">
        <div
          className={`dropzone ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden-input"
            onChange={handleFileChange}
          />
          
          <input
            ref={folderInputRef}
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            className="hidden-input"
            onChange={handleFileChange}
            {...({ webkitdirectory: '', directory: '' } as any)}
          />

          <div className="dropzone-icon">
            <Upload size={48} />
          </div>
          <h3 className="dropzone-title">Arrastra tus fotos aquí</h3>
          <p className="dropzone-desc">o haz clic para buscar archivos locales</p>
          
          <div className="upload-actions" onClick={(e) => e.stopPropagation()}>
            <button className="btn btn-primary" onClick={triggerFileInput}>
              <Image size={18} />
              Cargar Imágenes
            </button>
            <button className="btn btn-secondary" onClick={triggerFolderInput}>
              <FolderOpen size={18} />
              Cargar Carpeta
            </button>
          </div>
        </div>
      </div>

      {/* Right side: Loaded images list */}
      <div className="preview-card">
        <div className="preview-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Imágenes Cargadas ({images.length})</h2>
            {images.length > 0 && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={usePriorities}
                  onChange={(e) => onTogglePriorities(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                Activar niveles de prioridad
              </label>
            )}
          </div>
          {images.length > 0 && (
            <button
              type="button"
              className="btn-text"
              style={{ color: 'oklch(60% 0.18 20)', display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem' }}
              onClick={onClearAll}
            >
              <Trash2 size={14} />
              Borrar todo
            </button>
          )}
        </div>

        {images.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-ink-muted)', textAlign: 'center', padding: '2rem' }}>
            <Image size={36} style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <p>No hay imágenes cargadas aún.</p>
            <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>Las imágenes que agregues aparecerán aquí para asignarles prioridad.</p>
          </div>
        ) : (
          <div className="preview-list">
            {!usePriorities && (
              <div style={{ backgroundColor: 'oklch(58% 0.16 195 / 0.05)', border: '1px solid var(--color-primary-light)', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--color-primary)', marginBottom: '0.5rem', lineHeight: 1.3 }}>
                💡 <strong>Niveles desactivados:</strong> El sistema priorizará y ordenará aleatoriamente tus imágenes en la mejor grilla posible.
              </div>
            )}
            {images.map((img) => (
              <div key={img.id} className="preview-item" style={{ opacity: usePriorities ? 1 : 0.85 }}>
                <img src={img.url} alt={img.name} className="preview-img" />
                <div className="preview-info">
                  <div className="preview-name" title={img.name}>
                    {img.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Prioridad:</span>
                    <div className="priority-selector" style={{ opacity: usePriorities ? 1 : 0.5, pointerEvents: usePriorities ? 'auto' : 'none' }}>
                      {[1, 2, 3].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          className={`priority-btn ${img.priority === lvl ? 'active' : ''}`}
                          onClick={() => onChangePriority(img.id, lvl)}
                          title={`Prioridad ${lvl}`}
                          disabled={!usePriorities}
                        >
                          {lvl}
                        </button>
                      ))}
                      
                      {/* Personalizado level field */}
                      <span style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)', marginLeft: '0.25rem' }}>O:</span>
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={img.priority}
                        disabled={!usePriorities}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          onChangePriority(img.id, Math.max(1, val));
                        }}
                        style={{
                          width: '45px',
                          padding: '2px 4px',
                          border: '1px solid var(--color-border)',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontWeight: 'bold',
                          fontSize: '0.75rem',
                          backgroundColor: usePriorities ? 'var(--color-surface)' : 'var(--color-bg)',
                          color: usePriorities ? 'var(--color-ink)' : 'var(--color-ink-muted)',
                          outline: 'none'
                        }}
                        title="Nivel de prioridad personalizado (Escribe cualquier número)"
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ color: 'oklch(60% 0.18 20)' }}
                  onClick={() => onRemoveImage(img.id)}
                  title="Eliminar imagen"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
