import { BookOpen, ExternalLink, FileText, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fetchStudyMaterialLink } from '../services/portalService';
import {
  MATERIAL_TYPE_LABELS,
  MaterialType,
  StudyMaterial,
  TestEnrollment,
} from '../types';
import { UnlockableItem } from './UnlockModal';

interface NotesLibraryViewProps {
  materials: StudyMaterial[];
  examCategories: string[];
  isAdmin: boolean;
  enrollmentById: Map<string, TestEnrollment>;
  onRequestUnlock: (item: UnlockableItem) => void;
}

export function NotesLibraryView({
  materials,
  examCategories,
  isAdmin,
  enrollmentById,
  onRequestUnlock,
}: NotesLibraryViewProps) {
  const [selectedExam, setSelectedExam] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<'ALL' | MaterialType>('ALL');
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [linkModal, setLinkModal] = useState<{ title: string; url: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const availableExams = useMemo(() => {
    const set = new Set<string>(examCategories);
    materials.forEach((m) => set.add(m.examCategory));
    return Array.from(set);
  }, [examCategories, materials]);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      if (selectedExam !== 'ALL' && m.examCategory !== selectedExam) return false;
      if (selectedType !== 'ALL' && m.materialType !== selectedType) return false;
      return true;
    });
  }, [materials, selectedExam, selectedType]);

  const isUnlocked = (mat: StudyMaterial) => {
    if (mat.accessType === 'free' || isAdmin) return true;
    return enrollmentById.get(mat.id)?.status === 'approved';
  };

  const handleOpenMaterial = async (mat: StudyMaterial) => {
    if (!isUnlocked(mat)) {
      onRequestUnlock({
        id: mat.id,
        title: mat.title,
        priceInr: mat.priceInr,
        kindLabel: MATERIAL_TYPE_LABELS[mat.materialType] || 'Study Material',
      });
      return;
    }

    setOpeningId(mat.id);
    setErrorMsg('');
    try {
      const url = await fetchStudyMaterialLink(mat.id);
      if (!url) {
        setErrorMsg('No PDF or resource link has been attached to this item yet.');
      } else {
        setLinkModal({ title: mat.title, url });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch study material link.');
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
            Agri Lakshya Digital Library
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#1A2327]">
            Study Notes, Books &amp; Previous Papers
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Download chapter-wise notes, agriculture reference books, and previous year question papers added by Agri Lakshya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#1A2327]"
          >
            <option value="ALL">All Exams</option>
            {availableExams.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
            {(['ALL', 'NOTES', 'BOOK', 'PYQ', 'SYLLABUS'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  selectedType === t
                    ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#1A2327]'
                }`}
              >
                {t === 'ALL' ? 'All' : MATERIAL_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-[#1A2327]">
            No notes or books uploaded yet for this filter
          </p>
          <p className="text-sm text-slate-600">
            Coaching administrators can add Notes, PDFs, and Books anytime from the Admin Panel.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((mat) => {
            const unlocked = isUnlocked(mat);
            const pending = enrollmentById.get(mat.id)?.status === 'pending';

            return (
              <article
                key={mat.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">
                      {MATERIAL_TYPE_LABELS[mat.materialType]} · {mat.examCategory}
                    </span>
                    <span
                      className={`font-semibold shrink-0 ${
                        mat.accessType === 'free' || unlocked
                          ? 'text-[#2E7D20]'
                          : 'text-amber-700'
                      }`}
                    >
                      {mat.accessType === 'free'
                        ? 'Free'
                        : unlocked
                        ? 'Unlocked'
                        : `Paid · ₹${mat.priceInr}`}
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-lg font-bold text-[#1A2327] leading-snug">
                    {mat.title}
                  </h2>
                  {mat.titleHi && (
                    <p className="mt-1 text-xs font-medium text-slate-500">{mat.titleHi}</p>
                  )}
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    Subject: {mat.subjectName}
                  </p>
                  {mat.description && (
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {mat.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <FileText className="w-3.5 h-3.5" />
                    <span>PDF / Resource</span>
                  </span>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={openingId === mat.id}
                      onClick={() => void handleOpenMaterial(mat)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>{openingId === mat.id ? 'Opening...' : 'Open / Download'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleOpenMaterial(mat)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1A2327] bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{pending ? 'Pending Approval' : `Unlock ₹${mat.priceInr}`}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Clean Resource Link Modal (avoids window.open inside iframe constraints) */}
      {linkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1A2327]">{linkModal.title}</h3>
            <p className="text-sm text-slate-600">
              Click the button below to open or download your study material in a new browser tab.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLinkModal(null)}
                className="px-4 py-2 text-xs font-medium bg-slate-100 rounded-lg"
              >
                Close
              </button>
              <a
                href={linkModal.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setLinkModal(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
              >
                <span>Open PDF / Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
