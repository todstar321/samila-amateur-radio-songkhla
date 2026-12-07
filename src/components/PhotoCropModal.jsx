import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Check,
  Move,
  Camera,
} from 'lucide-react';

/**
 * Interactive 2-Inch Portrait Photo Cropper (ขนาดมาตรฐานรูปติดบัตร 2 นิ้ว: 4.0 x 5.2 ซม.)
 * Supports mouse drag, touch drag, zoom slider (+/-), wheel zoom, and 90° rotation.
 * Outputs a crisp 600x780 JPEG Blob + DataURL locally (no premature server upload).
 */
export default function PhotoCropModal({
  isOpen,
  imageSrc,
  onClose,
  onConfirmCrop,
}) {
  // Crop frame display dimensions (exact 2-inch Thai ID photo ratio: 4.0 x 5.2 cm = 10 : 13)
  const FRAME_W = 240;
  const FRAME_H = 312;
  const OUTPUT_W = 600;
  const OUTPUT_H = 780;

  const [imgMeta, setImgMeta] = useState({ w: 0, h: 0, loaded: false });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const imgRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setImgMeta({ w: 0, h: 0, loaded: false });
  }, [isOpen, imageSrc]);

  if (!isOpen || !imageSrc) return null;

  // Effective oriented dimensions
  const isRotated90 = rotation % 180 !== 0;
  const effW = isRotated90 ? imgMeta.h : imgMeta.w;
  const effH = isRotated90 ? imgMeta.w : imgMeta.h;

  // Base cover scale so the image fills the 2-inch frame cleanly at zoom = 1
  const baseScale =
    effW > 0 && effH > 0 ? Math.max(FRAME_W / effW, FRAME_H / effH) : 1;
  const totalScale = baseScale * zoom;

  const clampOffset = (nx, ny, nextZoom = zoom, nextRot = rotation) => {
    const rot90 = nextRot % 180 !== 0;
    const ew = rot90 ? imgMeta.h : imgMeta.w;
    const eh = rot90 ? imgMeta.w : imgMeta.h;
    if (!ew || !eh) return { x: nx, y: ny };
    const bScale = Math.max(FRAME_W / ew, FRAME_H / eh);
    const sc = bScale * nextZoom;
    const maxX = Math.max(0, (ew * sc - FRAME_W) / 2);
    const maxY = Math.max(0, (eh * sc - FRAME_H) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setIsDragging(true);
    dragStartRef.current = {
      x: clientX,
      y: clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleZoomChange = (nextZoom) => {
    const clampedZ = Math.max(1, Math.min(3.5, Number(nextZoom)));
    setZoom(clampedZ);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZ, rotation));
  };

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom, nextRot));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    handleZoomChange((zoom + delta).toFixed(2));
  };

  // Render exact 2-inch cropped canvas (600 x 780 px)
  const handleConfirm = () => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgMeta.loaded) return;

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_W;
    canvas.height = OUTPUT_H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_W, OUTPUT_H);

    const ratio = OUTPUT_W / FRAME_W; // 2.5x display frame to 600x780 output
    ctx.save();
    ctx.translate(OUTPUT_W / 2 + offset.x * ratio, OUTPUT_H / 2 + offset.y * ratio);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(totalScale * ratio, totalScale * ratio);
    ctx.drawImage(imgEl, -imgMeta.w / 2, -imgMeta.h / 2, imgMeta.w, imgMeta.h);
    ctx.restore();

    const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    canvas.toBlob(
      (blob) => {
        onConfirmCrop({ dataUrl: croppedDataUrl, blob });
        onClose();
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-300 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Sarabun', 'Prompt', sans-serif" }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#07192f] via-[#0c2746] to-[#07192f] text-white px-5 py-4 flex items-center justify-between border-b-2 border-amber-400/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                ปรับขนาดรูปถ่ายหน้าตรง 2 นิ้ว
              </h3>
              <p className="text-[11px] text-sky-200">
                สัดส่วนมาตรฐาน 4.0 × 5.2 ซม. • ลากเพื่อจัดตำแหน่ง และย่อ-ขยายได้
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Crop Workspace */}
        <div className="p-5 bg-slate-900 flex flex-col items-center space-y-3 select-none">
          <div className="text-[11px] text-sky-200 flex items-center gap-1.5 bg-slate-800/90 px-3 py-1 rounded-full border border-slate-700">
            <Move className="w-3.5 h-3.5 text-amber-300" />
            <span>ลากภาพจัดใบหน้าให้อยู่ในกรอบ แล้วเลื่อนแถบย่อ-ขยายด้านล่าง</span>
          </div>

          {/* 2-Inch Portrait Viewport */}
          <div
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            onWheel={handleWheel}
            style={{ width: `${FRAME_W}px`, height: `${FRAME_H}px`, touchAction: 'none' }}
            className={`relative overflow-hidden rounded-xl border-2 border-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,0.2)] bg-slate-800 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Transformable Image */}
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop source"
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) => {
                const nw = e.currentTarget.naturalWidth;
                const nh = e.currentTarget.naturalHeight;
                setImgMeta({ w: nw, h: nh, loaded: true });
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: imgMeta.w ? `${imgMeta.w}px` : 'auto',
                height: imgMeta.h ? `${imgMeta.h}px` : 'auto',
                maxWidth: 'none',
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${totalScale})`,
                transformOrigin: 'center center',
              }}
            />

            {/* Subtle 2-Inch Portrait Alignment Guide Overlay */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 240 312"
            >
              {/* Rule of thirds faint grid */}
              <line x1="80" y1="0" x2="80" y2="312" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
              <line x1="160" y1="0" x2="160" y2="312" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
              <line x1="0" y1="104" x2="240" y2="104" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
              <line x1="0" y1="208" x2="240" y2="208" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
              {/* Head oval guide */}
              <ellipse
                cx="120"
                cy="122"
                rx="54"
                ry="70"
                fill="none"
                stroke="rgba(251,191,36,0.65)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              {/* Shoulders guide */}
              <path
                d="M 32 312 Q 46 226 120 222 Q 194 226 208 312"
                fill="none"
                stroke="rgba(251,191,36,0.55)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            </svg>

            {/* 2-Inch Badge */}
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/75 text-amber-300 font-mono text-[10px] font-bold pointer-events-none">
              2 นิ้ว (4×5.2 ซม.)
            </span>
          </div>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="p-4 sm:p-5 bg-white space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>ย่อ / ขยายรูปภาพ (Zoom)</span>
              <span className="font-mono text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleZoomChange((zoom - 0.15).toFixed(2))}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                title="ย่อภาพ"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="1"
                max="3.5"
                step="0.05"
                value={zoom}
                onChange={(e) => handleZoomChange(e.target.value)}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-700"
              />
              <button
                type="button"
                onClick={() => handleZoomChange((zoom + 0.15).toFixed(2))}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                title="ขยายภาพ"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Rotate & Reset Buttons */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRotate}
              className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200"
            >
              <RotateCw className="w-3.5 h-3.5 text-sky-700" />
              <span>หมุนภาพ 90°</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>รีเซ็ตตำแหน่ง</span>
            </button>
          </div>

          {/* Action Footer */}
          <div className="pt-2 border-t border-slate-200 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs sm:text-sm transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!imgMeta.loaded}
              className="flex-1 py-2.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>ยืนยันใช้รูปขนาด 2 นิ้วนี้</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
