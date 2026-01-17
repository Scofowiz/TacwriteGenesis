/**
 * Export format selector dialog.
 * T082a: Create export format selector UI (FR-009)
 */

import React, { useState, useCallback } from 'react';
import {
  Download,
  FileText,
  FileType,
  FileCode,
  Loader2,
  X,
  Check,
} from 'lucide-react';

export type ExportFormat = 'markdown' | 'plain-text' | 'html' | 'json' | 'docx' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata: boolean;
  includeStats: boolean;
  filename?: string;
}

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (options: ExportOptions) => Promise<void>;
  documentTitle: string;
  className?: string;
}

const FORMAT_OPTIONS: Array<{
  value: ExportFormat;
  label: string;
  icon: React.ReactNode;
  description: string;
  extension: string;
}> = [
  {
    value: 'markdown',
    label: 'Markdown',
    icon: <FileCode className="w-5 h-5" />,
    description: 'Formatted text with Markdown syntax',
    extension: '.md',
  },
  {
    value: 'plain-text',
    label: 'Plain Text',
    icon: <FileText className="w-5 h-5" />,
    description: 'Unformatted text only',
    extension: '.txt',
  },
  {
    value: 'html',
    label: 'HTML',
    icon: <FileType className="w-5 h-5" />,
    description: 'Web-ready HTML format',
    extension: '.html',
  },
  {
    value: 'json',
    label: 'JSON',
    icon: <FileCode className="w-5 h-5" />,
    description: 'Structured data with content and metadata',
    extension: '.json',
  },
  {
    value: 'docx',
    label: 'Word Document',
    icon: <FileText className="w-5 h-5" />,
    description: 'Microsoft Word format',
    extension: '.docx',
  },
  {
    value: 'pdf',
    label: 'PDF',
    icon: <FileText className="w-5 h-5" />,
    description: 'Portable Document Format',
    extension: '.pdf',
  },
];

export const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  onClose,
  onExport,
  documentTitle,
  className = '',
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('markdown');
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [includeStats, setIncludeStats] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    setError(null);

    try {
      const formatOption = FORMAT_OPTIONS.find((f) => f.value === selectedFormat);
      const filename = `${documentTitle.replace(/[^a-zA-Z0-9-_]/g, '_')}${formatOption?.extension || '.txt'}`;

      await onExport({
        format: selectedFormat,
        includeMetadata,
        includeStats,
        filename,
      });

      onClose();
    } catch (err) {
      console.error('[ExportDialog] Export failed:', err);
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  }, [selectedFormat, includeMetadata, includeStats, documentTitle, onExport, onClose]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && !isExporting) {
        handleExport();
      }
    },
    [onClose, handleExport, isExporting]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div
        className={`bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5 text-blue-500" />
            <h2 id="export-dialog-title" className="text-lg font-semibold">
              Export Document
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          {/* Format selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Export Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FORMAT_OPTIONS.map((format) => (
                <button
                  key={format.value}
                  onClick={() => setSelectedFormat(format.value)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                    selectedFormat === format.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={
                      selectedFormat === format.value
                        ? 'text-blue-500'
                        : 'text-gray-400'
                    }
                  >
                    {format.icon}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium">{format.label}</div>
                    <div className="text-xs text-gray-500">{format.extension}</div>
                  </div>
                  {selectedFormat === format.value && (
                    <Check className="w-4 h-4 text-blue-500 ml-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMetadata}
                onChange={(e) => setIncludeMetadata(e.target.checked)}
                className="w-4 h-4 text-blue-500 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium">Include metadata</span>
                <p className="text-xs text-gray-500">
                  Title, creation date, and tags
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeStats}
                onChange={(e) => setIncludeStats(e.target.checked)}
                className="w-4 h-4 text-blue-500 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium">Include statistics</span>
                <p className="text-xs text-gray-500">
                  Word count, reading time, and readability score
                </p>
              </div>
            </label>
          </div>

          {/* Error message */}
          {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Hook for managing export dialog state.
 */
export function useExportDialog() {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return { isOpen, open, close, toggle };
}

export default ExportDialog;
