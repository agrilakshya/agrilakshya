import { BookOpen, Clock, FileCheck2, Languages, Scale } from 'lucide-react';
import { useState } from 'react';
import { ALL_EXAM_BLUEPRINTS } from '../data/syllabus';
import { SubjectCode } from '../types';

interface SyllabusViewProps {
  onStartSubjectTest: (subject: SubjectCode | 'ALL', examId?: string) => void;
}

export function SyllabusView({ onStartSubjectTest }: SyllabusViewProps) {
  const [selectedExamId, setSelectedExamId] = useState<string>(ALL_EXAM_BLUEPRINTS[0].id);

  const blueprint =
    ALL_EXAM_BLUEPRINTS.find((b) => b.id === selectedExamId) || ALL_EXAM_BLUEPRINTS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Multi-Exam Selector Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
              Official Multi-Exam Pattern &amp; Syllabus
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1A2327] text-balance">
              {blueprint.examName}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-600">{blueprint.examNameHi}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium self-start">
            {ALL_EXAM_BLUEPRINTS.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExamId(ex.id)}
                className={`px-3.5 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedExamId === ex.id
                    ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#1A2327]'
                }`}
              >
                {ex.examTitle}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileCheck2 className="w-4 h-4 text-[#2E7D20]" />
              <span>Exam Pattern</span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-[#1A2327] font-mono tabular-nums">
              {blueprint.totalQuestionsLabel}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="w-4 h-4 text-[#2E7D20]" />
              <span>Duration</span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-[#1A2327] font-mono tabular-nums">
              {blueprint.durationLabel}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Scale className="w-4 h-4 text-amber-600" />
              <span>Negative Marking</span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-[#1A2327] font-mono tabular-nums">
              {blueprint.negativeLabel}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Languages className="w-4 h-4 text-[#2E7D20]" />
              <span>Exam Medium</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#1A2327]">
              {blueprint.mediumLabel}
            </p>
          </div>
        </div>

        {/* Marks Distribution Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 font-semibold">Section</th>
                <th className="py-3 px-4 font-semibold">Subject (विषय)</th>
                <th className="py-3 px-4 font-semibold text-right">Questions</th>
                <th className="py-3 px-4 font-semibold text-right">Max Marks</th>
                <th className="py-3 px-4 font-semibold">Medium</th>
                <th className="py-3 px-4 font-semibold text-right">Practice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {blueprint.sections.map((sec) => (
                <tr key={sec.code} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                    0{sec.sectionNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#1A2327]">{sec.titleEn}</div>
                    <div className="text-xs text-slate-500">{sec.titleHi}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {sec.questions}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {sec.marks}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{sec.medium}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onStartSubjectTest(sec.code, blueprint.id)}
                      className="text-xs font-semibold text-[#2E7D20] hover:underline whitespace-nowrap"
                    >
                      Attempt Section →
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold text-[#1A2327]">
                <td className="py-3 px-4" colSpan={2}>
                  {blueprint.mode}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums" colSpan={2}>
                  {blueprint.totalQuestionsLabel}
                </td>
                <td className="py-3 px-4">{blueprint.durationLabel}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onStartSubjectTest('ALL', blueprint.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-md whitespace-nowrap"
                  >
                    Open Mock Tests
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Subject Syllabus Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {blueprint.sections.map((sec) => (
          <article
            key={sec.code}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                <span>
                  Section 0{sec.sectionNumber} · {sec.questions} Questions · {sec.marks} Marks
                </span>
                <span>{sec.medium}</span>
              </div>

              <h2 className="mt-2 text-xl font-bold text-[#1A2327]">
                {sec.titleEn}{' '}
                <span className="text-base font-medium text-slate-500">({sec.titleHi})</span>
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{sec.summaryEn}</p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{sec.summaryHi}</p>

              <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                {sec.topics.map((topic, i) => (
                  <li key={i} className="text-sm">
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#2E7D20] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-[#1A2327]">{topic.en}</p>
                        <p className="text-xs text-slate-500">{topic.hi}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">{blueprint.examTitle}</span>
              <button
                type="button"
                onClick={() => onStartSubjectTest(sec.code, blueprint.id)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Practice {sec.titleEn}
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
