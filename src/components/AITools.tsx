import React, { useState, useRef } from 'react';
import { editImage, analyzeImage } from '../services/geminiService';
import { X, Sparkles, ScanEye, Upload, ArrowRight } from 'lucide-react';

interface AIToolsProps {
    onClose: () => void;
}

export const AITools: React.FC<AIToolsProps> = ({ onClose }) => {
    const [mode, setMode] = useState<'edit' | 'analyze'>('edit');
    const [image, setImage] = useState<string | null>(null);
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImage(reader.result as string);
                setResult(null);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAction = async () => {
        if (!image || !prompt) return;
        setLoading(true);
        setResult(null);
        try {
            if (mode === 'edit') {
                const editedImage = await editImage(image, prompt);
                setResult(editedImage);
            } else {
                const analysis = await analyzeImage(image, prompt);
                setResult(analysis);
            }
        } catch (error) {
            alert('AI Error: ' + error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl dark:border dark:border-slate-800">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <h2 className="text-xl font-black flex items-center gap-2 text-slate-900 dark:text-white">
                        <Sparkles className="text-indigo-600 dark:text-indigo-400" /> AI Studio
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400"><X /></button>
                </div>

                <div className="p-6 flex gap-4 border-b border-slate-100 dark:border-slate-800">
                    <button 
                        onClick={() => { setMode('edit'); setResult(null); }}
                        className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all ${mode === 'edit' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500 dark:ring-indigo-500/50' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-750'}`}
                    >
                        <Sparkles size={18} /> Magic Editor
                    </button>
                    <button 
                         onClick={() => { setMode('analyze'); setResult(null); }}
                        className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all ${mode === 'analyze' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500 dark:ring-indigo-500/50' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-750'}`}
                    >
                        <ScanEye size={18} /> Image Analysis
                    </button>
                </div>

                <div className="p-8 space-y-6">
                    {/* Image Upload */}
                    <div 
                        className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        onClick={() => fileRef.current?.click()}
                    >
                        <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={handleFile} />
                        {image ? (
                            <img src={image} alt="Preview" className="max-h-64 object-contain rounded-lg" />
                        ) : (
                            <>
                                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-4">
                                    <Upload size={32} />
                                </div>
                                <span className="text-slate-500 dark:text-slate-400 font-medium">Click to upload an image</span>
                            </>
                        )}
                    </div>

                    {/* Prompt */}
                    <div className="flex gap-2">
                        <input 
                            type="text" 
                            className="flex-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl px-6 py-4 font-medium outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-500 transition-all"
                            placeholder={mode === 'edit' ? "e.g., Make it look like a cyberpunk city" : "e.g., Identify the plants in this image"}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                        <button 
                            disabled={loading || !image || !prompt}
                            onClick={handleAction}
                            className="bg-indigo-600 text-white px-8 rounded-2xl disabled:opacity-50 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none"
                        >
                            {loading ? <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /> : <ArrowRight />}
                        </button>
                    </div>

                    {/* Result */}
                    {result && (
                        <div className="bg-slate-50 dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 animate-in fade-in slide-in-from-bottom-2">
                            <h3 className="font-bold mb-4 text-slate-700 dark:text-slate-200">Result:</h3>
                            {mode === 'edit' ? (
                                <img src={result} alt="Edited Result" className="w-full rounded-2xl shadow-sm" />
                            ) : (
                                <p className="whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">{result}</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};