import React, { useState, useCallback, useRef } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  BackgroundVariant,
} from 'reactflow';
import 'reactflow/dist/style.css';
import axios from 'axios';
import { Play, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import CustomNode from '@/components/nodes/CustomNode';
import NodePalette from '@/components/NodePalette';
import ConfigPanel from '@/components/ConfigPanel';
import OutputPanel from '@/components/OutputPanel';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const nodeTypes = {
  textInput: CustomNode,
  promptTemplate: CustomNode,
  llm: CustomNode,
  textOutput: CustomNode,
};

const WorkflowCanvas = () => {
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [executionResult, setExecutionResult] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: getDefaultNodeData(type),
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes]
  );

  const getDefaultNodeData = (type) => {
    const baseData = { label: type };
    
    switch (type) {
      case 'textInput':
        return { ...baseData, text: 'Enter your text here', color: '#3b82f6' };
      case 'promptTemplate':
        return { ...baseData, template: 'Your template with {{input}} here', color: '#8b5cf6' };
      case 'llm':
        return { ...baseData, model: 'gpt-4o', color: '#8b5cf6' };
      case 'textOutput':
        return { ...baseData, color: '#10b981' };
      default:
        return baseData;
    }
  };

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data: { ...node.data, ...newData } };
        }
        return node;
      })
    );
  };

  const handleExecute = async () => {
    if (nodes.length === 0) {
      toast.error('No nodes to execute');
      return;
    }

    setIsExecuting(true);
    setExecutionResult(null);

    try {
      const response = await axios.post(`${API}/workflows/execute`, {
        nodes,
        edges,
      });

      setExecutionResult(response.data);
      
      if (response.data.status === 'success') {
        toast.success('Workflow executed successfully');
      } else {
        toast.error('Workflow execution failed');
      }
    } catch (error) {
      console.error('Execution error:', error);
      toast.error('Failed to execute workflow');
      setExecutionResult({
        status: 'error',
        outputs: {},
        error: error.response?.data?.detail || error.message,
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSave = async () => {
    try {
      await axios.post(`${API}/workflows`, {
        name: `Workflow ${new Date().toLocaleString()}`,
        nodes,
        edges,
      });
      toast.success('Workflow saved successfully');
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save workflow');
    }
  };

  return (
    <div className="w-full h-screen bg-[#030712] relative" data-testid="workflow-canvas">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 h-16 z-10 border-b border-white/10 bg-[#09090b]/30 backdrop-blur-md flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-indigo-500" />
          <h1 className="text-xl font-bold font-[Manrope] tracking-tight text-zinc-100">
            Workflow Builder
          </h1>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            data-testid="save-workflow-btn"
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-400 hover:text-white text-sm font-medium transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
          <button
            onClick={handleExecute}
            disabled={isExecuting}
            data-testid="execute-workflow-btn"
            className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-all shadow-[0_0_15px_rgba(99,102,241,0.3)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            {isExecuting ? 'Executing...' : 'Run Workflow'}
          </button>
        </div>
      </div>

      {/* Node Palette */}
      <NodePalette />

      {/* React Flow Canvas */}
      <div ref={reactFlowWrapper} className="w-full h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={nodeTypes}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={16}
            size={1}
            color="#3f3f46"
            className="opacity-50"
          />
          <Controls className="bg-zinc-900/80 border-white/10" />
          <MiniMap
            className="bg-zinc-900/80 border border-white/10"
            nodeColor={(node) => node.data.color || '#6366f1'}
          />
        </ReactFlow>
      </div>

      {/* Config Panel */}
      {selectedNode && (
        <ConfigPanel
          node={selectedNode}
          onUpdate={updateNodeData}
          onClose={() => setSelectedNode(null)}
        />
      )}

      {/* Output Panel */}
      {executionResult && (
        <OutputPanel
          result={executionResult}
          onClose={() => setExecutionResult(null)}
        />
      )}
    </div>
  );
};

export default WorkflowCanvas;