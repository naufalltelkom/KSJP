import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const PREVIEW_SIZE = 256;
const OUTPUT_SIZE = 320;

/**
 * Interactive profile photo uploader & framing/zoom editor so users can pick any image,
 * resize/zoom, pan/drag, rotate, and fit cleanly before saving persistently to PostgreSQL.
 */
export default function ProfilePhotoModal({
  open,
  currentPhoto,
  onClose,
  onSave,
  onDelete,
}) {
  const fileInputRef = useRef(null);
  const dragRef = useRef(null);
  const pinchRef = useRef(null);

  const [imageSrc, setImageSrc] = useState('');
  const [imageEl, setImageEl] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setImageSrc(currentPhoto || '');
  }, [open, currentPhoto]);

  useEffect(() => {
    if (!imageSrc) {
      setImageEl(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      setImageEl(img);
    };
    img.onerror = () => {
      if (cancelled) return;
      setError('Gagal membaca berkas gambar. Pilih gambar lain.');
      setImageEl(null);
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  if (!open) return null;

  const isQuarterTurn = rotation % 180 !== 0;
  const effW = imageEl ? (isQuarterTurn ? imageEl.naturalHeight : imageEl.naturalWidth) : 1;
  const effH = imageEl ? (isQuarterTurn ? imageEl.naturalWidth : imageEl.naturalHeight) : 1;

  // coverScale = scale so the image fills PREVIEW_SIZE x PREVIEW_SIZE completely
  const coverScale = imageEl ? Math.max(PREVIEW_SIZE / effW, PREVIEW_SIZE / effH) : 1;
  // fitScale = scale relative to coverScale where the entire image fits inside frame without cropping
  const containRatio = imageEl ? Math.min(PREVIEW_SIZE / effW, PREVIEW_SIZE / effH) / coverScale : 1;

  const renderedW = imageEl ? imageEl.naturalWidth * coverScale * zoom : PREVIEW_SIZE;
  const renderedH = imageEl ? imageEl.naturalHeight * coverScale * zoom : PREVIEW_SIZE;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, WEBP, GIF, dll).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRotation(0);
        setOffset({ x: 0, y: 0 });
        setZoom(1);
        setImageSrc(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Gagal membaca foto yang dipilih.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e) => {
    if (!imageEl || e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: Math.max(-240, Math.min(240, dragRef.current.originX + dx)),
      y: Math.max(-240, Math.min(240, dragRef.current.originY + dy)),
    });
  };

  const handlePointerUp = (e) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinchRef.current = { dist, startZoom: zoom };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const ratio = dist / Math.max(1, pinchRef.current.dist);
      setZoom(Number(Math.max(0.45, Math.min(3.5, pinchRef.current.startZoom * ratio)).toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  const handleWheel = (e) => {
    if (!imageEl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Number(Math.max(0.45, Math.min(3.5, prev + delta)).toFixed(2)));
  };

  const exportCroppedDataUrl = () => {
    if (!imageEl) return null;

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const scaleRatio = OUTPUT_SIZE / PREVIEW_SIZE;

    // Clean Coastal Navy backdrop if photo is zoomed smaller than cover frame
    ctx.fillStyle = '#123249';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    ctx.save();
    ctx.translate(
      OUTPUT_SIZE / 2 + offset.x * scaleRatio,
      OUTPUT_SIZE / 2 + offset.y * scaleRatio
    );
    ctx.rotate((rotation * Math.PI) / 180);

    const drawW = imageEl.naturalWidth * coverScale * zoom * scaleRatio;
    const drawH = imageEl.naturalHeight * coverScale * zoom * scaleRatio;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imageEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    let output = canvas.toDataURL('image/webp', 0.86);
    if (!output.startsWith('data:image/webp')) {
      output = canvas.toDataURL('image/jpeg', 0.88);
    }
    if (output.length > 500000) {
      output = canvas.toDataURL('image/jpeg', 0.72);
    }
    return output;
  };

  const handleSave = async () => {
    const dataUrl = exportCroppedDataUrl();
    if (!dataUrl) {
      setError('Pilih foto terlebih dahulu sebelum menyimpan.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(dataUrl);
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan foto profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setSaving(true);
    setError('');
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menghapus foto profil.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#061222]/70 backdrop-blur-xs"
    >
      <div className="ksjp-modal-pop w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl coastal-glass-tile shadow-2xl">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#061222] to-[#123249] border-b border-[#2D5B75] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
              PROFIL PENGGUNA KSJP
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              Atur &amp; Paskan Foto Profil
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            aria-label="Tutup editor foto"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {error && (
            <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-2.5 text-xs font-semibold text-[#061222]">
              {error}
            </div>
          )}

          {/* Interactive Drag + Zoom Framing Canvas */}
          <div className="flex flex-col items-center gap-3">
            {imageEl ? (
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onWheel={handleWheel}
                style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
                className="relative rounded-2xl bg-[#123249] border-2 border-[#2D5B75] overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none shadow-lg"
              >
                <img
                  src={imageSrc}
                  alt="Preview Foto Profil"
                  draggable={false}
                  style={{
                    width: `${renderedW}px`,
                    height: `${renderedH}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                />
                {/* Soft circular avatar guide ring (shows circle header crop + rounded-square profile) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-white/75 shadow-[0_0_0_999px_rgba(6,18,34,0.22)]"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
                className="rounded-2xl coastal-glass-subtile border-2 border-dashed border-[#2D5B75]/45 flex flex-col items-center justify-center gap-2.5 p-6 text-center cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#123249] text-white flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[26px]">add_a_photo</span>
                </div>
                <div className="text-sm font-extrabold text-[#061222]">Pilih Foto Bebas</div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  Klik di sini untuk memilih foto apa saja dari galeri HP atau laptop.
                </div>
              </button>
            )}

            {imageEl && (
              <p className="text-[11px] font-medium text-slate-600 text-center">
                Geser foto untuk mengatur posisi, lalu atur ukuran dengan slider di bawah.
              </p>
            )}
          </div>

          {/* Resize / Zoom Slider & Framing Controls */}
          {imageEl && (
            <div className="rounded-2xl coastal-glass-subtile p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#061222]">
                <span>Ukuran &amp; Zoom</span>
                <span className="font-mono text-[#123249]">{Math.round(zoom * 100)}%</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Number(Math.max(0.45, z - 0.1).toFixed(2)))}
                  className="w-8 h-8 rounded-xl bg-white border border-[#E2E8F0] text-[#061222] flex items-center justify-center cursor-pointer hover:bg-[#EBF3F9]"
                  aria-label="Perkecil foto"
                >
                  <span className="material-symbols-outlined text-[18px]">zoom_out</span>
                </button>
                <input
                  type="range"
                  min="0.45"
                  max="3.5"
                  step="0.02"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  aria-label="Atur ukuran foto profil"
                  className="flex-1 accent-[#123249] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setZoom((z) => Number(Math.min(3.5, z + 0.1).toFixed(2)))}
                  className="w-8 h-8 rounded-xl bg-white border border-[#E2E8F0] text-[#061222] flex items-center justify-center cursor-pointer hover:bg-[#EBF3F9]"
                  aria-label="Perbesar foto"
                >
                  <span className="material-symbols-outlined text-[18px]">zoom_in</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setZoom(Number(Math.max(0.45, Math.min(1, containRatio)).toFixed(2)));
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EBF3F9] border border-[#E2E8F0] text-[11px] font-bold text-[#123249] cursor-pointer"
                >
                  Muat Utuh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EBF3F9] border border-[#E2E8F0] text-[11px] font-bold text-[#123249] cursor-pointer"
                >
                  Paskan Penuh
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EBF3F9] border border-[#E2E8F0] text-[11px] font-bold text-[#123249] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">rotate_right</span>
                  Putar
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={saving}
              className="flex-1 min-w-[120px] rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] border border-[#E2E8F0] text-[#123249] font-bold py-2.5 px-3 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">photo_library</span>
              {imageEl ? 'Ganti Foto' : 'Pilih Foto'}
            </button>

            {currentPhoto && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-[#ba1a1a] font-bold py-2.5 px-3 text-xs sm:text-sm inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">delete</span>
                Hapus
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={!imageEl || saving}
              className="flex-1 min-w-[130px] rounded-xl bg-[#123249] hover:bg-[#0D2638] disabled:opacity-50 text-white font-bold py-2.5 px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">
                {saving ? 'progress_activity' : 'check_circle'}
              </span>
              {saving ? 'Menyimpan...' : 'Simpan Foto'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
