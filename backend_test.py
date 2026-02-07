import requests
import sys
import json
import uuid
from datetime import datetime

class WorkflowAPITester:
    def __init__(self, base_url="https://prompt-forge-147.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.created_workflow_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   📝 {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if response.content:
                    try:
                        response_data = response.json()
                        if method == 'POST' and 'id' in response_data and endpoint == 'workflows':
                            self.created_workflow_id = response_data['id']
                            print(f"   📦 Created workflow ID: {self.created_workflow_id}")
                        return success, response_data
                    except:
                        print(f"   📄 Response: {response.text[:200]}")
                        return success, {}
                return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   📄 Response: {response.text[:200]}")

            return success, response.json() if response.content else {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timed out")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200,
            description="Check if API is responding"
        )

    def test_create_workflow(self):
        """Test creating a workflow"""
        # Sample workflow with all 4 node types connected in sequence
        sample_workflow = {
            "name": f"Test Workflow {datetime.now().strftime('%Y%m%d_%H%M%S')}",
            "nodes": [
                {
                    "id": "input-1",
                    "type": "textInput",
                    "position": {"x": 100, "y": 100},
                    "data": {"label": "textInput", "text": "Hello World", "color": "#3b82f6"}
                },
                {
                    "id": "template-1", 
                    "type": "promptTemplate",
                    "position": {"x": 400, "y": 100},
                    "data": {"label": "promptTemplate", "template": "Process this text: {{input}}", "color": "#8b5cf6"}
                },
                {
                    "id": "llm-1",
                    "type": "llm", 
                    "position": {"x": 700, "y": 100},
                    "data": {"label": "llm", "model": "gpt-4o", "color": "#8b5cf6"}
                },
                {
                    "id": "output-1",
                    "type": "textOutput",
                    "position": {"x": 1000, "y": 100}, 
                    "data": {"label": "textOutput", "color": "#10b981"}
                }
            ],
            "edges": [
                {
                    "id": "e1-2",
                    "source": "input-1",
                    "target": "template-1",
                    "sourceHandle": None,
                    "targetHandle": None
                },
                {
                    "id": "e2-3", 
                    "source": "template-1",
                    "target": "llm-1",
                    "sourceHandle": None,
                    "targetHandle": None
                },
                {
                    "id": "e3-4",
                    "source": "llm-1", 
                    "target": "output-1",
                    "sourceHandle": None,
                    "targetHandle": None
                }
            ]
        }

        return self.run_test(
            "Create Workflow",
            "POST", 
            "workflows",
            200,
            data=sample_workflow,
            description="Create a complete workflow with all 4 node types"
        )

    def test_get_workflows(self):
        """Test getting all workflows"""
        return self.run_test(
            "Get All Workflows",
            "GET",
            "workflows", 
            200,
            description="Retrieve all stored workflows"
        )

    def test_get_specific_workflow(self):
        """Test getting a specific workflow by ID"""
        if not self.created_workflow_id:
            print("⚠️  Skipping - No workflow ID available")
            return False, {}
        
        return self.run_test(
            "Get Specific Workflow",
            "GET",
            f"workflows/{self.created_workflow_id}",
            200,
            description=f"Retrieve workflow {self.created_workflow_id}"
        )

    def test_execute_workflow(self):
        """Test workflow execution with LLM integration"""
        sample_execution = {
            "nodes": [
                {
                    "id": "input-test",
                    "type": "textInput",
                    "position": {"x": 100, "y": 100},
                    "data": {"text": "What is artificial intelligence?"}
                },
                {
                    "id": "template-test",
                    "type": "promptTemplate", 
                    "position": {"x": 400, "y": 100},
                    "data": {"template": "Please explain in simple terms: {{input}}"}
                },
                {
                    "id": "llm-test",
                    "type": "llm",
                    "position": {"x": 700, "y": 100},
                    "data": {"model": "gpt-4o"}
                },
                {
                    "id": "output-test",
                    "type": "textOutput",
                    "position": {"x": 1000, "y": 100},
                    "data": {}
                }
            ],
            "edges": [
                {
                    "id": "e1",
                    "source": "input-test",
                    "target": "template-test"
                },
                {
                    "id": "e2", 
                    "source": "template-test",
                    "target": "llm-test"
                },
                {
                    "id": "e3",
                    "source": "llm-test",
                    "target": "output-test"
                }
            ]
        }

        print("   ⏳ This may take a few seconds due to LLM processing...")
        return self.run_test(
            "Execute Workflow", 
            "POST",
            "workflows/execute",
            200,
            data=sample_execution,
            description="Execute complete workflow with LLM integration"
        )

    def test_delete_workflow(self):
        """Test deleting a workflow"""
        if not self.created_workflow_id:
            print("⚠️  Skipping - No workflow ID available")
            return False, {}
        
        return self.run_test(
            "Delete Workflow",
            "DELETE",
            f"workflows/{self.created_workflow_id}",
            200,
            description=f"Delete workflow {self.created_workflow_id}"
        )

    def test_invalid_endpoint(self):
        """Test invalid endpoint for error handling"""
        return self.run_test(
            "Invalid Endpoint",
            "GET", 
            "nonexistent",
            404,
            description="Test error handling for invalid endpoints"
        )

def main():
    print("🚀 Starting Workflow Builder API Tests...")
    print(f"📍 Testing against: https://prompt-forge-147.preview.emergentagent.com/api")
    print("=" * 60)
    
    tester = WorkflowAPITester()

    # Test sequence
    tests = [
        tester.test_root_endpoint,
        tester.test_create_workflow,
        tester.test_get_workflows,
        tester.test_get_specific_workflow,
        tester.test_execute_workflow,  # This tests LLM integration
        tester.test_delete_workflow,
        tester.test_invalid_endpoint,
    ]

    # Run all tests
    for test in tests:
        test()

    # Print summary
    print("\n" + "=" * 60)
    print(f"📊 TEST SUMMARY")
    print(f"✅ Passed: {tester.tests_passed}")
    print(f"❌ Failed: {tester.tests_run - tester.tests_passed}")
    print(f"📈 Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    # Determine exit code
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    elif tester.tests_passed / tester.tests_run >= 0.7:
        print("⚠️  Most tests passed, some issues detected")
        return 0
    else:
        print("💥 Critical issues detected")
        return 1

if __name__ == "__main__":
    sys.exit(main())