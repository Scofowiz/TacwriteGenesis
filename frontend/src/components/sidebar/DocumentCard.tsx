/**
 * Document card component with stats preview.
 * T071: Create document card with stats
 */

import React, { useState, useRef, useEffect } from 'react';
import { FileText, Star, Copy, Trash2, Edit2, MoreVertical, Clock, Hash } from 'lucide-react';

export interface DocumentCardData {
  id: string;
  title: string;
  wordCount?: number;
  updatedAt: string;
  createdAt: string;
  isFavorite?: boolean;
  tags?: string[];
  preview?: string;
}

interface DocumentCardProps {
  document: DocumentCardData;
  isActive?: boolean;
  onClick: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRename: (newTitle: string) => void;
  onFavorite?: () => void;
  className?: string;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  isActive = false,
  onClick,
  onDuplicate,
  onDelete,
  onRename,
  onFavorite,
  className = '',
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(document.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Format relative time
  const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Format word count
  const formatWordCount = (count?: number): string => {
    if (!count) return '0 words';
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k words`;
    return `${count} words`;
  };

  // Handle title edit
  const handleEditStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditTitle(document.title);
  };

  const handleEditSave = () => {
    if (editTitle.trim() && editTitle !== document.title) {
      onRename(editTitle.trim());
    }
    setIsEditing(false);
  };

  const handleEditCancel = () => {
    setEditTitle(document.title);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEditSave();
    } else if (e.key === 'Escape') {
      handleEditCancel();
    }
  };

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div
      className={`group relative p-3 rounded-lg cursor-pointer transition-all ${
        isActive
          ? 'bg-blue-50 border border-blue-200'
          : 'bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm'
      } ${className}`}
      onClick={onClick}
    >
      {/* Main content */}
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`p-2 rounded-lg ${isActive ? 'bg-blue-100' : 'bg-gray-100'}`}>
          <FileText className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
        </div>

        {/* Title and metadata */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleEditSave}
              onKeyDown={handleKeyDown}
              onClick={(e) => e.stopPropagation()}
              className="w-full px-1 py-0.5 text-sm font-medium border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          ) : (
            <h3 className="text-sm font-medium text-gray-800 truncate">
              {document.title}
            </h3>
          )}

          {/* Stats row */}
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Hash className="w-3 h-3" />
              {formatWordCount(document.wordCount)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatRelativeTime(document.updatedAt)}
            </span>
          </div>

          {/* Tags */}
          {document.tags && document.tags.length > 0 && (
            <div className="flex items-center gap-1 mt-2 flex-wrap">
              {document.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded"
                >
                  {tag}
                </span>
              ))}
              {document.tags.length > 3 && (
                <span className="text-xs text-gray-400">
                  +{document.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Favorite button */}
        {onFavorite && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onFavorite();
            }}
            className={`p-1 rounded transition-colors ${
              document.isFavorite
                ? 'text-yellow-500'
                : 'text-gray-300 opacity-0 group-hover:opacity-100'
            }`}
            title={document.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className="w-4 h-4" fill={document.isFavorite ? 'currentColor' : 'none'} />
          </button>
        )}

        {/* Menu button */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 rounded text-gray-400 opacity-0 group-hover:opacity-100 hover:text-gray-600 hover:bg-gray-100 transition-all"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {/* Dropdown menu */}
          {showMenu && (
            <div className="absolute right-0 top-full mt-1 w-36 bg-white border rounded-lg shadow-lg z-20">
              <MenuButton
                icon={<Edit2 className="w-3.5 h-3.5" />}
                label="Rename"
                onClick={(e) => {
                  handleEditStart(e);
                  setShowMenu(false);
                }}
              />
              <MenuButton
                icon={<Copy className="w-3.5 h-3.5" />}
                label="Duplicate"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate();
                  setShowMenu(false);
                }}
              />
              <div className="border-t my-1" />
              <MenuButton
                icon={<Trash2 className="w-3.5 h-3.5" />}
                label="Delete"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                  setShowMenu(false);
                }}
                danger
              />
            </div>
          )}
        </div>
      </div>

      {/* Preview text */}
      {document.preview && (
        <p className="mt-2 text-xs text-gray-400 line-clamp-2">
          {document.preview}
        </p>
      )}
    </div>
  );
};

// Menu button helper
interface MenuButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  danger?: boolean;
}

const MenuButton: React.FC<MenuButtonProps> = ({ icon, label, onClick, danger }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-100 transition-colors ${
      danger ? 'text-red-600' : 'text-gray-700'
    }`}
  >
    {icon}
    {label}
  </button>
);

export default DocumentCard;
