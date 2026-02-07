from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Any, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ===== DATA MODELS =====

class NodeData(BaseModel):
    id: str
    type: str
    position: Dict[str, float]
    data: Dict[str, Any]

class EdgeData(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None

class Workflow(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    nodes: List[NodeData]
    edges: List[EdgeData]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WorkflowCreate(BaseModel):
    name: str
    nodes: List[NodeData]
    edges: List[EdgeData]

class ExecuteWorkflowRequest(BaseModel):
    nodes: List[NodeData]
    edges: List[EdgeData]

class ExecutionResult(BaseModel):
    status: str
    outputs: Dict[str, Any]
    error: Optional[str] = None

# ===== EXECUTION ENGINE =====

class WorkflowExecutor:
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY', '')
    
    async def execute(self, nodes: List[NodeData], edges: List[EdgeData]) -> ExecutionResult:
        try:
            # Build execution order (topological sort)
            node_outputs = {}
            node_map = {node.id: node for node in nodes}
            edge_map = {}
            
            # Build adjacency for inputs
            for edge in edges:
                if edge.target not in edge_map:
                    edge_map[edge.target] = []
                edge_map[edge.target].append(edge)
            
            # Execute nodes in order
            executed = set()
            
            async def execute_node(node_id: str):
                if node_id in executed:
                    return
                
                node = node_map[node_id]
                
                # Get inputs from connected nodes
                inputs = {}
                if node_id in edge_map:
                    for edge in edge_map[node_id]:
                        if edge.source in node_outputs:
                            inputs[edge.sourceHandle or 'input'] = node_outputs[edge.source]
                
                # Execute based on type
                if node.type == 'textInput':
                    output = await self.execute_text_input(node, inputs)
                elif node.type == 'promptTemplate':
                    output = await self.execute_prompt_template(node, inputs)
                elif node.type == 'llm':
                    output = await self.execute_llm(node, inputs)
                elif node.type == 'textOutput':
                    output = await self.execute_text_output(node, inputs)
                else:
                    output = {"error": f"Unknown node type: {node.type}"}
                
                node_outputs[node_id] = output
                executed.add(node_id)
            
            # Find nodes with no dependencies and execute in sequence
            for node in nodes:
                await execute_node(node.id)
            
            return ExecutionResult(status="success", outputs=node_outputs)
        
        except Exception as e:
            logging.error(f"Execution error: {str(e)}")
            return ExecutionResult(status="error", outputs={}, error=str(e))
    
    async def execute_text_input(self, node: NodeData, inputs: Dict) -> Dict[str, Any]:
        text = node.data.get('text', '')
        return {"output": text}
    
    async def execute_prompt_template(self, node: NodeData, inputs: Dict) -> Dict[str, Any]:
        template = node.data.get('template', '')
        
        # Simple variable replacement - replace {{input}} with first input value
        result = template
        if inputs:
            # Get first input value
            first_input = next(iter(inputs.values()))
            if isinstance(first_input, dict) and 'output' in first_input:
                result = result.replace("{{input}}", str(first_input['output']))
        
        return {"output": result}
    
    async def execute_llm(self, node: NodeData, inputs: Dict) -> Dict[str, Any]:
        # Get prompt from inputs
        prompt = ""
        for key, value in inputs.items():
            if isinstance(value, dict) and 'output' in value:
                prompt = value['output']
                break
        
        if not prompt:
            return {"output": "No input provided"}
        
        try:
            # Initialize LLM chat
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"workflow-{uuid.uuid4()}",
                system_message="You are a helpful AI assistant."
            ).with_model("openai", "gpt-4o")
            
            # Send message
            user_message = UserMessage(text=prompt)
            response = await chat.send_message(user_message)
            
            return {"output": response}
        
        except Exception as e:
            logging.error(f"LLM execution error: {str(e)}")
            return {"output": f"Error: {str(e)}"}
    
    async def execute_text_output(self, node: NodeData, inputs: Dict) -> Dict[str, Any]:
        # Pass through the input
        for key, value in inputs.items():
            if isinstance(value, dict) and 'output' in value:
                return {"output": value['output']}
        
        return {"output": "No input"}

# ===== API ENDPOINTS =====

@api_router.get("/")
async def root():
    return {"message": "Workflow Builder API"}

@api_router.post("/workflows", response_model=Workflow)
async def create_workflow(workflow: WorkflowCreate):
    workflow_obj = Workflow(**workflow.model_dump())
    
    # Convert to dict and serialize datetime
    doc = workflow_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.workflows.insert_one(doc)
    return workflow_obj

@api_router.get("/workflows", response_model=List[Workflow])
async def get_workflows():
    workflows = await db.workflows.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings back to datetime
    for wf in workflows:
        if isinstance(wf.get('created_at'), str):
            wf['created_at'] = datetime.fromisoformat(wf['created_at'])
        if isinstance(wf.get('updated_at'), str):
            wf['updated_at'] = datetime.fromisoformat(wf['updated_at'])
    
    return workflows

@api_router.get("/workflows/{workflow_id}", response_model=Workflow)
async def get_workflow(workflow_id: str):
    workflow = await db.workflows.find_one({"id": workflow_id}, {"_id": 0})
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    # Convert ISO strings
    if isinstance(workflow.get('created_at'), str):
        workflow['created_at'] = datetime.fromisoformat(workflow['created_at'])
    if isinstance(workflow.get('updated_at'), str):
        workflow['updated_at'] = datetime.fromisoformat(workflow['updated_at'])
    
    return workflow

@api_router.delete("/workflows/{workflow_id}")
async def delete_workflow(workflow_id: str):
    result = await db.workflows.delete_one({"id": workflow_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    return {"message": "Workflow deleted"}

@api_router.post("/workflows/execute", response_model=ExecutionResult)
async def execute_workflow(request: ExecuteWorkflowRequest):
    executor = WorkflowExecutor()
    result = await executor.execute(request.nodes, request.edges)
    return result

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()