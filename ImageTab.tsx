
import React, { useState, useRef } from 'react';
import { generateImage, editImage } from './geminiService';
import { GeneratedImage } from './types';
import { IconMagic, IconSpinner, IconDownload, IconQuote, IconImages, IconPlus } from './Icons';

interface ImageTabProps {
  images: GeneratedImage[];
  onAddImage: (img: GeneratedImage) => void;
}

const ImageTab: React.FC<ImageTabProps> = ({ images, onAddImage }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [editBase64, setEditBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAction = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    try {
      let url;
      if (editBase64) {
        url = await editImage(editBase64, prompt, 'image/png');
      } else {
        url = await generateImage(prompt);
      }
      
      if (url) {
        onAddImage({ id: Date.now().toString(), url, prompt, timestamp: new Date().toISOString() });
        setPrompt('');
        setEditBase64(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setEditBase64(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl p-6 rounded-3xl border dark:border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold arabic-serif flex items-center gap-2">
            <IconMagic className="text-amber-500" /> {editBase64 ? 'تعديل صورتك' : 'توليد الصور'}
          </h2>
          {editBase64 && <button onClick={() => setEditBase64(null)} className="text-xs text-red-500 font-bold">إلغاء التعديل</button>}
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          {!editBase64 && (
            <button onClick={() => fileInputRef.current?.click()} className="md:w-32 h-24 md:h-auto border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:border-blue-500 hover:text-blue-500 transition-all">
              <IconPlus className="w-8 h-8" />
              <span className="text-[10px] font-bold mt-1">تعديل صورة</span>
            </button>
          )}
          {editBase64 && <img src={editBase64} className="w-24 h-24 object-cover rounded-2xl border-2 border-blue-500" />}
          
          <input type="file" ref={fileInputRef} onChange={onFileSelect} hidden accept="image/*" />
          
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={editBase64 ? "وش تبي أغير في الصورة؟ (مثلاً: غير لون السيارة للأزرق)" : "صف الصورة التي تتخيلها... سم.."}
            className="flex-1 bg-white dark:bg-slate-800 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none shadow-inner"
          />
          <button
            onClick={handleAction}
            disabled={loading || !prompt.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 rounded-2xl font-bold transition-all shadow-lg flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {loading ? <IconSpinner /> : <IconMagic />}
            <span>{editBase64 ? 'تعديل' : 'توليد'}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-10">
        {images.map(img => (
          <div key={img.id} className="group relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-lg border dark:border-slate-800 transition-all hover:scale-[1.02]">
            <img src={img.url} className="w-full aspect-square object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
              <a href={img.url} download={`hf7-${img.id}.png`} className="bg-white p-3 rounded-xl shadow-xl hover:scale-110 transition-transform"><IconDownload /></a>
              <button onClick={() => setEditBase64(img.url)} className="bg-blue-600 text-white p-3 rounded-xl shadow-xl hover:scale-110 transition-transform"><IconMagic /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ImageTab;
