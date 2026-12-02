import React, { useState, useEffect, useRef } from 'react';
import {
  FileCode,
  Plus,
  Trash2,
  BookOpen,
  Building,
  GraduationCap,
  Edit3,
  CheckCircle2,
  HelpCircle,
  FileText,
  Clock,
  Award,
  Layers,
  Check,
  X,
  ListOrdered,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
  Minimize2,
  Type,
  Subscript,
  Superscript,
  Bold,
  Italic,
  Underline,
  CornerDownLeft,
  Eye,
  RectangleHorizontal,
  Expand,
  ChevronRight,
  Sparkles,
  Hash,
} from 'lucide-react';
import { A4DocumentEngine } from './A4DocumentEngine';
import { toBanglaDigits, SEMESTER_MAP } from '../../../utils/bangla';
import { SemesterId, DocumentTemplateStyle } from '../../../types';
import { getAutoLoadedCurriculumSubjectsForSemesters } from '../../../data/masterCurriculum';
import { SelectBottomSheet, SelectTrigger, SelectOption } from '../../common/SelectBottomSheet';
import { MultiSelectBottomSheet } from '../../common/MultiSelectBottomSheet';
import { BottomSheet } from '../../common/BottomSheet';
import { saveDraft, getDraft, clearDraft, DraftRecord } from '../../../utils/draftStorage';
import { DraftRestoreBanner } from '../../common/DraftRestoreBanner';
import { saveQuestionPaper } from '../../../services/db';

export type ExamTypePreset =
  | 'PARBA_SAMAPANI'
  | 'MID_TERM'
  | 'PRE_ASSESSMENT'
  | 'MODEL_TEST'
  | 'CLASS_TEST'
  | 'CONTINUOUS'
  | 'CUSTOM';

export interface ExamTypeOption {
  id: ExamTypePreset;
  label: string;
  enLabel: string;
  badge: string;
}

export const EXAM_TYPE_OPTIONS: ExamTypeOption[] = [
  { id: 'PARBA_SAMAPANI', label: 'পর্ব সমাপনী পরীক্ষা', enLabel: 'Parba Samapani Examination', badge: 'প্রধান' },
  { id: 'MID_TERM', label: 'মিড-টার্ম পরীক্ষা', enLabel: 'Mid-Term Examination', badge: 'মিড' },
  { id: 'PRE_ASSESSMENT', label: 'প্রি-অ্যাসেসমেন্ট পরীক্ষা', enLabel: 'Pre-Assessment Examination', badge: 'প্রি' },
  { id: 'MODEL_TEST', label: 'মডেল টেস্ট পরীক্ষা', enLabel: 'Model Test Examination', badge: 'মডেল' },
  { id: 'CLASS_TEST', label: 'ক্লাস টেস্ট / কুইজ পরীক্ষা', enLabel: 'Class Test / Quiz', badge: 'সিটি' },
  { id: 'CONTINUOUS', label: 'ধারাবাহিক মূল্যায়ন পরীক্ষা', enLabel: 'Continuous Assessment', badge: 'ধারাবাহিক' },
  { id: 'CUSTOM', label: 'কাস্টম (নিজের মতো লিখুন)', enLabel: 'Custom Exam Title', badge: 'কাস্টম' },
];

/**
 * Checks if a subject is an English medium subject based on subject name and code.
 * Strictly adheres to rule: ENGLISH, ENGLISH-I, ENGLISH-II (both English & Bangla representations)
 * use English numbering (1, 2, 3...), while all others use Bangla digits (১, ২, ৩...).
 */
export const isEnglishSubject = (name: string = '', code: string = ''): boolean => {
  const normName = name.trim().toLowerCase();
  const normCode = code.trim().toLowerCase();
  const combined = `${normName} ${normCode}`;

  // Match English variations: english, english-1, english-i, english-2, english-ii, ইংরেজি, ইংলিশ, communicative english, etc.
  return (
    /\benglish\b/i.test(normName) ||
    /english[-_ ]*(?:i|ii|1|2|১|২)?\b/i.test(normName) ||
    /ইংরেজি[-_ ]*(?:১|২|1|2|i|ii)?/i.test(normName) ||
    /ইংলিশ/i.test(normName) ||
    /communicative english/i.test(combined) ||
    /technical english/i.test(combined) ||
    /\b(25712|25722)\b/.test(combined)
  );
};

export const formatMultiSemesterBangla = (semesters: string[] | string): string => {
  const list = (Array.isArray(semesters) ? semesters : semesters ? semesters.split(',') : [])
    .map((s) => String(s).trim())
    .filter(Boolean);
  if (list.length === 0) return '';
  if (list.includes('ALL') || list.length >= 8) return 'সকল পর্ব (১ম - ৮ম)';

  const sorted = Array.from(new Set(list)).sort((a, b) => Number(a) - Number(b));
  if (sorted.length === 1) {
    const s = sorted[0];
    return SEMESTER_MAP[s as SemesterId] || `${toBanglaDigits(s)}ম পর্ব`;
  }

  const ordinals = sorted.map((s) => {
    const full = SEMESTER_MAP[s as SemesterId] || `${toBanglaDigits(s)}ম পর্ব`;
    return full.replace(/\s*পর্ব$/, '').trim();
  });

  if (ordinals.length === 2) {
    return `${ordinals[0]} ও ${ordinals[1]} পর্ব`;
  }
  return `${ordinals.slice(0, -1).join(', ')} ও ${ordinals[ordinals.length - 1]} পর্ব`;
};

/**
 * Generates smart auto-selected exam title based on exam type and semester(s).
 */
export const generateSmartExamTitle = (type: ExamTypePreset, semester: string | string[]): string => {
  const semText = formatMultiSemesterBangla(semester);

  switch (type) {
    case 'PARBA_SAMAPANI':
      return semText ? `${semText} সমাপনী পরীক্ষা` : 'পর্ব সমাপনী পরীক্ষা';
    case 'MID_TERM':
      return semText ? `${semText} মিড-টার্ম পরীক্ষা` : 'মিড-টার্ম পরীক্ষা';
    case 'PRE_ASSESSMENT':
      return semText ? `${semText} প্রি-অ্যাসেসমেন্ট পরীক্ষা` : 'প্রি-অ্যাসেসমেন্ট পরীক্ষা';
    case 'MODEL_TEST':
      return semText ? `${semText} মডেল টেস্ট পরীক্ষা` : 'মডেল টেস্ট পরীক্ষা';
    case 'CLASS_TEST':
      return semText ? `${semText} ক্লাস টেস্ট পরীক্ষা` : 'ক্লাস টেস্ট পরীক্ষা';
    case 'CONTINUOUS':
      return semText ? `${semText} ধারাবাহিক মূল্যায়ন পরীক্ষা` : 'ধারাবাহিক মূল্যায়ন পরীক্ষা';
    case 'CUSTOM':
    default:
      return '';
  }
};

const AVAILABLE_TECHNOLOGIES = [
  { id: 'ALL', name: 'সকল প্রযুক্তি (সকল টেকনোলজি)', code: 'ALL' },
  { id: 'COMPUTER', name: 'কম্পিউটার টেকনোলজি', code: 'CMT' },
  { id: 'CIVIL', name: 'সিভিল টেকনোলজি', code: 'CT' },
  { id: 'ELECTRICAL', name: 'ইলেকট্রিক্যাল টেকনোলজি', code: 'ET' },
  { id: 'MECHANICAL', name: 'মেকানিক্যাল টেকনোলজি', code: 'MT' },
  { id: 'MARINE', name: 'মেরিন টেকনোলজি', code: 'MT' },
  { id: 'SURVEYING', name: 'সার্ভেয়িং টেকনোলজি', code: 'ST' },
];

// =========================================================================
// TYPES FOR QUESTION WITH RICH HTML & IMAGE SUPPORT
// =========================================================================
export interface QuestionImage {
  id: string;
  url: string;
  caption?: string;
  size: 'small' | 'medium' | 'large' | 'full';
  align: 'left' | 'center' | 'right';
}

export interface QuestionItem {
  id: string;
  text: string;
  images?: QuestionImage[];
}

// Convert string or object to normalized QuestionItem
export const normalizeQuestion = (q: string | QuestionItem): QuestionItem => {
  if (typeof q === 'string') {
    return {
      id: Math.random().toString(36).substring(2, 9),
      text: q,
      images: [],
    };
  }
  return {
    id: q.id || Math.random().toString(36).substring(2, 9),
    text: q.text || '',
    images: q.images || [],
  };
};

// =========================================================================
// QUESTION CONTENT RENDERER (HTML + IMAGES / DIAGRAMS)
// =========================================================================
export const QuestionContentRenderer: React.FC<{
  item: QuestionItem;
  className?: string;
  compact?: boolean;
}> = ({ item, className = '', compact = false }) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* HTML Question Text Rendering */}
      <div
        className="question-html-render leading-relaxed break-words text-black text-xs sm:text-[13px] font-normal"
        dangerouslySetInnerHTML={{ __html: item.text }}
      />

      {/* Attached Images / Diagrams */}
      {item.images && item.images.length > 0 && (
        <div className={`space-y-2 pt-1 no-break-inside ${compact ? 'max-w-md' : 'w-full'}`}>
          {item.images.map((img) => {
            const alignClass =
              img.align === 'center'
                ? 'flex flex-col items-center text-center mx-auto'
                : img.align === 'right'
                ? 'flex flex-col items-end text-right ml-auto'
                : 'flex flex-col items-start text-left mr-auto';

            const sizeClass =
              img.size === 'small'
                ? 'max-w-[130px] max-h-28'
                : img.size === 'medium'
                ? 'max-w-[240px] max-h-48'
                : img.size === 'large'
                ? 'max-w-[380px] max-h-72'
                : 'max-w-full max-h-96';

            return (
              <div key={img.id} className={`${alignClass} my-1.5`}>
                <div className="inline-block p-1 bg-white border border-slate-300 rounded-md shadow-2xs">
                  <img
                    src={img.url}
                    alt={img.caption || 'প্রশ্ন সম্পর্কিত চিত্র'}
                    className={`${sizeClass} object-contain rounded-xs block`}
                    referrerPolicy="no-referrer"
                  />
                </div>
                {img.caption && (
                  <span className="block text-[11px] text-slate-700 font-semibold mt-1 italic font-bengali">
                    {img.caption}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =========================================================================
// MODERN SLIDING BOTTOM SHEET: "প্রশ্ন ও নির্দেশনা ইনপুট মডিউল"
// WITH HTML TOOLBAR & DIAGRAM / IMAGE UPLOAD
// =========================================================================
interface QuestionSectionBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  sectionKey: 'A' | 'B' | 'C';
  sectionTitle: string;
  sectionSubtitle: string;
  instruction: string;
  onChangeInstruction: (val: string) => void;
  questions: QuestionItem[];
  onAddQuestion: (item: QuestionItem) => void;
  onUpdateQuestion: (index: number, item: QuestionItem) => void;
  onRemoveQuestion: (index: number) => void;
  startIndex: number;
  isEnglishNumbering?: boolean;
}

// =========================================================================
// IMAGE SIZE PRESET OPTIONS FOR SELECT BOTTOM SHEET
// =========================================================================
const IMAGE_SIZE_OPTIONS: SelectOption[] = [
  {
    value: 'small',
    label: 'ছোট আকার',
    sublabel: 'মিনি চিত্র বা আইকনচিত্র (সর্বোচ্চ ১৩০px)',
    badge: 'SMALL',
    icon: Minimize2,
  },
  {
    value: 'medium',
    label: 'মাঝারি আকার',
    sublabel: 'স্ট্যান্ডার্ড সার্কিট বা সাধারণ ডায়াগ্রাম (সর্বোচ্চ ২৪০px)',
    badge: 'DEFAULT',
    icon: RectangleHorizontal,
  },
  {
    value: 'large',
    label: 'বড় আকার',
    sublabel: 'বিস্তারিত ডায়াগ্রাম বা বড় নকশা (সর্বোচ্চ ৩৮০px)',
    badge: 'LARGE',
    icon: Maximize2,
  },
  {
    value: 'full',
    label: 'সম্পূর্ণ প্রস্থ',
    sublabel: 'পুরো লাইনের প্রস্থ জুড়ে (১০০% প্রস্থ)',
    badge: 'FULL',
    icon: Expand,
  },
];

const QuestionSectionBottomSheet: React.FC<QuestionSectionBottomSheetProps> = ({
  isOpen,
  onClose,
  sectionKey,
  sectionTitle,
  sectionSubtitle,
  instruction,
  onChangeInstruction,
  questions,
  onAddQuestion,
  onUpdateQuestion,
  onRemoveQuestion,
  startIndex,
  isEnglishNumbering = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [attachedImages, setAttachedImages] = useState<QuestionImage[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Image Upload / Add States
  const [showImagePanel, setShowImagePanel] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageCaptionInput, setImageCaptionInput] = useState('');
  const [imageAlignment, setImageAlignment] = useState<'left' | 'center' | 'right'>('center');
  const [imageSize, setImageSize] = useState<'small' | 'medium' | 'large' | 'full'>('medium');
  const [sizeSheetOpen, setSizeSheetOpen] = useState(false);
  const [targetImageIdForSize, setTargetImageIdForSize] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const formatNum = (n: number) => (isEnglishNumbering ? `${n}` : toBanglaDigits(n));

  // Quick instruction presets - Bangla & English dual support
  const instructionPresetsBangla: Record<'A' | 'B' | 'C', string[]> = {
    A: [
      'যে-কোনো ১০টি প্রশ্নের উত্তর দাও: ১ × ১০ = ১০',
      'সকল প্রশ্নের উত্তর দাও: ১ × ১০ = ১০',
      'যে-কোনো ৫টি প্রশ্নের উত্তর দাও: ২ × ৫ = ১০',
      'যে-কোনো ১০টি প্রশ্নের উত্তর দাও',
    ],
    B: [
      'যে-কোনো ৪টি প্রশ্নের উত্তর দাও: ৫ × ৪ = ২০',
      'যে-কোনো ৫টি প্রশ্নের উত্তর দাও: ৪ × ৫ = ২০',
      'যে-কোনো ৩টি প্রশ্নের উত্তর দাও: ৫ × ৩ = ১৫',
      'যে-কোনো ৪টি প্রশ্নের উত্তর দাও',
    ],
    C: [
      'যে-কোনো ৩টি প্রশ্নের উত্তর দাও: ১০ × ৩ = ৩০',
      'যে-কোনো ৫টি প্রশ্নের উত্তর দাও: ৬ × ৫ = ৩০',
      'যে-কোনো ৪টি প্রশ্নের উত্তর দাও: ৮ × ৪ = ৩২',
      'যে-কোনো ৩টি প্রশ্নের উত্তর দাও',
    ],
  };

  const instructionPresetsEnglish: Record<'A' | 'B' | 'C', string[]> = {
    A: [
      'Answer any 10 questions: 1 × 10 = 10',
      'Answer all questions: 1 × 10 = 10',
      'Answer any 5 questions: 2 × 5 = 10',
      'Answer any 10 questions',
    ],
    B: [
      'Answer any 4 questions: 5 × 4 = 20',
      'Answer any 5 questions: 4 × 5 = 20',
      'Answer any 3 questions: 5 × 3 = 15',
      'Answer any 4 questions',
    ],
    C: [
      'Answer any 3 questions: 10 × 3 = 30',
      'Answer any 5 questions: 6 × 5 = 30',
      'Answer any 4 questions: 8 × 4 = 32',
      'Answer any 3 questions',
    ],
  };

  const instructionPresets = isEnglishNumbering ? instructionPresetsEnglish : instructionPresetsBangla;

  // Insert HTML tag into textarea at cursor position
  const insertHtmlTag = (openTag: string, closeTag: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = inputText.substring(start, end);
    const beforeText = inputText.substring(0, start);
    const afterText = inputText.substring(end);

    const replacement = closeTag
      ? `${openTag}${selectedText || 'টেক্সট'}${closeTag}`
      : `${openTag}${selectedText}`;

    setInputText(beforeText + replacement + afterText);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + openTag.length + (selectedText ? selectedText.length : (closeTag ? 6 : 0));
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 50);
  };

  // Handle local file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64Url = uploadEvent.target?.result as string;
      if (base64Url) {
        const newImg: QuestionImage = {
          id: Math.random().toString(36).substring(2, 9),
          url: base64Url,
          caption: imageCaptionInput.trim() || undefined,
          size: imageSize,
          align: imageAlignment,
        };
        setAttachedImages((prev) => [...prev, newImg]);
        setImageCaptionInput('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle URL Add
  const handleAddUrlImage = () => {
    if (!imageUrlInput.trim()) return;
    const newImg: QuestionImage = {
      id: Math.random().toString(36).substring(2, 9),
      url: imageUrlInput.trim(),
      caption: imageCaptionInput.trim() || undefined,
      size: imageSize,
      align: imageAlignment,
    };
    setAttachedImages((prev) => [...prev, newImg]);
    setImageUrlInput('');
    setImageCaptionInput('');
  };

  const handleRemoveAttachedImage = (id: string) => {
    setAttachedImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleUpdateAttachedImage = (id: string, updates: Partial<QuestionImage>) => {
    setAttachedImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, ...updates } : img))
    );
  };

  const handleSaveQuestion = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && attachedImages.length === 0) return;

    const questionItem: QuestionItem = {
      id: editingIndex !== null ? questions[editingIndex]?.id || Math.random().toString(36).substring(2, 9) : Math.random().toString(36).substring(2, 9),
      text: inputText.trim(),
      images: attachedImages,
    };

    if (editingIndex !== null) {
      onUpdateQuestion(editingIndex, questionItem);
      setEditingIndex(null);
    } else {
      onAddQuestion(questionItem);
    }

    setInputText('');
    setAttachedImages([]);
    setShowImagePanel(false);
  };

  const handleStartEdit = (idx: number) => {
    const q = questions[idx];
    setEditingIndex(idx);
    setInputText(q.text || '');
    setAttachedImages(q.images || []);
    setShowImagePanel((q.images || []).length > 0);
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setInputText('');
    setAttachedImages([]);
    setShowImagePanel(false);
  };

  const handleClose = () => {
    setEditingIndex(null);
    setInputText('');
    setAttachedImages([]);
    setShowImagePanel(false);
    setSizeSheetOpen(false);
    setTargetImageIdForSize(null);
    onClose();
  };

  const handleSelectImageSize = (val: string) => {
    const newSize = val as 'small' | 'medium' | 'large' | 'full';
    if (targetImageIdForSize) {
      handleUpdateAttachedImage(targetImageIdForSize, { size: newSize });
    } else {
      setImageSize(newSize);
    }
    setSizeSheetOpen(false);
    setTargetImageIdForSize(null);
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={handleClose}
      title={sectionTitle}
      subtitle={sectionSubtitle}
      maxHeight="max-h-[94vh]"
    >
      <div className="space-y-5 pb-6 font-bengali">
        {/* 1. Instruction Card */}
        <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-violet-700" />
              <span>বিভাগীয় নির্দেশনা ও নম্বর বণ্টন:</span>
            </label>
            <span className="text-[10px] font-semibold text-slate-400 font-mono">
              (প্রশ্নপত্রের শীর্ষে প্রদর্শিত হবে)
            </span>
          </div>

          <input
            type="text"
            value={instruction}
            onChange={(e) => onChangeInstruction(e.target.value)}
            placeholder="বিভাগীয় নির্দেশনা ও নম্বর বণ্টন লিখুন"
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
          />

          {/* Preset Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold text-slate-400">কুইক প্রিসেট:</span>
            {instructionPresets[sectionKey].map((preset, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => onChangeInstruction(preset)}
                className={`px-2.5 py-1 text-[11px] rounded-lg border font-medium transition-all cursor-pointer ${
                  instruction === preset
                    ? 'bg-violet-700 text-white border-violet-700 font-bold shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Write / Edit Question Form with HTML Toolbar & Image Upload */}
        <form onSubmit={handleSaveQuestion} className="p-4 bg-violet-50/50 border border-violet-100 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-violet-950 flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-violet-700" />
              <span>
                {editingIndex !== null
                  ? isEnglishNumbering
                    ? `Edit Question No. ${formatNum(startIndex + editingIndex)}:`
                    : `প্রশ্ন নং ${formatNum(startIndex + editingIndex)} সম্পাদনা করুন:`
                  : isEnglishNumbering
                  ? `Add New Question (No. ${formatNum(startIndex + questions.length)}):`
                  : `নতুন প্রশ্ন লিখুন (প্রশ্ন নং ${formatNum(startIndex + questions.length)}):`}
              </span>
            </label>

            {editingIndex !== null && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isEnglishNumbering ? 'Cancel Edit' : 'এডিট বাতিল'}</span>
              </button>
            )}
          </div>

          {/* HTML Quick Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1 p-1.5 bg-white border border-violet-200/80 rounded-xl shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 px-1.5 flex items-center gap-1">
              <Type className="w-3 h-3 text-violet-600" />
              <span>HTML টুলস:</span>
            </span>

            <button
              type="button"
              onClick={() => insertHtmlTag('<strong>', '</strong>')}
              title="বোল্ড করুন"
              className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Bold className="w-3 h-3" />
              <span>বোল্ড</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<em>', '</em>')}
              title="ইটালিক করুন"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Italic className="w-3 h-3" />
              <span>ইটালিক</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<u>', '</u>')}
              title="আন্ডারলাইন"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Underline className="w-3 h-3" />
              <span>আন্ডারলাইন</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<sup>', '</sup>')}
              title="সুপারস্ক্রিপ্ট / ঘাত (যেমন: x²)"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Superscript className="w-3 h-3 text-violet-600" />
              <span>ঘাত (x²)</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<sub>', '</sub>')}
              title="সাবস্ক্রিপ্ট (যেমন: H₂O)"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Subscript className="w-3 h-3 text-violet-600" />
              <span>সাব (H₂O)</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<br>')}
              title="নতুন লাইন / ব্রেক"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <CornerDownLeft className="w-3 h-3" />
              <span>লাইন ব্রেক</span>
            </button>

            <button
              type="button"
              onClick={() => insertHtmlTag('<p>', '</p>')}
              title="প্যারাগ্রাফ"
              className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 rounded-md border border-slate-200 transition-all cursor-pointer"
            >
              &lt;p&gt;
            </button>

            <div className="ml-auto">
              <button
                type="button"
                onClick={() => setShowImagePanel(!showImagePanel)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md border flex items-center gap-1.5 transition-all cursor-pointer ${
                  showImagePanel || attachedImages.length > 0
                    ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                    : 'bg-white hover:bg-teal-50 text-teal-800 border-teal-300'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>ছবি / চিত্র যোগ করুন {attachedImages.length > 0 ? `(${formatNum(attachedImages.length)})` : ''}</span>
              </button>
            </div>

            {/* Sub-Question Quick Insertion Toolbar */}
            <div className="w-full flex flex-wrap items-center gap-1 pt-1.5 mt-1 border-t border-violet-100">
              <span className="text-[10px] font-bold text-slate-500 px-1 flex items-center gap-1">
                <Hash className="w-3 h-3 text-violet-700" />
                <span>{isEnglishNumbering ? 'উপ-প্রশ্ন (Sub-Question):' : 'উপ-প্রশ্ন (Sub-Question):'}</span>
              </span>
              {isEnglishNumbering ? (
                <>
                  {['(a)', '(b)', '(c)', '(d)', '(e)', '(i)', '(ii)', '(iii)', '(1)', '(2)'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => insertHtmlTag(`${tag} `)}
                      className="px-2 py-0.5 text-[10px] font-mono font-bold bg-violet-50 hover:bg-violet-200/80 text-violet-900 rounded-md border border-violet-200 transition-all cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  {['(ক)', '(খ)', '(গ)', '(ঘ)', '(ঙ)', '(১)', '(২)', '(৩)', '(i)', '(ii)'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => insertHtmlTag(`${tag} `)}
                      className="px-2 py-0.5 text-[10px] font-bold bg-violet-50 hover:bg-violet-200/80 text-violet-900 rounded-md border border-violet-200 transition-all cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Text Area */}
          <div className="space-y-2">
            <textarea
              ref={textareaRef}
              rows={3}
              required={attachedImages.length === 0}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="এখানে প্রশ্নটি লিখুন... প্রয়োজন অনুযায়ী HTML ট্যাগ (<p>, <strong>, <sup>, <sub>, <br>) ব্যবহার করতে পারেন।"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs sm:text-sm font-medium focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs resize-y font-bengali"
            />

            {/* Live Render Preview Box if HTML or text entered */}
            {inputText.trim() && (
              <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 mb-1">
                  <Eye className="w-3 h-3 text-violet-600" />
                  <span>লাইভ প্রিভিউ (HTML রেন্ডারিং):</span>
                </div>
                <div
                  className="text-xs sm:text-sm font-normal text-slate-900 leading-relaxed font-bengali break-words"
                  dangerouslySetInnerHTML={{ __html: inputText }}
                />
              </div>
            )}

            {/* Image / Diagram Management Drawer */}
            {showImagePanel && (
              <div className="p-3.5 bg-teal-50/70 border border-teal-200/80 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-950 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-teal-700" />
                    <span>প্রশ্নের জন্য ছবি বা ডায়াগ্রাম যুক্ত করুন:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowImagePanel(false)}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Upload from device & URL input Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Option 1: File Upload */}
                  <div className="p-3 bg-white border border-teal-200 rounded-xl space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      ১. ডিভাইস থেকে ছবি আপলোড:
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="question-image-upload-input"
                    />
                    <label
                      htmlFor="question-image-upload-input"
                      className="w-full py-2 px-3 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>গ্যালারি বা কম্পিউটার থেকে নির্বাচন করুন</span>
                    </label>
                  </div>

                  {/* Option 2: Image URL */}
                  <div className="p-3 bg-white border border-teal-200 rounded-xl space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      ২. ইমেজ লিংক / URL দিয়ে:
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="আপনার ছবির URL অথবা লিংক দিন"
                        className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={handleAddUrlImage}
                        disabled={!imageUrlInput.trim()}
                        className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                      >
                        যোগ
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optional Image Settings (Size & Alignment & Caption) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">ডিফল্ট আকার:</label>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetImageIdForSize(null);
                        setSizeSheetOpen(true);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-teal-300 rounded-lg flex items-center justify-between text-left transition-all cursor-pointer shadow-2xs group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {(() => {
                          const curr = IMAGE_SIZE_OPTIONS.find((o) => o.value === imageSize) || IMAGE_SIZE_OPTIONS[1];
                          const IconComp = curr.icon || RectangleHorizontal;
                          return (
                            <>
                              <div className="w-5 h-5 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200/60">
                                <IconComp className="w-3 h-3" />
                              </div>
                              <span className="text-xs font-bold text-slate-800 truncate">
                                {curr.label}
                              </span>
                            </>
                          );
                        })()}
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">অ্যালাইনমেন্ট:</label>
                    <div className="flex gap-1">
                      {(['left', 'center', 'right'] as const).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setImageAlignment(a)}
                          className={`flex-1 py-1 text-[10px] font-bold rounded border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                            imageAlignment === a
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {a === 'left' ? <AlignLeft className="w-3 h-3" /> : a === 'center' ? <AlignCenter className="w-3 h-3" /> : <AlignRight className="w-3 h-3" />}
                          <span>{a === 'left' ? 'বামে' : a === 'center' ? 'মাঝে' : 'ডানে'}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">ক্যাপশন / শিরোনাম (ঐচ্ছিক):</label>
                    <input
                      type="text"
                      value={imageCaptionInput}
                      onChange={(e) => setImageCaptionInput(e.target.value)}
                      placeholder="ছবির ক্যাপশন বা শিরোনাম লিখুন"
                      className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded text-xs font-medium focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* Attached Images List */}
                {attachedImages.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-teal-200">
                    <span className="text-[11px] font-bold text-teal-900 block">
                      সংযুক্ত ছবিসমূহ ({toBanglaDigits(attachedImages.length)}টি):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {attachedImages.map((img) => (
                        <div
                          key={img.id}
                          className="p-2 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-2 shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={img.url}
                              alt="thumb"
                              className="w-10 h-10 object-contain rounded border border-slate-200 bg-slate-50 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-800 block truncate">
                                {img.caption || 'চিত্র / ডায়াগ্রাম'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                সাইজ: {img.size} • পজিশন: {img.align}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetImageIdForSize(img.id);
                                setSizeSheetOpen(true);
                              }}
                              className="px-2.5 py-1 bg-slate-50 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 hover:border-teal-300 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                              title="ছবির আকার পরিবর্তন করুন"
                            >
                              {(() => {
                                const curr = IMAGE_SIZE_OPTIONS.find((o) => o.value === img.size) || IMAGE_SIZE_OPTIONS[1];
                                const IconComp = curr.icon || RectangleHorizontal;
                                return (
                                  <>
                                    <IconComp className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                                    <span>{curr.label.split(' ')[0]}</span>
                                  </>
                                );
                              })()}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveAttachedImage(img.id)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="ছবি মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-400 font-medium">
                প্রশ্ন ও চিত্র সংযুক্ত করে নিচের বাটনে ক্লিক করুন
              </span>

              <div className="flex items-center gap-2">
                {editingIndex !== null && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-all cursor-pointer"
                  >
                    বাতিল
                  </button>
                )}

                <button
                  type="submit"
                  disabled={!inputText.trim() && attachedImages.length === 0}
                  className="px-4 py-2 bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  {editingIndex !== null ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>আপডেট করুন</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>যোগ করুন</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* 3. Current Questions List Inside Sheet */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">
                এই বিভাগের বর্তমান প্রশ্নসমূহ
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-100 text-violet-800 font-mono">
                মোট: {formatNum(questions.length)} {isEnglishNumbering ? 'টি' : 'টি'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">
              (লাইভ প্রিভিউ ও প্রিন্টে স্বয়ংক্রিয়ভাবে আপডেট হবে)
            </span>
          </div>

          {questions.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">এই বিভাগে এখনো কোনো প্রশ্ন যুক্ত করা হয়নি</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                উপরের বক্সে প্রশ্ন লিখে <strong className="text-violet-700 font-bold">"যোগ করুন"</strong> বাটনে ক্লিক করলে প্রশ্নটি এই বিভাগে সংরক্ষিত হবে।
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const serialNum = formatNum(startIndex + idx);
                const isBeingEdited = editingIndex === idx;

                return (
                  <div
                    key={q.id || idx}
                    className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                      isBeingEdited
                        ? 'bg-violet-50/80 border-violet-300 shadow-xs'
                        : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-800 font-bold font-mono text-xs flex items-center justify-center shrink-0 border border-slate-200">
                        {serialNum}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <QuestionContentRenderer item={q} compact={true} />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(idx)}
                        className="p-1.5 text-slate-500 hover:text-violet-700 hover:bg-violet-50 rounded-lg transition-colors cursor-pointer"
                        title="প্রশ্নটি সম্পাদনা করুন"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveQuestion(idx)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="প্রশ্নটি মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Footer Done Button */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>সম্পন্ন করুন</span>
          </button>
        </div>
      </div>

      {/* Modern Sliding Bottom Sheet for Image Size Selection */}
      <SelectBottomSheet
        isOpen={sizeSheetOpen}
        onClose={() => {
          setSizeSheetOpen(false);
          setTargetImageIdForSize(null);
        }}
        title="ছবির আকার নির্বাচন করুন"
        subtitle="প্রশ্নপত্রে ছবির প্রদর্শনের আকার নির্ধারণ করুন"
        options={IMAGE_SIZE_OPTIONS}
        selectedValue={
          targetImageIdForSize
            ? (attachedImages.find((img) => img.id === targetImageIdForSize)?.size || 'medium')
            : imageSize
        }
        onSelect={handleSelectImageSize}
        searchable={false}
      />
    </BottomSheet>
  );
};

// =========================================================================
// MULTI-SELECT DEPARTMENT BOTTOM SHEET (MAX 3 DEPARTMENTS)
// =========================================================================
interface MultiSelectTechBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTechs: string[];
  onChange: (techs: string[]) => void;
  maxSelections?: number;
}

const MultiSelectTechBottomSheet: React.FC<MultiSelectTechBottomSheetProps> = ({
  isOpen,
  onClose,
  selectedTechs,
  onChange,
  maxSelections = 3,
}) => {
  const [tempSelected, setTempSelected] = useState<string[]>(selectedTechs);
  const [warningMessage, setWarningMessage] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setTempSelected(selectedTechs);
      setWarningMessage('');
    }
  }, [isOpen, selectedTechs]);

  const toggleTech = (id: string) => {
    setWarningMessage('');
    if (id === 'ALL') {
      if (tempSelected.includes('ALL')) {
        setTempSelected([]);
      } else {
        setTempSelected(['ALL']);
      }
      return;
    }

    const withoutAll = tempSelected.filter((t) => t !== 'ALL');

    if (withoutAll.includes(id)) {
      setTempSelected(withoutAll.filter((t) => t !== id));
    } else {
      if (withoutAll.length >= maxSelections) {
        setWarningMessage(`একসাথে সর্বোচ্চ ${toBanglaDigits(maxSelections)}টি ডিপার্টমেন্ট নির্বাচন করা যাবে।`);
        return;
      }
      setTempSelected([...withoutAll, id]);
    }
  };

  const handleApply = () => {
    onChange(tempSelected);
    onClose();
  };

  const handleClearAll = () => {
    setTempSelected([]);
    setWarningMessage('');
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="ডিপার্টমেন্ট / টেকনোলজি নির্বাচন"
      subtitle={`একসাথে সর্বোচ্চ ${toBanglaDigits(maxSelections)}টি ডিপার্টমেন্ট নির্বাচন করতে পারেন`}
      maxHeight="max-h-[85vh]"
    >
      <div className="space-y-4 font-bengali pb-4">
        {/* Top Info & Counter Bar */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">নির্বাচিত:</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-black font-mono ${
                tempSelected.length === maxSelections
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : tempSelected.length > 0
                  ? 'bg-violet-100 text-violet-800 border border-violet-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {toBanglaDigits(tempSelected.length)}/{toBanglaDigits(maxSelections)}টি
            </span>
            {tempSelected.length === maxSelections && (
              <span className="text-[11px] font-bold text-amber-700">
                (সর্বোচ্চ সীমা পূর্ণ)
              </span>
            )}
          </div>

          {tempSelected.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
            >
              সব মুছুন
            </button>
          )}
        </div>

        {/* Warning Notification if exceeding limit */}
        {warningMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center gap-2">
            <X className="w-4 h-4 shrink-0" />
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Departments List */}
        <div className="space-y-2 max-h-[50vh] overflow-y-auto px-0.5">
          {AVAILABLE_TECHNOLOGIES.map((tech) => {
            const isSelected = tempSelected.includes(tech.id);
            const isAllSelected = tempSelected.includes('ALL');
            const isDisabled =
              !isSelected &&
              ((tech.id !== 'ALL' && isAllSelected) ||
                (tech.id !== 'ALL' && tempSelected.filter((t) => t !== 'ALL').length >= maxSelections));

            return (
              <div
                key={tech.id}
                onClick={() => {
                  if (!isDisabled) toggleTech(tech.id);
                }}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-violet-50/90 border-violet-500 shadow-2xs ring-1 ring-violet-500 cursor-pointer'
                    : isDisabled
                    ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                    : 'bg-white hover:bg-slate-50 border-slate-200/90 hover:border-violet-300 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-violet-700 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Building className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs sm:text-sm font-bold truncate ${
                        isSelected ? 'text-violet-950 font-black' : 'text-slate-800'
                      }`}
                    >
                      {tech.name}
                    </p>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">
                      কোড: {tech.code}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {tech.code && (
                    <span
                      className={`px-2 py-0.5 text-[10px] font-black rounded-lg font-mono ${
                        isSelected ? 'bg-violet-200 text-violet-900' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tech.code}
                    </span>
                  )}
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected preview chips in Bottom Sheet */}
        {tempSelected.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] font-bold text-slate-500 mr-1">নির্বাচিত ডিপার্টমেন্ট:</span>
            {tempSelected.map((id) => {
              const item = AVAILABLE_TECHNOLOGIES.find((t) => t.id === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-violet-100 text-violet-800 border border-violet-200 rounded-xl text-xs font-bold"
                >
                  <span className="font-mono text-[10px] bg-white px-1 py-0.2 rounded text-violet-700">
                    {item?.code || id}
                  </span>
                  <span>{item?.name.replace(' টেকনোলজি', '').replace(' প্রযুক্তি', '') || id}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTech(id);
                    }}
                    className="hover:text-rose-600 cursor-pointer p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Confirm Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleApply}
            className="w-full py-3 bg-violet-700 hover:bg-violet-800 text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {tempSelected.length > 0
                ? `${toBanglaDigits(tempSelected.length)}টি ডিপার্টমেন্ট নিশ্চিত করুন`
                : 'সিলেক্ট ছাড়া বন্ধ করুন'}
            </span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};

// =========================================================================
// MAIN QUESTION PAPER GENERATOR COMPONENT
// =========================================================================
export const QuestionPaperGenerator: React.FC = () => {
  const [examName, setExamName] = useState('১ম পর্ব সমাপনী পরীক্ষা');
  const [examYear, setExamYear] = useState('২০২৬');

  // FEATURE: Smart Auto-Selection for Exam Name
  const [examType, setExamType] = useState<ExamTypePreset>('PARBA_SAMAPANI');
  const [examTypeSheetOpen, setExamTypeSheetOpen] = useState(false);

  // FEATURE: Numbering Mode (Auto detect English subject vs Bangla)
  const [numberingMode, setNumberingMode] = useState<'AUTO' | 'BANGLA' | 'ENGLISH'>('AUTO');

  // FEATURE: Template System (official, modern, compact)
  const [template, setTemplate] = useState<DocumentTemplateStyle>('official');

  // FEATURE 2: Multi-Department Selection (Max 3) & Multi-Semester Selection (3+ supported)
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);

  // FEATURE 1: Question Paper Format (FULL vs SHORT_ONLY)
  const [questionPaperFormat, setQuestionPaperFormat] = useState<'FULL' | 'SHORT_ONLY'>('FULL');

  const [selectedSemesters, setSelectedSemesters] = useState<string[]>([]);
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [examTime, setExamTime] = useState('৩ ঘণ্টা');
  const [totalMarks, setTotalMarks] = useState('৬০');

  // Cloud saving state
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [cloudSaveSuccess, setCloudSaveSuccess] = useState(false);

  // Bottom sheets for primary selection
  const [techSheetOpen, setTechSheetOpen] = useState(false);
  const [semesterSheetOpen, setSemesterSheetOpen] = useState(false);
  const [subjectSheetOpen, setSubjectSheetOpen] = useState(false);

  // Bottom sheets for Questions Input (A, B, C)
  const [sheetSectionAOpen, setSheetSectionAOpen] = useState(false);
  const [sheetSectionBOpen, setSheetSectionBOpen] = useState(false);
  const [sheetSectionCOpen, setSheetSectionCOpen] = useState(false);

  // Group Questions - Managed as QuestionItem[]
  const [groupAQuestions, setGroupAQuestions] = useState<QuestionItem[]>([]);
  const [groupBQuestions, setGroupBQuestions] = useState<QuestionItem[]>([]);
  const [groupCQuestions, setGroupCQuestions] = useState<QuestionItem[]>([]);

  // Section Instruction texts (user customizable)
  const [groupAInstruction, setGroupAInstruction] = useState('যে-কোনো ১০টি প্রশ্নের উত্তর দাও: ১ × ১০ = ১০');
  const [groupBInstruction, setGroupBInstruction] = useState('যে-কোনো ৪টি প্রশ্নের উত্তর দাও: ৫ × ৪ = ২০');
  const [groupCInstruction, setGroupCInstruction] = useState('যে-কোনো ৩টি প্রশ্নের উত্তর দাও: ১০ × ৩ = ৩০');

  // Draft state
  const [pendingDraft, setPendingDraft] = useState<DraftRecord<any> | null>(null);
  const [lastSavedTime, setLastSavedTime] = useState<number | null>(null);
  const isInitialMount = useRef(true);

  // Purely Automatic English / Bangla Numbering Detection based on Subject
  const isEnglish = isEnglishSubject(subjectName, subjectCode);

  // Check for existing draft on load
  useEffect(() => {
    async function checkDraft() {
      try {
        const draft = await getDraft<any>('question_paper');
        if (draft && draft.data) {
          setPendingDraft(draft);
        }
      } catch (err) {
        console.error('Failed to check draft:', err);
      }
    }
    checkDraft();
  }, []);

  // Debounced auto-save draft
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      const draftData = {
        examName,
        examYear,
        examType,
        numberingMode,
        template,
        selectedTech: selectedTechs[0] || '', // legacy single-tech backward compatibility
        selectedTechs,
        selectedSemester: selectedSemesters[0] || '', // legacy single-semester backward compatibility
        selectedSemesters,
        subjectName,
        subjectCode,
        examTime,
        totalMarks,
        questionPaperFormat,
        groupAQuestions,
        groupBQuestions,
        groupCQuestions,
        groupAInstruction,
        groupBInstruction,
        groupCInstruction,
      };
      await saveDraft('question_paper', draftData);
      setLastSavedTime(Date.now());
    }, 800);

    return () => clearTimeout(timer);
  }, [
    examName,
    examYear,
    examType,
    numberingMode,
    template,
    selectedTechs,
    selectedSemesters,
    subjectName,
    subjectCode,
    examTime,
    totalMarks,
    questionPaperFormat,
    groupAQuestions,
    groupBQuestions,
    groupCQuestions,
    groupAInstruction,
    groupBInstruction,
    groupCInstruction,
  ]);

  const handleRestoreDraft = () => {
    if (!pendingDraft?.data) return;
    const d = pendingDraft.data;
    if (d.examName) setExamName(d.examName);
    if (d.examYear) setExamYear(d.examYear);
    if (d.examType) setExamType(d.examType);
    if (d.numberingMode) setNumberingMode(d.numberingMode);
    if (d.template) setTemplate(d.template);

    // Multi-tech restore with backward compatibility
    if (Array.isArray(d.selectedTechs) && d.selectedTechs.length > 0) {
      setSelectedTechs(d.selectedTechs);
    } else if (d.selectedTech) {
      setSelectedTechs([d.selectedTech]);
    }

    // Format restore with backward compatibility
    if (d.questionPaperFormat) {
      setQuestionPaperFormat(d.questionPaperFormat);
    }

    // Multi-semester restore with backward compatibility
    if (Array.isArray(d.selectedSemesters) && d.selectedSemesters.length > 0) {
      setSelectedSemesters(d.selectedSemesters);
    } else if (d.selectedSemester) {
      setSelectedSemesters([d.selectedSemester]);
    }
    if (d.subjectName) setSubjectName(d.subjectName);
    if (d.subjectCode) setSubjectCode(d.subjectCode);
    if (d.examTime) setExamTime(d.examTime);
    if (d.totalMarks) setTotalMarks(d.totalMarks);
    if (Array.isArray(d.groupAQuestions)) setGroupAQuestions(d.groupAQuestions);
    if (Array.isArray(d.groupBQuestions)) setGroupBQuestions(d.groupBQuestions);
    if (Array.isArray(d.groupCQuestions)) setGroupCQuestions(d.groupCQuestions);
    if (d.groupAInstruction) setGroupAInstruction(d.groupAInstruction);
    if (d.groupBInstruction) setGroupBInstruction(d.groupBInstruction);
    if (d.groupCInstruction) setGroupCInstruction(d.groupCInstruction);

    setPendingDraft(null);
    setLastSavedTime(pendingDraft.updatedAt);
  };

  const handleDiscardDraft = async () => {
    await clearDraft('question_paper');
    setPendingDraft(null);
    setLastSavedTime(null);
  };

  // Remove single department chip
  const handleRemoveDepartment = (techId: string) => {
    setSelectedTechs((prev) => prev.filter((id) => id !== techId));
  };

  // Remove single semester chip
  const handleRemoveSemester = (semId: string) => {
    setSelectedSemesters((prev) => {
      const next = prev.filter((id) => id !== semId);
      if (examType !== 'CUSTOM') {
        const autoTitle = generateSmartExamTitle(examType, next);
        if (autoTitle) setExamName(autoTitle);
      }
      return next;
    });
  };

  // Format department names for official A4 header display
  const getFormattedTechDisplay = () => {
    if (selectedTechs.length === 0) return '';
    if (selectedTechs.includes('ALL')) {
      return 'সকল টেকনোলজি';
    }
    const selectedObjs = AVAILABLE_TECHNOLOGIES.filter((t) => selectedTechs.includes(t.id));
    if (selectedObjs.length === 1) {
      return selectedObjs[0].name;
    }
    const cleanNames = selectedObjs.map((t) =>
      t.name.replace(' টেকনোলজি', '').replace(' প্রযুক্তি', '')
    );
    if (cleanNames.length === 2) {
      return `${cleanNames[0]} ও ${cleanNames[1]} টেকনোলজি`;
    }
    return `${cleanNames.slice(0, -1).join(', ')} ও ${cleanNames[cleanNames.length - 1]} টেকনোলজি`;
  };

  // Cloud Save Handler
  const handleSaveToCloud = async () => {
    if (selectedTechs.length === 0 || selectedSemesters.length === 0 || (!subjectCode && !subjectName.trim())) return;
    setIsSavingCloud(true);
    try {
      const payload = {
        examName,
        examYear,
        examType,
        numberingMode,
        template,
        selectedTechs,
        selectedTech: selectedTechs[0] || '',
        departmentName: getFormattedTechDisplay(),
        selectedSemesters,
        selectedSemester: selectedSemesters[0] || '',
        semester: selectedSemesters.join(','),
        semesterName: formatMultiSemesterBangla(selectedSemesters),
        subjectName,
        subjectCode,
        examTime,
        totalMarks,
        questionPaperFormat,
        isShortOnly: questionPaperFormat === 'SHORT_ONLY',
        groupAQuestions,
        groupBQuestions: questionPaperFormat === 'SHORT_ONLY' ? [] : groupBQuestions,
        groupCQuestions: questionPaperFormat === 'SHORT_ONLY' ? [] : groupCQuestions,
        groupAInstruction,
        groupBInstruction,
        groupCInstruction,
      };
      await saveQuestionPaper(payload);
      setCloudSaveSuccess(true);
      setTimeout(() => setCloudSaveSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to save question paper to cloud:', err);
    } finally {
      setIsSavingCloud(false);
    }
  };

  // Auto loaded curriculum subjects based on Multi-Tech + Multi-Semester
  const autoSubjects = (selectedTechs.length > 0 && selectedSemesters.length > 0)
    ? getAutoLoadedCurriculumSubjectsForSemesters(selectedTechs, selectedSemesters)
    : [];

  const handleSelectSubject = (code: string) => {
    const found = autoSubjects.find((s) => s.subjectCode === code);
    if (found) {
      setSubjectCode(found.subjectCode);
      setSubjectName(found.subjectName);
      if (found.curriculumFullMarks) {
        setTotalMarks(String(found.curriculumFullMarks));
      }
    } else {
      setSubjectCode(code);
    }
  };

  const handleSelectExamType = (type: ExamTypePreset) => {
    setExamType(type);
    if (type !== 'CUSTOM') {
      const autoTitle = generateSmartExamTitle(type, selectedSemesters);
      if (autoTitle) setExamName(autoTitle);
    }
  };

  const selectedTechObjects = AVAILABLE_TECHNOLOGIES.filter((t) => selectedTechs.includes(t.id));
  const semesterBangla = formatMultiSemesterBangla(selectedSemesters);

  const examTypeOptions: SelectOption[] = EXAM_TYPE_OPTIONS.map((opt) => ({
    value: opt.id,
    label: opt.label,
    sublabel: opt.enLabel,
    badge: opt.badge,
    icon: Sparkles,
  }));

  // Add Question Handlers
  const handleAddQuestion = (group: 'A' | 'B' | 'C', item: QuestionItem) => {
    if (!item.text.trim() && (!item.images || item.images.length === 0)) return;
    if (group === 'A') {
      setGroupAQuestions((prev) => [...prev, item]);
    } else if (group === 'B') {
      setGroupBQuestions((prev) => [...prev, item]);
    } else {
      setGroupCQuestions((prev) => [...prev, item]);
    }
  };

  // Edit Question Handlers
  const handleUpdateQuestion = (group: 'A' | 'B' | 'C', index: number, item: QuestionItem) => {
    if (group === 'A') {
      setGroupAQuestions((prev) => prev.map((q, i) => (i === index ? item : q)));
    } else if (group === 'B') {
      setGroupBQuestions((prev) => prev.map((q, i) => (i === index ? item : q)));
    } else {
      setGroupCQuestions((prev) => prev.map((q, i) => (i === index ? item : q)));
    }
  };

  // Remove Question Handlers
  const handleRemoveQuestion = (group: 'A' | 'B' | 'C', index: number) => {
    if (group === 'A') {
      setGroupAQuestions((prev) => prev.filter((_, i) => i !== index));
    } else if (group === 'B') {
      setGroupBQuestions((prev) => prev.filter((_, i) => i !== index));
    } else {
      setGroupCQuestions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const semesterOptions: SelectOption[] = (['1', '2', '3', '4', '5', '6', '7', '8'] as SemesterId[]).map((sem) => ({
    value: sem,
    label: SEMESTER_MAP[sem] || `${toBanglaDigits(sem)}ম পর্ব`,
    sublabel: `ডিপ্লোমা ইন ইঞ্জিনিয়ারিং ${SEMESTER_MAP[sem]}`,
    badge: `${sem}th`,
    icon: GraduationCap,
  }));

  const subjectOptions: SelectOption[] = autoSubjects.map((s) => {
    const semPart =
      s.semesters && s.semesters.length > 0
        ? ` • পর্ব: ${s.semesters.map((sm) => SEMESTER_MAP[sm as SemesterId] || `${sm}ম`).join(', ')}`
        : '';
    const techPart =
      s.technologies && s.technologies.length > 0 ? ` • (${s.technologies.join(', ')})` : '';
    return {
      value: s.subjectCode,
      label: s.subjectName,
      sublabel: `কোড: ${s.subjectCode} • পূর্ণমান: ${s.curriculumFullMarks || 100}${semPart}${techPart}`,
      badge: s.subjectCode,
      icon: BookOpen,
    };
  });

  return (
    <div className="space-y-6 font-bengali">
      {/* Draft Restore Banner */}
      <DraftRestoreBanner
        hasDraft={Boolean(pendingDraft)}
        draftTime={pendingDraft?.updatedAt}
        onRestore={handleRestoreDraft}
        onDiscard={handleDiscardDraft}
        lastSavedTime={lastSavedTime}
      />

      {/* Controls Bar */}
      <div className="no-print bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/90 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-50 text-teal-700 border border-teal-100">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                প্রশ্নপত্র জেনারেটর
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                HTML ফরম্যাটিং ও ছবি/ডায়াগ্রামসহ ক, খ ও গ বিভাগের প্রশ্নপত্র তৈরি ও অফিশিয়াল A4 প্রিন্ট করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              disabled={isSavingCloud || selectedTechs.length === 0 || selectedSemesters.length === 0 || (!subjectCode && !subjectName.trim())}
              onClick={handleSaveToCloud}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                cloudSaveSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-teal-700 hover:bg-teal-800 text-white'
              }`}
            >
              {cloudSaveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>সংরক্ষণ সম্পন্ন হয়েছে!</span>
                </>
              ) : isSavingCloud ? (
                <span>সংরক্ষণ হচ্ছে...</span>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-white" />
                  <span>ক্লাউডে সংরক্ষণ করুন</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Primary Meta Fields Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 mb-4">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 uppercase">
              ডিপার্টমেন্ট / টেকনোলজি (সর্বোচ্চ ৩টি) <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setTechSheetOpen(true)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-white border border-slate-200/90 hover:border-violet-400 rounded-xl text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer shadow-2xs active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Building className="w-4 h-4 text-slate-400 shrink-0" />
                <span className={`truncate ${selectedTechs.length === 0 ? 'text-slate-400' : 'text-slate-800'}`}>
                  {selectedTechs.length === 0
                    ? 'ডিপার্টমেন্ট নির্বাচন করুন'
                    : selectedTechs.includes('ALL')
                    ? 'সকল প্রযুক্তি (সকল টেকনোলজি)'
                    : selectedTechs.map((id) => {
                        const t = AVAILABLE_TECHNOLOGIES.find((item) => item.id === id);
                        return t?.name.replace(' টেকনোলজি', '').replace(' প্রযুক্তি', '') || id;
                      }).join(' + ')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedTechs.length > 0 && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-violet-100 text-violet-800 font-mono">
                    {toBanglaDigits(selectedTechs.length)}টি
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Selected Technology Chips with easy remove action */}
            {selectedTechs.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedTechs.map((id) => {
                  const tech = AVAILABLE_TECHNOLOGIES.find((t) => t.id === id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-50 text-violet-800 border border-violet-200 rounded-lg text-[11px] font-bold"
                    >
                      <span className="font-mono text-[9px] bg-white px-1 py-0.2 rounded text-violet-700">
                        {tech?.code || id}
                      </span>
                      <span className="truncate max-w-[120px]">
                        {tech?.name.replace(' টেকনোলজি', '').replace(' প্রযুক্তি', '') || id}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveDepartment(id);
                        }}
                        className="hover:text-rose-600 cursor-pointer p-0.5 text-violet-500"
                        title="রিমুভ করুন"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 uppercase">
              সেমিস্টার / পর্ব (৩+ সিলেক্টযোগ্য) <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setSemesterSheetOpen(true)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-white border border-slate-200/90 hover:border-violet-400 rounded-xl text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer shadow-2xs active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                <span className={`truncate ${selectedSemesters.length === 0 ? 'text-slate-400' : 'text-slate-800'}`}>
                  {selectedSemesters.length === 0
                    ? 'সেমিস্টার নির্বাচন করুন'
                    : formatMultiSemesterBangla(selectedSemesters)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedSemesters.length > 0 && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-violet-100 text-violet-800 font-mono">
                    {toBanglaDigits(selectedSemesters.length)}টি
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {selectedSemesters.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedSemesters
                  .slice()
                  .sort((a, b) => Number(a) - Number(b))
                  .map((sem) => (
                    <span
                      key={sem}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-50 text-violet-800 border border-violet-200 rounded-lg text-[11px] font-bold"
                    >
                      <span>{SEMESTER_MAP[sem as SemesterId] || `${toBanglaDigits(sem)}ম পর্ব`}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveSemester(sem);
                        }}
                        className="hover:text-rose-600 cursor-pointer p-0.5 text-violet-500"
                        title="রিমুভ করুন"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                বিষয় নির্বাচন
              </label>
              {subjectCode && (
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  isEnglish ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-teal-50 text-teal-800 border border-teal-200'
                }`}>
                  {isEnglish ? 'English Subject' : 'বাংলা মাধ্যম'}
                </span>
              )}
            </div>
            <SelectTrigger
              value={subjectCode}
              displayValue={subjectName ? `${subjectName} (${subjectCode})` : ''}
              placeholder={autoSubjects.length > 0 ? 'বিষয় সিলেক্ট করুন' : 'আগে টেকনোলজি ও পর্ব বাছুন'}
              onClick={() => setSubjectSheetOpen(true)}
              icon={BookOpen}
              disabled={autoSubjects.length === 0}
            />
          </div>

          {/* FEATURE 2: SMART AUTO-SELECTION FOR EXAM TYPE */}
          <SelectTrigger
            label="পরীক্ষার ধরন (স্মার্ট অটো-সিলেক্ট)"
            value={examType}
            displayValue={EXAM_TYPE_OPTIONS.find((t) => t.id === examType)?.label || 'পর্ব সমাপনী পরীক্ষা'}
            placeholder="পরীক্ষার ধরন বেছে নিন"
            onClick={() => setExamTypeSheetOpen(true)}
            icon={Sparkles}
          />
        </div>

        {/* Secondary Meta Row: Exam Title Auto-Selection & Numbering Mode & Extra Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 mb-5 pt-3 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                পরীক্ষার নাম (সম্পাদনাযোগ্য)
              </label>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                examType === 'CUSTOM'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-violet-50 text-violet-800 border-violet-200'
              }`}>
                {examType === 'CUSTOM' ? 'কাস্টম' : '✨ অটো-সিলেক্টেড'}
              </span>
            </div>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="পরীক্ষার নাম লিখুন"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200/90 rounded-2xl font-semibold focus:bg-white focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
            />
          </div>

          {/* AUTOMATIC QUESTION NUMBERING STATUS (NO MANUAL SELECTION) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-violet-700" />
                <span>প্রশ্ন নম্বর বিন্যাস</span>
              </label>
              <span className="text-[10px] font-bold text-slate-500">
                স্বয়ংক্রিয়
              </span>
            </div>
            <div className={`px-3 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between shadow-2xs ${
              isEnglish
                ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
            }`}>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isEnglish ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                <span className="truncate">
                  {isEnglish ? 'ENGLISH বিষয় (ইংরেজি অঙ্ক)' : 'অন্য বিষয় (বাংলা অঙ্ক)'}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[11px] font-extrabold shrink-0">
                {isEnglish ? '1, 2, 3...' : '১, ২, ৩...'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">পরীক্ষার সাল ও সময়</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                placeholder="সাল (২০২৬)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200/90 rounded-2xl font-semibold focus:bg-white focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
              />
              <input
                type="text"
                value={examTime}
                onChange={(e) => setExamTime(e.target.value)}
                placeholder="সময় (৩ ঘণ্টা)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200/90 rounded-2xl font-semibold focus:bg-white focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">পূর্ণমান ও কাস্টম বিষয়</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                placeholder="পূর্ণমান (৬০)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200/90 rounded-2xl font-semibold focus:bg-white focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
              />
              <input
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="বিষয়ের নাম লিখুন"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200/90 rounded-2xl font-semibold focus:bg-white focus:border-violet-600 focus:outline-hidden transition-all shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TEMPLATE SYSTEM SWITCHER & FORMAT SWITCHER                                */}
        {/* ========================================================================= */}
        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          {/* FEATURE 3: TEMPLATE SWITCHER (3 BUTTONS) */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
              <Layers className="w-4 h-4 text-teal-700" />
              <span>টেমপ্লেট স্টাইল:</span>
            </span>

            <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setTemplate('official')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  template === 'official'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                অফিসিয়াল স্ট্যান্ডার্ড
              </button>

              <button
                type="button"
                onClick={() => setTemplate('modern')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  template === 'modern'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                মডার্ন ক্লিন
              </button>

              <button
                type="button"
                onClick={() => setTemplate('compact')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  template === 'compact'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                কমপ্যাক্ট শিট
              </button>
            </div>
          </div>

          {/* Format Switcher */}
          <div className="flex items-center gap-1.5 self-start md:self-auto">
            <span className="text-xs font-bold text-slate-500 mr-1">ফরম্যাট:</span>
            <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
              <button
                type="button"
                onClick={() => setQuestionPaperFormat('FULL')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  questionPaperFormat === 'FULL'
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>পূর্ণাঙ্গ (ক, খ ও গ)</span>
              </button>

              <button
                type="button"
                onClick={() => setQuestionPaperFormat('SHORT_ONLY')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  questionPaperFormat === 'SHORT_ONLY'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>অতি সংক্ষিপ্ত</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MODERN QUESTION MANAGEMENT CARDS (ক, খ ও গ বিভাগ)                           */}
        {/* ========================================================================= */}
        <div className="pt-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-violet-700" />
                <span>
                  {questionPaperFormat === 'SHORT_ONLY'
                    ? 'অতি সংক্ষিপ্ত প্রশ্নাবলি পরিচালনা (একক বিভাগ):'
                    : 'বিভাগ অনুযায়ী প্রশ্নাবলী পরিচালনা (ক, খ ও গ বিভাগ):'}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                {questionPaperFormat === 'SHORT_ONLY'
                  ? 'এই বইয়ের জন্য শুধুমাত্র অতি সংক্ষিপ্ত প্রশ্ন দিয়ে সম্পূর্ণ প্রশ্নপত্র তৈরি হবে (খ ও গ বিভাগ প্রযোজ্য নয়)।'
                  : 'পূর্ণাঙ্গ প্রশ্নপত্র: ক (অতি সংক্ষিপ্ত), খ (সংক্ষিপ্ত) ও গ (রচনামূলক) বিভাগ।'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium px-1">
            <span>
              {questionPaperFormat === 'SHORT_ONLY' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>"শুধুমাত্র অতি সংক্ষিপ্ত প্রশ্ন" মোড সক্রিয় — খ ও গ বিভাগ বাধ্যতামূলক নয়</span>
                </span>
              ) : (
                <span>সকল ৩টি বিভাগ সক্রিয়</span>
              )}
            </span>
            <span className="font-semibold text-slate-500">
              সর্বমোট:{' '}
              {toBanglaDigits(
                questionPaperFormat === 'SHORT_ONLY'
                  ? groupAQuestions.length
                  : groupAQuestions.length + groupBQuestions.length + groupCQuestions.length
              )}
              টি প্রশ্ন
            </span>
          </div>

          {/* Section A Card */}
          <div className="p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200/70">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-violet-100 text-violet-800 text-xs font-black">
                    {questionPaperFormat === 'SHORT_ONLY' ? 'একক বিভাগ' : 'ক-বিভাগ'}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    অতি সংক্ষিপ্ত প্রশ্নমালা
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200 font-mono">
                    {toBanglaDigits(groupAQuestions.length)}টি প্রশ্ন
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium mt-1">
                  নির্দেশনা: <strong className="text-slate-800">{groupAInstruction}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSheetSectionAOpen(true)}
                className="px-4 py-2 bg-violet-700 hover:bg-violet-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {questionPaperFormat === 'SHORT_ONLY'
                    ? 'অতি সংক্ষিপ্ত প্রশ্ন যুক্ত / সম্পাদনা করুন'
                    : 'ক-বিভাগে প্রশ্ন যুক্ত / সম্পাদনা করুন'}
                </span>
              </button>
            </div>

            {/* Questions preview in Card */}
            {groupAQuestions.length === 0 ? (
              <div className="py-3 px-4 text-center text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                {questionPaperFormat === 'SHORT_ONLY'
                  ? 'এখনো কোনো অতি সংক্ষিপ্ত প্রশ্ন যুক্ত করা হয়নি। ডানপাশের "যুক্ত করুন" বাটনে ক্লিক করে প্রশ্ন লিখুন।'
                  : 'ক-বিভাগে এখনো কোনো প্রশ্ন যুক্ত করা হয়নি। ডানপাশের "যুক্ত করুন" বাটনে ক্লিক করে প্রশ্ন লিখুন।'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {groupAQuestions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-2.5 bg-white border border-slate-200/70 rounded-xl flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="w-5 text-center font-bold text-slate-500 font-mono shrink-0 pt-0.5">
                        {isEnglish ? `${idx + 1}.` : `${toBanglaDigits(idx + 1)}.`}
                      </span>
                      <div className="min-w-0">
                        <QuestionContentRenderer item={q} compact={true} />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSheetSectionAOpen(true)}
                        className="p-1 text-slate-400 hover:text-violet-700 rounded transition-colors cursor-pointer"
                        title="সম্পাদনা করুন"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion('A', idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section B & C are rendered only in FULL format */}
          {questionPaperFormat === 'FULL' && (
            <>
              {/* Section B Card */}
              <div className="p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200/70">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 text-xs font-black">
                        খ-বিভাগ
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        সংক্ষিপ্ত প্রশ্নমালা
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200 font-mono">
                        {toBanglaDigits(groupBQuestions.length)}টি প্রশ্ন
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      নির্দেশনা: <strong className="text-slate-800">{groupBInstruction}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSheetSectionBOpen(true)}
                    className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>খ-বিভাগে প্রশ্ন যুক্ত / সম্পাদনা করুন</span>
                  </button>
                </div>

                {/* Questions preview in Card */}
                {groupBQuestions.length === 0 ? (
                  <div className="py-3 px-4 text-center text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                    খ-বিভাগে এখনো কোনো প্রশ্ন যুক্ত করা হয়নি। ডানপাশের <strong className="text-indigo-700">"যুক্ত করুন"</strong> বাটনে ক্লিক করে প্রশ্ন লিখুন।
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {groupBQuestions.map((q, idx) => (
                      <div
                        key={q.id || idx}
                        className="p-2.5 bg-white border border-slate-200/70 rounded-xl flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="w-5 text-center font-bold text-slate-500 font-mono shrink-0 pt-0.5">
                            {isEnglish ? `${groupAQuestions.length + idx + 1}.` : `${toBanglaDigits(groupAQuestions.length + idx + 1)}.`}
                          </span>
                          <div className="min-w-0">
                            <QuestionContentRenderer item={q} compact={true} />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSheetSectionBOpen(true)}
                            className="p-1 text-slate-400 hover:text-indigo-700 rounded transition-colors cursor-pointer"
                            title="সম্পাদনা করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion('B', idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section C Card */}
              <div className="p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200/70">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-teal-100 text-teal-800 text-xs font-black">
                        গ-বিভাগ
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        রচনামূলক প্রশ্নমালা
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200 font-mono">
                        {toBanglaDigits(groupCQuestions.length)}টি প্রশ্ন
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      নির্দেশনা: <strong className="text-slate-800">{groupCInstruction}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSheetSectionCOpen(true)}
                    className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>গ-বিভাগে প্রশ্ন যুক্ত / সম্পাদনা করুন</span>
                  </button>
                </div>

                {/* Questions preview in Card */}
                {groupCQuestions.length === 0 ? (
                  <div className="py-3 px-4 text-center text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                    গ-বিভাগে এখনো কোনো প্রশ্ন যুক্ত করা হয়নি। ডানপাশের <strong className="text-teal-700">"যুক্ত করুন"</strong> বাটনে ক্লিক করে প্রশ্ন লিখুন।
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {groupCQuestions.map((q, idx) => (
                      <div
                        key={q.id || idx}
                        className="p-2.5 bg-white border border-slate-200/70 rounded-xl flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="w-5 text-center font-bold text-slate-500 font-mono shrink-0 pt-0.5">
                            {isEnglish ? `${groupAQuestions.length + groupBQuestions.length + idx + 1}.` : `${toBanglaDigits(groupAQuestions.length + groupBQuestions.length + idx + 1)}.`}
                          </span>
                          <div className="min-w-0">
                            <QuestionContentRenderer item={q} compact={true} />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSheetSectionCOpen(true)}
                            className="p-1 text-slate-400 hover:text-teal-700 rounded transition-colors cursor-pointer"
                            title="সম্পাদনা করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion('C', idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3 MODERN SLIDING BOTTOM SHEETS FOR SECTIONS ক, খ & গ                        */}
      {/* ========================================================================= */}
      <QuestionSectionBottomSheet
        isOpen={sheetSectionAOpen}
        onClose={() => setSheetSectionAOpen(false)}
        sectionKey="A"
        sectionTitle="ক-বিভাগ: অতি সংক্ষিপ্ত প্রশ্নমালা"
        sectionSubtitle="HTML ফরম্যাটিং ও ছবি/ডায়াগ্রামসহ প্রশ্ন লিখুন বা সম্পাদনা করুন"
        instruction={groupAInstruction}
        onChangeInstruction={(val) => setGroupAInstruction(val)}
        questions={groupAQuestions}
        onAddQuestion={(item) => handleAddQuestion('A', item)}
        onUpdateQuestion={(idx, item) => handleUpdateQuestion('A', idx, item)}
        onRemoveQuestion={(idx) => handleRemoveQuestion('A', idx)}
        startIndex={1}
        isEnglishNumbering={isEnglish}
      />

      <QuestionSectionBottomSheet
        isOpen={sheetSectionBOpen}
        onClose={() => setSheetSectionBOpen(false)}
        sectionKey="B"
        sectionTitle="খ-বিভাগ: সংক্ষিপ্ত প্রশ্নমালা"
        sectionSubtitle="HTML ফরম্যাটিং ও ছবি/ডায়াগ্রামসহ প্রশ্ন লিখুন বা সম্পাদনা করুন"
        instruction={groupBInstruction}
        onChangeInstruction={(val) => setGroupBInstruction(val)}
        questions={groupBQuestions}
        onAddQuestion={(item) => handleAddQuestion('B', item)}
        onUpdateQuestion={(idx, item) => handleUpdateQuestion('B', idx, item)}
        onRemoveQuestion={(idx) => handleRemoveQuestion('B', idx)}
        startIndex={groupAQuestions.length + 1}
        isEnglishNumbering={isEnglish}
      />

      <QuestionSectionBottomSheet
        isOpen={sheetSectionCOpen}
        onClose={() => setSheetSectionCOpen(false)}
        sectionKey="C"
        sectionTitle="গ-বিভাগ: রচনামূলক প্রশ্নমালা"
        sectionSubtitle="HTML ফরম্যাটিং ও ছবি/ডায়াগ্রামসহ প্রশ্ন লিখুন বা সম্পাদনা করুন"
        instruction={groupCInstruction}
        onChangeInstruction={(val) => setGroupCInstruction(val)}
        questions={groupCQuestions}
        onAddQuestion={(item) => handleAddQuestion('C', item)}
        onUpdateQuestion={(idx, item) => handleUpdateQuestion('C', idx, item)}
        onRemoveQuestion={(idx) => handleRemoveQuestion('C', idx)}
        startIndex={groupAQuestions.length + groupBQuestions.length + 1}
        isEnglishNumbering={isEnglish}
      />

      {/* Multi-Select Bottom Sheet for Department / Technology (Max 3) */}
      <MultiSelectTechBottomSheet
        isOpen={techSheetOpen}
        onClose={() => setTechSheetOpen(false)}
        selectedTechs={selectedTechs}
        maxSelections={3}
        onChange={(techs) => {
          setSelectedTechs(techs);
          setSubjectCode('');
          setSubjectName('');
        }}
      />

      {/* Multi-Select Semester Bottom Sheet (Supports 3+ Semesters for shared subjects) */}
      <MultiSelectBottomSheet
        isOpen={semesterSheetOpen}
        onClose={() => setSemesterSheetOpen(false)}
        title="সেমিস্টার / পর্ব নির্বাচন (একাধিক)"
        subtitle="একই বিষয়ের জন্য একসাথে ৩টি বা প্রয়োজনীয় সবগুলো সেমিস্টার সিলেক্ট করুন"
        options={semesterOptions}
        selectedValues={selectedSemesters}
        itemLabel="সেমিস্টার"
        searchable={false}
        onChange={(sems) => {
          const sorted = sems.slice().sort((a, b) => Number(a) - Number(b));
          setSelectedSemesters(sorted);
          if (subjectCode && selectedTechs.length > 0 && sorted.length > 0) {
            const nextSubjects = getAutoLoadedCurriculumSubjectsForSemesters(selectedTechs, sorted);
            if (!nextSubjects.some((s) => s.subjectCode === subjectCode)) {
              setSubjectCode('');
              setSubjectName('');
            }
          } else {
            setSubjectCode('');
            setSubjectName('');
          }
          if (examType !== 'CUSTOM') {
            const autoTitle = generateSmartExamTitle(examType, sorted);
            if (autoTitle) setExamName(autoTitle);
          }
        }}
      />

      {/* Exam Type Bottom Sheet (Smart Auto-Selection) */}
      <SelectBottomSheet
        isOpen={examTypeSheetOpen}
        onClose={() => setExamTypeSheetOpen(false)}
        title="পরীক্ষার ধরন নির্বাচন করুন"
        subtitle="পর্ব ও ধরন অনুযায়ী স্বয়ংক্রিয়ভাবে পরীক্ষার শিরোনাম বসবে"
        options={examTypeOptions}
        selectedValue={examType}
        onSelect={(val) => handleSelectExamType(val as ExamTypePreset)}
      />

      <SelectBottomSheet
        isOpen={subjectSheetOpen}
        onClose={() => setSubjectSheetOpen(false)}
        title="বিষয় নির্বাচন"
        subtitle="কারিকুলাম থেকে বিষয় নির্বাচন করুন"
        options={subjectOptions}
        selectedValue={subjectCode}
        onSelect={(val) => handleSelectSubject(val)}
      />

      {/* ========================================================================= */}
      {/* A4 OFFICIAL EXAMINATION QUESTION PAPER ENGINE                            */}
      {/* ========================================================================= */}
      {(selectedTechs.length === 0 || selectedSemesters.length === 0 || (!subjectCode && !subjectName.trim())) ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center text-slate-500 shadow-xs">
          <FileCode className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-slate-700 text-sm">অনুগ্রহ করে টেকনোলজি, সেমিস্টার ও বিষয় নির্বাচন করুন</p>
          <p className="text-xs text-slate-400 mt-1">
            টেকনোলজি, সেমিস্টার ও বিষয় নির্বাচন করে প্রশ্ন লিখলে অফিশিয়াল প্রশ্নপত্র প্রিভিউ প্রদর্শিত হবে।
          </p>
        </div>
      ) : (
        <A4DocumentEngine
          hideDefaultHeader={true}
          showSignatures={false}
          defaultTemplate={template}
          onTemplateChange={(tpl) => setTemplate(tpl)}
          fileName={`question-paper-${selectedTechs.join('-')}-${selectedSemesters.join('-')}-${subjectCode || 'custom'}`}
        >
          {/* Dynamic Template-Driven Examination Question Paper Rendering */}
          {(() => {
            const formattedSubjectCode = isEnglish ? subjectCode : toBanglaDigits(subjectCode);
            const formattedExamTime = isEnglish ? examTime : toBanglaDigits(examTime);
            const formattedTotalMarks = isEnglish ? totalMarks : toBanglaDigits(totalMarks);
            const formattedExamYear = isEnglish ? examYear : toBanglaDigits(examYear);

            const noticeText = isEnglish
              ? 'Answer all questions.'
              : 'সকল প্রশ্নের উত্তর দাও।';

            const renderQuestionList = (
              items: QuestionItem[],
              startNumber: number,
              emptyText: string
            ) => {
              if (items.length === 0) {
                return (
                  <p className="text-xs italic text-slate-400 py-2 text-center">
                    {emptyText}
                  </p>
                );
              }

              return (
                <div className={template === 'compact' ? 'space-y-1.5' : 'space-y-2.5'}>
                  {items.map((q, idx) => {
                    const qNum = isEnglish ? `${startNumber + idx}.` : `${toBanglaDigits(startNumber + idx)}.`;
                    return (
                      <div key={q.id || idx} className="question-item flex items-start gap-2.5 leading-relaxed text-xs text-black">
                        <span
                          className={`font-black shrink-0 ${
                            template === 'modern'
                              ? 'min-w-[24px] text-teal-900 font-sans'
                              : template === 'compact'
                              ? 'min-w-[20px] font-sans'
                              : 'min-w-[22px] font-serif'
                          } text-right`}
                        >
                          {qNum}
                        </span>
                        <div className="question-content flex-1 min-w-0">
                          <QuestionContentRenderer item={q} compact={template === 'compact'} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            };

            // =========================================================================
            // TEMPLATE 1: MODERN CLEAN DESIGN
            // =========================================================================
            if (template === 'modern') {
              return (
                <div className="relative font-bengali text-black px-4 py-2 select-text leading-normal">
                  {/* Subtle DPIB Original Admission Portal Watermark for Modern Clean Template */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
                    style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
                  >
                    <img
                      src="https://i.postimg.cc/j5K3pb0M/sovapoti-images1.png"
                      alt=""
                      className="w-[240px] max-w-[50%] opacity-[0.06] object-contain"
                      style={{
                        transform: 'translateY(10px)',
                        printColorAdjust: 'exact',
                        WebkitPrintColorAdjust: 'exact',
                      }}
                    />
                  </div>

                  <div className="relative z-1">
                    {/* Modern Header */}
                    <div className="flex items-center justify-between border-b-2 border-teal-700 pb-3 mb-3">
                      <div className="flex items-center gap-3">
                        <img
                          src="https://i.postimg.cc/j5K3pb0M/sovapoti-images1.png"
                          alt="DPIB Logo"
                          className="w-11 h-11 object-contain shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h1 className="text-xl font-black text-slate-900 tracking-tight">
                            দক্ষিণবঙ্গ পলিটেকনিক ইনস্টিটিউট, ভোলা
                          </h1>
                          <p className="text-[11px] font-bold text-teal-800 tracking-wide uppercase">
                            পরীক্ষা ও মূল্যায়ন শাখা • অফিশিয়াল প্রশ্নপত্র
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl text-xs font-black">
                          {examYear ? `${formattedExamYear} শিক্ষাবর্ষ` : '২০২৬'}
                        </span>
                      </div>
                    </div>

                    <div className="text-center mb-3">
                      {examName && (
                        <h2 className="text-base font-black text-slate-900 tracking-tight">
                          {examName}
                        </h2>
                      )}
                    </div>

                    {/* Modern Meta Pill Cards */}
                    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-2.5 mb-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 bg-white border border-slate-200 rounded-lg font-bold text-slate-800">
                            টেকনোলজি: {getFormattedTechDisplay()}
                          </span>
                          <span className="px-2.5 py-0.5 bg-teal-100 text-teal-900 rounded-lg font-black">
                            পর্ব: {semesterBangla}
                          </span>
                          <span className="px-2.5 py-0.5 bg-violet-100 text-violet-900 rounded-lg font-black font-mono">
                            কোড: {formattedSubjectCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-bold text-xs">
                          <span className="flex items-center gap-1 text-slate-700">
                            <Clock className="w-3.5 h-3.5 text-teal-700" />
                            {formattedExamTime}
                          </span>
                          <span className="flex items-center gap-1 text-slate-700">
                            <Award className="w-3.5 h-3.5 text-violet-700" />
                            পূর্ণমান: {formattedTotalMarks}
                          </span>
                        </div>
                      </div>
                      <div className="pt-1.5 border-t border-slate-200/80 text-xs font-bold text-slate-900">
                        বিষয়: {subjectName}
                      </div>
                    </div>

                    <div className="text-center text-xs text-slate-700 bg-teal-50/60 border border-teal-100 rounded-xl py-1 px-3 mb-3.5 font-medium">
                      {noticeText}
                    </div>

                    {/* Section A */}
                    <div className="mb-5">
                      <div className="flex items-center justify-between pb-1 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-teal-800 text-white text-xs font-black">
                            {questionPaperFormat === 'SHORT_ONLY' ? 'একক বিভাগ' : 'ক-বিভাগ'}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            {questionPaperFormat === 'SHORT_ONLY' ? 'অতি সংক্ষিপ্ত প্রশ্নাবলি' : 'অতি সংক্ষিপ্ত প্রশ্নমালা'}
                          </span>
                        </div>
                        {groupAInstruction && (
                          <span className="text-xs font-bold text-slate-700">{groupAInstruction}</span>
                        )}
                      </div>
                      {renderQuestionList(groupAQuestions, 1, '(উপরে অতি সংক্ষিপ্ত প্রশ্ন এন্ট্রি করুন)')}
                    </div>

                    {/* Sections B & C (if FULL format) */}
                    {questionPaperFormat === 'FULL' && (
                      <>
                        <div className="mb-5">
                          <div className="flex items-center justify-between pb-1 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-lg bg-indigo-800 text-white text-xs font-black">
                                খ-বিভাগ
                              </span>
                              <span className="text-sm font-extrabold text-slate-900">
                                সংক্ষিপ্ত প্রশ্নমালা
                              </span>
                            </div>
                            {groupBInstruction && (
                              <span className="text-xs font-bold text-slate-700">{groupBInstruction}</span>
                            )}
                          </div>
                          {renderQuestionList(groupBQuestions, groupAQuestions.length + 1, '(উপরে খ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                        </div>

                        <div className="mb-6">
                          <div className="flex items-center justify-between pb-1 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-xs font-black">
                                গ-বিভাগ
                              </span>
                              <span className="text-sm font-extrabold text-slate-900">
                                রচনামূলক প্রশ্নমালা
                              </span>
                            </div>
                            {groupCInstruction && (
                              <span className="text-xs font-bold text-slate-700">{groupCInstruction}</span>
                            )}
                          </div>
                          {renderQuestionList(groupCQuestions, groupAQuestions.length + groupBQuestions.length + 1, '(উপরে গ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            }

            // =========================================================================
            // TEMPLATE 2: COMPACT HIGH-DENSITY SHEET
            // =========================================================================
            if (template === 'compact') {
              return (
                <div className="font-bengali text-black px-2 py-1 select-text leading-normal">
                  {/* Ultra Condensed Header */}
                  <div className="border-b-2 border-black pb-1 mb-2 text-center">
                    <div className="flex items-center justify-between text-xs font-black">
                      <span className="text-sm font-black">দক্ষিণবঙ্গ পলিটেকনিক ইনস্টিটিউট, ভোলা</span>
                      <span className="font-bold">{examName} {examYear ? `(${formattedExamYear})` : ''}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-slate-900 mt-1 pt-1 border-t border-slate-400">
                      <span>টেক: {getFormattedTechDisplay()} | পর্ব: {semesterBangla}</span>
                      <span>বিষয়: {subjectName} (কোড: {formattedSubjectCode})</span>
                      <span>সময়: {formattedExamTime} | পূর্ণমান: {formattedTotalMarks}</span>
                    </div>
                  </div>

                  <div className="text-[10px] italic text-center text-slate-600 mb-1.5">
                    {noticeText}
                  </div>

                  {/* Compact Section A */}
                  <div className="mb-3">
                    <div className="bg-slate-100 px-2 py-0.5 rounded text-xs font-black text-black mb-1.5 flex items-center justify-between">
                      <span>{questionPaperFormat === 'SHORT_ONLY' ? 'অতি সংক্ষিপ্ত প্রশ্নাবলি' : 'ক-বিভাগ (অতি সংক্ষিপ্ত)'}</span>
                      {groupAInstruction && <span className="font-normal text-[11px]">{groupAInstruction}</span>}
                    </div>
                    {renderQuestionList(groupAQuestions, 1, '(উপরে অতি সংক্ষিপ্ত প্রশ্ন এন্ট্রি করুন)')}
                  </div>

                  {/* Compact Sections B & C (if FULL format) */}
                  {questionPaperFormat === 'FULL' && (
                    <>
                      <div className="mb-3">
                        <div className="bg-slate-100 px-2 py-0.5 rounded text-xs font-black text-black mb-1.5 flex items-center justify-between">
                          <span>খ-বিভাগ (সংক্ষিপ্ত)</span>
                          {groupBInstruction && <span className="font-normal text-[11px]">{groupBInstruction}</span>}
                        </div>
                        {renderQuestionList(groupBQuestions, groupAQuestions.length + 1, '(উপরে খ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                      </div>

                      <div className="mb-3">
                        <div className="bg-slate-100 px-2 py-0.5 rounded text-xs font-black text-black mb-1.5 flex items-center justify-between">
                          <span>গ-বিভাগ (রচনামূলক)</span>
                          {groupCInstruction && <span className="font-normal text-[11px]">{groupCInstruction}</span>}
                        </div>
                        {renderQuestionList(groupCQuestions, groupAQuestions.length + groupBQuestions.length + 1, '(উপরে গ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                      </div>
                    </>
                  )}
                </div>
              );
            }

            // =========================================================================
            // TEMPLATE 3: OFFICIAL BTEB TRADITIONAL STANDARD (DEFAULT)
            // =========================================================================
            return (
              <div className="font-bengali text-black px-3 py-1 select-text leading-normal">
                {/* Official Institutional Header (Clean Typography matching photo) */}
                <header className="text-center mb-1 pt-1 space-y-0.5">
                  <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-tight">
                    দক্ষিণবঙ্গ পলিটেকনিক ইনস্টিটিউট, ভোলা।
                  </h1>
                  <p className="text-base sm:text-lg font-extrabold text-black tracking-normal">
                    {isEnglish ? 'Diploma in Engineering' : 'ডিপ্লোমা ইন-ইঞ্জিনিয়ারিং'}
                  </p>
                  {examName && (
                    <h2 className="text-sm sm:text-base font-bold text-black tracking-normal">
                      {examName} {examYear ? `- ${formattedExamYear}` : ''}
                    </h2>
                  )}
                  <p className="text-xs sm:text-sm font-bold text-black">
                    {isEnglish ? 'Subject: ' : 'বিষয়ঃ '}{subjectName} {subjectCode ? `(${isEnglish ? 'Code: ' : 'কোড: '}${formattedSubjectCode})` : ''}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-black">
                    {isEnglish ? 'Technology: ' : 'টেকনোলজিঃ '}{getFormattedTechDisplay()}{semesterBangla ? `   (${isEnglish ? 'Semester: ' : 'পর্বঃ '}${semesterBangla})` : ''}
                  </p>
                </header>

                {/* Single Clean Official Black Separator Rule */}
                <div className="border-b border-black my-2"></div>

                {/* Time & Full Marks Row (Clean layout without framed box) */}
                <div className="flex justify-between items-center text-xs sm:text-sm font-bold text-black px-1 mb-2">
                  <span>{isEnglish ? 'Time: ' : 'সময়ঃ '}{formattedExamTime}</span>
                  <span>{isEnglish ? 'Full Marks: ' : 'পূর্ণমানঃ '}{formattedTotalMarks}</span>
                </div>

                {/* Centered Instructions Note */}
                <div className="text-center text-xs sm:text-sm font-bold text-black my-2 px-2">
                  {noticeText}
                </div>

                {/* Section A */}
                <div className="mb-5">
                  <div className="text-center mb-2.5 pb-0.5">
                    <h4 className="font-black text-sm text-black">
                      {questionPaperFormat === 'SHORT_ONLY' ? 'অতি সংক্ষিপ্ত প্রশ্নাবলি' : 'ক-বিভাগ (অতি সংক্ষিপ্ত প্রশ্ন)'}
                    </h4>
                    {groupAInstruction && (
                      <p className="text-xs font-bold text-black mt-0.5">{groupAInstruction}</p>
                    )}
                  </div>
                  {renderQuestionList(groupAQuestions, 1, '(উপরে অতি সংক্ষিপ্ত প্রশ্ন এন্ট্রি করুন)')}
                </div>

                {/* Sections B & C (if FULL format) */}
                {questionPaperFormat === 'FULL' && (
                  <>
                    <div className="mb-5">
                      <div className="text-center mb-2.5 pb-0.5">
                        <h4 className="font-black text-sm text-black">খ-বিভাগ (সংক্ষিপ্ত প্রশ্ন)</h4>
                        {groupBInstruction && (
                          <p className="text-xs font-bold text-black mt-0.5">{groupBInstruction}</p>
                        )}
                      </div>
                      {renderQuestionList(groupBQuestions, groupAQuestions.length + 1, '(উপরে খ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                    </div>

                    <div className="mb-6">
                      <div className="text-center mb-2.5 pb-0.5">
                        <h4 className="font-black text-sm text-black">গ-বিভাগ (রচনামূলক প্রশ্ন)</h4>
                        {groupCInstruction && (
                          <p className="text-xs font-bold text-black mt-0.5">{groupCInstruction}</p>
                        )}
                      </div>
                      {renderQuestionList(groupCQuestions, groupAQuestions.length + groupBQuestions.length + 1, '(উপরে গ-বিভাগে প্রশ্ন এন্ট্রি করুন)')}
                    </div>
                  </>
                )}
              </div>
            );
          })()}
        </A4DocumentEngine>
      )}
    </div>
  );
};
