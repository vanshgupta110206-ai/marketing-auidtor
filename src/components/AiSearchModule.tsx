import { useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import type { AuditReport } from '../shared/types';
import { ScoreRing } from './ScoreRing';
import { DataSourceText, StatusLabel } from './StatusText';

interface AiSearchModuleProps {
  report: AuditReport;
}

export function AiSearchModule({ report }: AiSearchModuleProps) {
  const { aiSearch } = report;
  const [copiedSchema, setCopiedSchema] = useState(false);

  const handleCopySchema = async () => {
    try {
      await navigator.clipboard.writeText(aiSearch.suggestedSchemaJsonLd);
    } catch {
      const el = document.createElement('textarea');
      el.value = aiSearch.suggestedSchemaJsonLd;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 1800);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          AI Search Optimisation (GEO + AEO)
        </h1>
        <p className="mt-1 text-sm text-[#C6B5D6]">
          Structural readiness for Google AI Overviews, ChatGPT search, and modern answer engines.
        </p>
      </div>

      {/* Honesty notice */}
      <div className="rounded-xl bg-[#1A1321] border border-[#F6E8FF]/15 p-4 flex items-start gap-3 text-xs text-[#D8C9E6]">
        <Info className="w-4 h-4 text-[#D8B4FE] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">{aiSearch.dataSourceNotice}</p>
      </div>

      {/* Score & 11 Evaluation Dimensions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4">
          <ScoreRing
            score={aiSearch.readinessScore}
            label="AI Search Readiness Score"
            size={156}
            strokeWidth={11}
            primary
            subtitle="Structural & content signals"
          />
        </div>

        <div className="lg:col-span-8 glass-panel rounded-2xl divide-y divide-white/10">
          {aiSearch.dimensions.map((dim) => (
            <div
              key={dim.id}
              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h2 className="text-sm font-semibold text-white">{dim.name}</h2>
                  <span className="text-xs text-[#8E7CA0]" aria-hidden="true">·</span>
                  <DataSourceText source={dim.dataSource} />
                </div>
                <p className="mt-1 text-xs text-[#C6B5D6] leading-relaxed">{dim.summary}</p>
              </div>
              <StatusLabel status={dim.status} />
            </div>
          ))}
        </div>
      </div>

      {/* GEO & AEO Recommendations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">GEO Recommendations</h2>
          <p className="text-xs text-[#A996BA] mb-4">
            Generative Engine Optimisation — citation and synthesis readiness
          </p>
          <ul className="space-y-3 text-sm text-[#DDD0EA]">
            {aiSearch.geoRecommendations.map((rec, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs text-[#D8B4FE] pt-0.5 tabular-nums shrink-0">
                  0{i + 1}.
                </span>
                <span className="leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">AEO Recommendations</h2>
          <p className="text-xs text-[#A996BA] mb-4">
            Answer Engine Optimisation — direct concise question answering
          </p>
          <ul className="space-y-3 text-sm text-[#DDD0EA]">
            {aiSearch.aeoRecommendations.map((rec, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs text-[#D8B4FE] pt-0.5 tabular-nums shrink-0">
                  0{i + 1}.
                </span>
                <span className="leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ Suggestions */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">FAQ Content Suggestions</h2>
        <div className="divide-y divide-white/10">
          {aiSearch.faqSuggestions.map((faq, i) => (
            <div key={i} className="py-4 first:pt-1 last:pb-1">
              <h3 className="text-sm font-semibold text-white">{faq.question}</h3>
              <p className="mt-1.5 text-sm text-[#C8B8D8] leading-relaxed">
                {faq.suggestedAnswerOutline}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Entity & Restructuring */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-3">
            Entity Optimisation Recommendations
          </h2>
          <ul className="space-y-2.5 text-sm text-[#DDD0EA]">
            {aiSearch.entityRecommendations.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-3">
            Content Restructuring Suggestions
          </h2>
          <ul className="space-y-2.5 text-sm text-[#DDD0EA]">
            {aiSearch.contentRestructuring.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Suggested Schema Markup */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Suggested Schema Markup (JSON-LD)</h2>
            <p className="text-xs text-[#A996BA] mt-0.5">
              Customize fields accurately before deploying to your website&apos;s &lt;head&gt; tag.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySchema}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4B084A] hover:bg-[#5E115D] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedSchema ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                Copied JSON-LD
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Schema Snippet
              </>
            )}
          </button>
        </div>
        <pre className="rounded-xl bg-[#0D0812] border border-white/10 p-4 text-xs font-mono text-[#E9D5FF] overflow-x-auto leading-relaxed">
          <code>{aiSearch.suggestedSchemaJsonLd}</code>
        </pre>
      </section>
    </div>
  );
}
