import React, { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Upload, X } from 'lucide-react';

export interface SelectedDeviceFile {
  dataUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DeviceFilePickerButtonProps {
  label: string;
  changeLabel?: string;
  accept?: string;
  fileName?: string;
  previewUrl?: string;
  showImagePreview?: boolean;
  maxFileSizeMB?: number;
  onFileSelected: (file: SelectedDeviceFile) => void;
  onClear?: () => void;
  className?: string;
  buttonClassName?: string;
}

/**
 * بلوك استدعاء ورفع صورة أو ملف واحد من الجهاز بشكل موحد (داخل مجلد الشير المعزول).
 * يوفر قراءة آمنة عبر FileReader مع فحص الحجم ومعاينة فورية دون تكرار كود <input type="file">.
 */
export const DeviceFilePickerButton: React.FC<DeviceFilePickerButtonProps> = ({
  label,
  changeLabel,
  accept = 'image/*',
  fileName,
  previewUrl,
  showImagePreview = true,
  maxFileSizeMB = 10,
  onFileSelected,
  onClear,
  className = '',
  buttonClassName = ''
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxFileSizeMB * 1024 * 1024) {
      setErrorMsg(`حجم الملف يتجاوز الحد الأقصى (${maxFileSizeMB} ميجابايت).`);
      e.target.value = '';
      return;
    }

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        setErrorMsg('تعذر قراءة الملف المختار من الجهاز.');
        return;
      }
      onFileSelected({
        dataUrl: result,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size
      });
    };
    reader.onerror = () => {
      setErrorMsg('حدث خطأ أثناء قراءة الملف من الجهاز.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const hasSelection = Boolean(previewUrl || fileName);
  const isImagePreview =
    showImagePreview &&
    Boolean(previewUrl) &&
    (previewUrl!.startsWith('data:image/') ||
      /\.(png|jpe?g|webp|gif|svg)$/i.test(fileName || previewUrl!));

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold cursor-pointer transition-colors ${buttonClassName}`}
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>{hasSelection && changeLabel ? changeLabel : label}</span>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {hasSelection && (
          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200 max-w-full">
            {isImagePreview ? (
              <img
                src={previewUrl}
                alt={fileName || 'معاينة'}
                className="w-6 h-6 rounded object-cover border border-slate-700 shrink-0"
              />
            ) : previewUrl ? (
              <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            )}
            <span className="truncate max-w-[180px]">
              {fileName || 'تم اختيار ملف من الجهاز'}
            </span>
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                aria-label="إزالة الملف المختار"
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {errorMsg && <p className="text-[11px] text-rose-400 font-semibold">{errorMsg}</p>}
    </div>
  );
};
