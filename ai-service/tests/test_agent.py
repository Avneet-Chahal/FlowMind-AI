import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import httpx
from langchain_core.messages import AIMessage, ToolMessage
from pydantic import ValidationError

from app.core.config import get_settings
from app.models.schemas import AgentExecutionRequest
from app.services.agent import AgentConfigurationError, execute_agent
from app.services.rag.pipeline import NO_CONTEXT_ANSWER, index_document
from tests.test_rag_pipeline import KeywordEmbeddings


class FakeAgentModel:
    def __init__(
        self,
        tool_call: dict[str, object] | None = None,
        final_answer: str = "A direct answer.",
    ) -> None:
        self.tool_call = tool_call
        self.final_answer = final_answer
        self.calls = 0
        self.tool_names: set[str] = set()
        self.last_tool_result = ""

    def bind_tools(self, tools: list[object]) -> "FakeAgentModel":
        self.tool_names = {getattr(item, "name", "") for item in tools}
        return self

    def invoke(self, messages: list[object]) -> AIMessage:
        self.calls += 1
        tool_messages = [
            item for item in messages if isinstance(item, ToolMessage)
        ]
        if tool_messages:
            self.last_tool_result = str(tool_messages[-1].content)
            return AIMessage(content=self.final_answer)
        if self.tool_call:
            return AIMessage(
                content="",
                tool_calls=[
                    {
                        "name": self.tool_call["name"],
                        "args": self.tool_call["args"],
                        "id": "test-tool-call",
                        "type": "tool_call",
                    }
                ],
            )
        return AIMessage(content=self.final_answer)


class AgentExecutionTests(unittest.TestCase):
    def _run_in_indexed_store(
        self,
        *,
        model: FakeAgentModel,
        user_id: str = "user-a",
        tool_name: str = "knowledge_search",
    ):
        with TemporaryDirectory() as directory:
            settings = get_settings().model_copy(
                update={
                    "chroma_persist_dir": Path(directory),
                    "retrieval_score_threshold": 0.0,
                }
            )
            with (
                patch("app.services.rag.pipeline.get_settings", return_value=settings),
                patch(
                    "app.services.rag.pipeline.create_embeddings",
                    return_value=KeywordEmbeddings(),
                ),
                patch(
                    "app.services.rag.pipeline._persist_directory",
                    return_value=Path(directory),
                ),
            ):
                index_document(
                    user_id="user-a",
                    knowledge_base_id="project",
                    filename="energy.txt",
                    content=(
                        b"Solar panels convert sunlight into electricity. "
                        b"They provide renewable solar energy."
                    ),
                )
                with patch(
                    "app.services.agent.create_chat_model",
                    return_value=model,
                ), patch(
                    "app.services.agent.answer_with_context",
                    return_value=(
                        "Solar panels convert sunlight into electricity [1]."
                    ),
                ):
                    return execute_agent(
                        message="How do solar panels work?",
                        agent_id="flowmind-agent",
                        agent_name="FlowMind Agent",
                        instructions=None,
                        session_id="session-1",
                        user_id=user_id,
                        authorization="Bearer test-token",
                        knowledge_base_id="project",
                        enabled_tools=[tool_name],
                        history=[],
                        temperature=None,
                        max_tokens=None,
                    )

    def test_graph_executes_real_scoped_search_and_returns_citations(self) -> None:
        model = FakeAgentModel(
            tool_call={
                "name": "knowledge_search",
                "args": {"query": "solar panels sunlight"},
            },
            final_answer="The documents say solar panels use sunlight [1].",
        )

        result = self._run_in_indexed_store(model=model)

        self.assertIn("solar panels", result.answer)
        self.assertEqual(result.sources[0].document_name, "energy.txt")
        self.assertEqual(
            result.tools_executed,
            [{"name": "knowledge_search", "query": "solar panels sunlight"}],
        )
        self.assertEqual(model.tool_names, {"knowledge_search"})
        self.assertIn("Solar panels convert sunlight", model.last_tool_result)
        self.assertEqual(
            [step.node for step in result.execution_steps],
            ["reasoning", "tool", "reasoning", "final"],
        )

    def test_graph_does_not_retrieve_another_users_documents(self) -> None:
        model = FakeAgentModel(
            tool_call={
                "name": "knowledge_search",
                "args": {"query": "solar panels sunlight"},
            }
        )

        result = self._run_in_indexed_store(model=model, user_id="user-b")

        self.assertEqual(result.answer, NO_CONTEXT_ANSWER)
        self.assertEqual(result.sources, [])
        self.assertEqual(result.tools_executed[0]["name"], "knowledge_search")
        self.assertEqual(model.calls, 1)

    def test_document_analysis_reuses_retrieval_and_returns_grounded_sources(self) -> None:
        model = FakeAgentModel(
            tool_call={
                "name": "document_analysis",
                "args": {
                    "task": "summarize",
                    "query": "Summarize solar panel operation",
                },
            },
            final_answer="Solar panels convert sunlight into electricity [1].",
        )

        result = self._run_in_indexed_store(
            model=model,
            tool_name="document_analysis",
        )

        self.assertEqual(result.sources[0].document_name, "energy.txt")
        self.assertEqual(result.tools_executed[0]["name"], "document_analysis")
        self.assertIn("Solar panels convert sunlight", model.last_tool_result)

    def test_direct_answer_does_not_invoke_tools_and_tracks_graph_steps(self) -> None:
        model = FakeAgentModel(final_answer="A general answer.")
        with patch("app.services.agent.create_chat_model", return_value=model):
            result = execute_agent(
                message="What is a workflow?",
                agent_id="flowmind-agent",
                agent_name="FlowMind Agent",
                instructions=None,
                session_id=None,
                user_id="user-a",
                authorization="Bearer test-token",
                knowledge_base_id=None,
                enabled_tools=[],
            )

        self.assertEqual(result.answer, "A general answer.")
        self.assertEqual(result.tools_executed, [])
        self.assertEqual([step.node for step in result.execution_steps], ["reasoning", "final"])
        self.assertEqual(model.calls, 1)

    def test_workflow_information_forwards_auth_and_omits_workflow_definition(self) -> None:
        model = FakeAgentModel(
            tool_call={
                "name": "workflow_information",
                "args": {"query": "List my workflows"},
            },
            final_answer="You have one draft workflow.",
        )
        response_body = {
            "data": [
                {
                    "id": "workflow-1",
                    "name": "Daily report",
                    "description": "Builds a daily report",
                    "status": "draft",
                    "triggerType": "schedule",
                    "createdAt": "2026-01-01T00:00:00",
                    "updatedAt": "2026-01-01T00:00:00",
                    "workflowDefinition": "sensitive configuration",
                }
            ]
        }

        def handle_request(request: httpx.Request) -> httpx.Response:
            self.assertEqual(
                request.headers["Authorization"],
                "Bearer signed-backend-token",
            )
            self.assertEqual(request.url.path, "/api/workflows")
            return httpx.Response(200, json=response_body)

        real_client = httpx.Client
        transport = httpx.MockTransport(handle_request)
        settings = get_settings().model_copy(
            update={"backend_service_url": "http://backend.test/api"}
        )

        def make_client(*, timeout: float) -> httpx.Client:
            return real_client(transport=transport, timeout=timeout)

        with (
            patch("app.services.agent.get_settings", return_value=settings),
            patch("app.services.agent.httpx.Client", side_effect=make_client),
            patch("app.services.agent.create_chat_model", return_value=model),
        ):
            result = execute_agent(
                message="List my workflows",
                agent_id="flowmind-agent",
                agent_name="FlowMind Agent",
                instructions=None,
                session_id=None,
                user_id="user-a",
                authorization="Bearer signed-backend-token",
                knowledge_base_id=None,
                enabled_tools=["workflow_information"],
            )

        self.assertEqual(
            result.tools_executed,
            [{"name": "workflow_information", "query": "List my workflows"}],
        )
        self.assertIn("Daily report", model.last_tool_result)
        self.assertNotIn("sensitive configuration", model.last_tool_result)

    def test_knowledge_tools_require_a_knowledge_base_id(self) -> None:
        with patch("app.services.agent.create_chat_model") as create_model:
            with self.assertRaises(AgentConfigurationError):
                execute_agent(
                    message="Search my documents",
                    agent_id="flowmind-agent",
                    agent_name="FlowMind Agent",
                    instructions=None,
                    session_id=None,
                    user_id="user-a",
                    authorization="Bearer test-token",
                    knowledge_base_id=None,
                    enabled_tools=["knowledge_search"],
                )
        create_model.assert_not_called()

    def test_request_rejects_unsupported_or_mutating_tools(self) -> None:
        with self.assertRaises(ValidationError):
            AgentExecutionRequest(
                message="Execute my workflow",
                enabled_tools=["workflow_execution"],
            )
