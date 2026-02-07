import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const ConfigPanel = ({ node, onUpdate, onClose }) => {
  const [config, setConfig] = useState(node.data);

  useEffect(() => {
    setConfig(node.data);
  }, [node]);

  const handleChange = (field, value) => {
    const newConfig = { ...config, [field]: value };
    setConfig(newConfig);
    onUpdate(node.id, newConfig);
  };

  const renderFields = () => {
    switch (node.type) {
      case 'textInput':
        return (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-zinc-400 uppercase tracking-widest mb-2 block">
                Input Text
              </Label>
              <Textarea
                value={config.text || ''}
                onChange={(e) => handleChange('text', e.target.value)}
                data-testid="config-text-input"
                className="bg-black/20 border-white/10 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 text-sm rounded-md backdrop-blur-sm min-h-[120px] resize-none"
                placeholder="Enter your text here..."
              />
            </div>
          </div>
        );

      case 'promptTemplate':
        return (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-zinc-400 uppercase tracking-widest mb-2 block">
                Template
              </Label>
              <Textarea
                value={config.template || ''}
                onChange={(e) => handleChange('template', e.target.value)}
                data-testid="config-template-input"
                className="bg-black/20 border-white/10 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 text-sm rounded-md backdrop-blur-sm min-h-[120px] resize-none font-mono"
                placeholder="Use {{input}} for variables"
              />
            </div>
            <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <p className="text-xs text-indigo-300 leading-relaxed">
                Use <code className="bg-black/30 px-1 py-0.5 rounded">{'{{input}}'}</code> to reference connected inputs
              </p>
            </div>
          </div>
        );

      case 'llm':
        return (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-zinc-400 uppercase tracking-widest mb-2 block">
                Model
              </Label>
              <Input
                value={config.model || 'gpt-4o'}
                onChange={(e) => handleChange('model', e.target.value)}
                data-testid="config-model-input"
                className="bg-black/20 border-white/10 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 text-sm h-9 rounded-md backdrop-blur-sm"
                disabled
              />
            </div>
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs text-emerald-300 leading-relaxed">
                Using OpenAI GPT-4o with Emergent LLM Key
              </p>
            </div>
          </div>
        );

      case 'textOutput':
        return (
          <div className="p-4 rounded-lg bg-zinc-900/50 border border-white/10">
            <p className="text-sm text-zinc-400 leading-relaxed">
              This node displays the final output. Connect it to see results after execution.
            </p>
          </div>
        );

      default:
        return <div className="text-zinc-500">No configuration available</div>;
    }
  };

  return (
    <div
      className="absolute top-20 right-4 w-96 z-10 backdrop-blur-xl bg-[#09090b]/50 border border-white/10 rounded-xl shadow-2xl"
      data-testid="config-panel"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest">
            Node Configuration
          </h2>
          <p className="text-xs text-zinc-600 mt-1">{node.id}</p>
        </div>
        <button
          onClick={onClose}
          data-testid="config-panel-close"
          className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-6">
        {renderFields()}
      </div>
    </div>
  );
};

export default ConfigPanel;