import { BookOpen, Clock, FileCheck2, Languages, Scale } from 'lucide-react';
import { ICAR_EXAM_OVERVIEW, ICAR_PRELIMS_SYLLABUS } from '../data/syllabus';
import { SubjectCode } from '../types';

interface SyllabusViewProps {
  onStartSubjectTest: (subject: SubjectCode | 'ALL') => void;
}

export function SyllabusView({ onStartSubjectTest }: SyllabusViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Header & Pattern Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
            Official ASRB Examination Blueprint
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#1A2327] text-balance">
            {ICAR_EXAM_OVERVIEW.examName}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            {ICAR_EXAM_OVERVIEW.examNameHi}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileCheck2 className="w-4 h-4 text-[#2E7D20]" />
              <span>Total Questions &amp; Marks</span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-[#1A2327] font-mono tabular-nums">
              100 Qs / 100 Marks
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="w-4 h-4 text-[#2E7D20]" />
              <span>Duration</span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-[#1A2327] font-mono tabular-nums">
              60 Minutes
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Scale className="w-4 h-4 text-amber-600" />
              <span>Negative Marking</span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-[#1A2327] font-mono tabular-nums">
              -0.25 per Wrong
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Languages className="w-4 h-4 text-[#2E7D20]" />
              <span>Question Medium</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#1A2327]">
              English &amp; Hindi (Bilingual)
            </p>
          </div>
        </div>

        {/* Marks Distribution Table */}
        <div className="mt-6 overflow-x-auto border border-slate-200 rounded-lg">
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
              {ICAR_PRELIMS_SYLLABUS.map((sec) => (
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
                      onClick={() => onStartSubjectTest(sec.code)}
                      className="text-xs font-semibold text-[#2E7D20] hover:underline whitespace-nowrap"
                    >
                      Attempt Section →
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold text-[#1A2327]">
                <td className="py-3 px-4" colSpan={2}>
                  Total Preliminary Exam (Qualifying Screening Paper)
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">100</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">100</td>
                <td className="py-3 px-4">60 Minutes</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onStartSubjectTest('ALL')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-md whitespace-nowrap"
                  >
                    Full Mock Test
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed 4-Subject Syllabus Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ICAR_PRELIMS_SYLLABUS.map((sec) => (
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
              <span className="text-xs text-slate-500">Free sectional practice available</span>
              <button
                type="button"
                onClick={() => onStartSubjectTest(sec.code)}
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
