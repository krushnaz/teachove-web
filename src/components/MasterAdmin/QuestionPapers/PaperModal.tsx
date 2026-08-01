import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useDarkMode } from '../../../contexts/DarkModeContext';
import type { QuestionPaper } from '../../../services/masterAdminQuestionPapersService';
import { MAX_PDF_SIZE_MB, validatePdfFile } from '../../../utils/uploadLimits';

interface PaperModalProps {
  isOpen: boolean;
  mode: 'add' | 'rename' | 'replace';
  initial?: QuestionPaper | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { name?: string; pdf?: File | null }) => Promise<void>;
}

const PaperModal: React.FC<PaperModalProps> = ({ isOpen, mode, initial, loading, onClose, onSubmit }) => {
  const { isDarkMode } = useDarkMode();
  const [name, setName] = useState('');
  const [pdf, setPdf] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(initial?.name || '');
    setPdf(null);
    setFileError('');
  }, [isOpen, initial]);

  if (!isOpen) return null;

  const title = mode === 'add' ? 'Upload Question Paper' : mode === 'rename' ? 'Rename Question Paper' : 'Replace PDF';
  const nameVisible = mode !== 'replace';
  const pdfRequired = mode === 'add' || mode === 'replace';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pdf) {
      const validationError = validatePdfFile(pdf);
      if (validationError) {
        setFileError(validationError);
        return;
      }
    }
    setFileError('');
    await onSubmit({
      name: nameVisible ? name : undefined,
      pdf,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className={`relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
        <div className={`flex items-center justify-between p-4 sm:p-6 border-b sticky top-0 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className={`text-lg sm:text-2xl font-bold truncate pr-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{title}</h2>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors flex-shrink-0 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center ${isDarkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {nameVisible && (
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                  isDarkMode
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
                }`}
                placeholder="e.g. Maths UT-1 2026"
              />
            </div>
          )}

          <div>
            <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              PDF {pdfRequired ? '*' : '(optional)'}
            </label>
            <input
              type="file"
              accept="application/pdf"
              required={pdfRequired}
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setPdf(file);
                setFileError(file ? validatePdfFile(file) || '' : '');
              }}
              className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
            <p className={`mt-1 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              PDF only, max {MAX_PDF_SIZE_MB}MB.
            </p>
            {fileError && <p className="mt-1 text-xs text-red-500">{fileError}</p>}
            {mode === 'rename' && (
              <p className={`mt-1 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Only name will be updated.</p>
            )}
            {mode === 'replace' && (
              <p className={`mt-1 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Uploading replaces the existing PDF.</p>
            )}
          </div>

          <div className={`flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 sm:py-2 rounded-lg font-medium transition-colors touch-manipulation min-h-[44px] ${
                isDarkMode ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2.5 sm:py-2 rounded-lg font-medium text-white transition-colors touch-manipulation min-h-[44px] ${
                loading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {loading ? 'Saving...' : mode === 'add' ? 'Upload' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaperModal;

