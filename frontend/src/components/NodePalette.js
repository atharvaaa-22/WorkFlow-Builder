import React from 'react';
import { FileText, MessageSquare, Sparkles, CheckCircle } from 'lucide-react';

const nodeDefinitions = [
  { type: 'textInput', label: 'Text Input', icon: FileText, color: '#3b82f6', description: 'Static text input' },
  { type: 'promptTemplate', label: 'Prompt Template', icon: MessageSquare, color: '#8b5cf6', description: 'Template with variables' },
  { type: 'llm', label: 'LLM', icon: Sparkles, color: '#8b5cf6', description: 'OpenAI GPT-4o' },
  { type: 'textOutput', label: 'Text Output', icon: CheckCircle, color: '#10b981', description: 'Display output' },
];

const NodePalette = () => {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      className="absolute top-20 left-4 w-72 z-10 backdrop-blur-xl bg-[#09090b]/50 border border-white/10 rounded-xl p-4 shadow-2xl"
      data-testid="node-palette"
    >
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest">
          Node Palette
        </h2>
      </div>

      <div className="space-y-2">
        {nodeDefinitions.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.type}
              draggable
              onDragStart={(e) => onDragStart(e, node.type)}
              data-testid={`palette-node-${node.type}`}
              className="p-3 rounded-lg bg-zinc-900/60 border border-white/10 hover:border-indigo-500/50 hover:bg-zinc-800/80 cursor-grab active:cursor-grabbing transition-all group"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center transition-all"
                  style={{ backgroundColor: `${node.color}20` }}
                >
                  <Icon className="w-5 h-5" style={{ color: node.color }} />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-zinc-100 font-[Manrope]">
                    {node.label}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {node.description}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
        <p className="text-xs text-indigo-300 leading-relaxed">
          Drag and drop nodes onto the canvas to build your workflow
        </p>
      </div>
    </div>
  );
};

export default NodePalette;