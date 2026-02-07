import React from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const OutputPanel = ({ result, onClose }) => {
  const isSuccess = result.status === 'success';

  return (
    <div
      className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-[800px] z-10 backdrop-blur-xl bg-[#09090b]/50 border border-white/10 rounded-xl shadow-2xl"
      data-testid="output-panel"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isSuccess ? (
            <CheckCircle className="w-5 h-5 text-emerald-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-500" />
          )}
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 font-[Manrope]">
              Execution Results
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Status: <span className={isSuccess ? 'text-emerald-400' : 'text-red-400'}>{result.status}</span>
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          data-testid="output-panel-close"
          className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <ScrollArea className="h-64">
        <div className="p-6 space-y-4">
          {result.error && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
              <p className="text-sm text-red-300 font-mono">{result.error}</p>
            </div>
          )}

          {Object.entries(result.outputs).map(([nodeId, output]) => (
            <div key={nodeId} className="space-y-2" data-testid={`output-${nodeId}`}>
              <div className="flex items-center gap-2">
                <div className="text-xs text-zinc-500 font-mono">{nodeId}</div>
              </div>
              <div className="p-4 rounded-lg bg-zinc-900/60 border border-white/10">
                <pre className="text-sm text-zinc-300 font-mono whitespace-pre-wrap break-words">
                  {typeof output.output === 'string'
                    ? output.output
                    : JSON.stringify(output, null, 2)}
                </pre>
              </div>
            </div>
          ))}

          {Object.keys(result.outputs).length === 0 && !result.error && (
            <div className="text-center py-8 text-zinc-500">
              No outputs generated
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default OutputPanel;