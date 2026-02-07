import React from 'react';
import { Handle, Position } from 'reactflow';
import { FileText, Sparkles, MessageSquare, CheckCircle } from 'lucide-react';

const getNodeIcon = (type) => {
  switch (type) {
    case 'textInput':
      return <FileText className="w-4 h-4" />;
    case 'promptTemplate':
      return <MessageSquare className="w-4 h-4" />;
    case 'llm':
      return <Sparkles className="w-4 h-4" />;
    case 'textOutput':
      return <CheckCircle className="w-4 h-4" />;
    default:
      return <FileText className="w-4 h-4" />;
  }
};

const getNodeLabel = (type) => {
  switch (type) {
    case 'textInput':
      return 'Text Input';
    case 'promptTemplate':
      return 'Prompt Template';
    case 'llm':
      return 'LLM';
    case 'textOutput':
      return 'Text Output';
    default:
      return type;
  }
};

const CustomNode = ({ data, id, type }) => {
  const color = data.color || '#6366f1';
  const showInput = type !== 'textInput';
  const showOutput = type !== 'textOutput';

  return (
    <div
      className="rounded-xl border border-white/10 bg-zinc-900/80 backdrop-blur-md shadow-xl transition-all hover:border-indigo-500/50 hover:shadow-indigo-500/20 w-64"
      data-testid={`node-${type}`}
    >
      {/* Input Handle */}
      {showInput && (
        <Handle
          type="target"
          position={Position.Left}
          className="w-3 h-3 rounded-full border-2 border-zinc-900"
          style={{ background: color }}
        />
      )}

      {/* Header */}
      <div
        className="px-4 py-3 border-b border-white/5 flex items-center gap-2 bg-white/5 rounded-t-xl"
        style={{ borderColor: `${color}20` }}
      >
        <div style={{ color }}>
          {getNodeIcon(type)}
        </div>
        <div className="text-sm font-semibold text-zinc-100 font-[Manrope]">
          {getNodeLabel(type)}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-2">
        {type === 'textInput' && (
          <div className="text-xs text-zinc-400 font-mono truncate">
            {data.text || 'No text'}
          </div>
        )}
        {type === 'promptTemplate' && (
          <div className="text-xs text-zinc-400 font-mono line-clamp-2">
            {data.template || 'No template'}
          </div>
        )}
        {type === 'llm' && (
          <div className="text-xs text-zinc-400">
            Model: <span className="text-indigo-400 font-mono">{data.model || 'gpt-4o'}</span>
          </div>
        )}
        {type === 'textOutput' && (
          <div className="text-xs text-zinc-500 italic">
            Output display
          </div>
        )}
      </div>

      {/* Output Handle */}
      {showOutput && (
        <Handle
          type="source"
          position={Position.Right}
          className="w-3 h-3 rounded-full border-2 border-zinc-900"
          style={{ background: color }}
        />
      )}
    </div>
  );
};

export default CustomNode;