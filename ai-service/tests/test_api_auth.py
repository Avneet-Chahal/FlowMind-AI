import unittest
from unittest.mock import AsyncMock, Mock, patch

from fastapi.testclient import TestClient
from google.genai.errors import ClientError, ServerError
from google.genai.types import HttpOptions
import httpx
from langchain_core.messages import AIMessage
from langchain_google_genai.chat_models import GoogleRateLimitError
from langchain_google_genai._common import GoogleGenerativeAIError

from app.api.dependencies import require_current_user
from app.main import app
from app.services.agent import WorkflowInformationError
from app.services.gemini import AIConfigurationError, GEMINI_QUOTA_ERROR_MESSAGE


class DirectAgentModel:
    def invoke(self, messages: list[object]) -> AIMessage:
        return AIMessage(content="Authenticated agent response.")


class WorkflowToolCallingModel:
    def bind_tools(self, tools: list[object]) -> "WorkflowToolCallingModel":
        return self

    def invoke(self, messages: list[object]) -> AIMessage:
        return AIMessage(
            content="",
            tool_calls=[
                {
                    "name": "workflow_information",
                    "args": {"query": "List my workflows"},
                    "id": "workflow-call",
                    "type": "tool_call",
                }
            ],
        )


class AIAuthRouteTests(unittest.TestCase):
    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_protected_rag_route_rejects_requests_without_bearer_token(self) -> None:
        response = TestClient(app).get(
            "/ai/rag/documents",
            params={"knowledge_base_id": "workspace"},
        )
        self.assertEqual(response.status_code, 401)

    def test_agent_route_rejects_requests_without_bearer_token(self) -> None:
        response = TestClient(app).post(
            "/ai/agents/execute",
            json={"message": "What is a workflow?", "enabled_tools": []},
        )

        self.assertEqual(response.status_code, 401)

    def test_swagger_declares_bearer_security_for_rag_routes(self) -> None:
        schema = app.openapi()

        self.assertIn("BackendJWT", schema["components"]["securitySchemes"])
        operation = schema["paths"]["/ai/rag/documents"]["post"]
        self.assertEqual(operation["security"], [{"BackendJWT": []}])
        self.assertFalse(
            any(
                parameter.get("name", "").lower() == "authorization"
                for parameter in operation.get("parameters", [])
            )
        )

    def test_swagger_declares_bearer_security_for_agent_route(self) -> None:
        operation = app.openapi()["paths"]["/ai/agents/execute"]["post"]

        self.assertEqual(operation["security"], [{"BackendJWT": []}])

    def test_authenticated_agent_request_returns_graph_execution_steps(self) -> None:
        app.dependency_overrides.clear()
        client = AsyncMock()
        client.__aenter__.return_value = client
        client.__aexit__.return_value = False
        client.get.return_value = httpx.Response(
            200,
            json={"data": {"id": "test-user"}},
        )
        with (
            patch("app.api.dependencies.httpx.AsyncClient", return_value=client),
            patch(
                "app.services.agent.create_chat_model",
                return_value=DirectAgentModel(),
            ),
        ):
            response = TestClient(app).post(
                "/ai/agents/execute",
                json={
                    "message": "What is a workflow?",
                    "enabled_tools": [],
                },
                headers={"Authorization": "Bearer signed-token"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["answer"], "Authenticated agent response.")
        self.assertEqual(
            [step["node"] for step in body["execution_steps"]],
            ["reasoning", "final"],
        )
        self.assertNotIn("signed-token", response.text)
        client.get.assert_awaited_once_with(
            "http://localhost:8080/api/auth/me",
            headers={"Authorization": "Bearer signed-token"},
        )

    def test_agent_maps_workflow_service_timeout_to_503(self) -> None:
        app.dependency_overrides.clear()
        client = AsyncMock()
        client.__aenter__.return_value = client
        client.__aexit__.return_value = False
        client.get.return_value = httpx.Response(
            200,
            json={"data": {"id": "test-user"}},
        )
        with (
            patch("app.api.dependencies.httpx.AsyncClient", return_value=client),
            patch(
                "app.services.agent.create_chat_model",
                return_value=WorkflowToolCallingModel(),
            ),
            patch(
                "app.services.agent.fetch_user_workflows",
                side_effect=WorkflowInformationError(
                    503, "The workflow service timed out"
                ),
            ),
        ):
            response = TestClient(app).post(
                "/ai/agents/execute",
                json={
                    "message": "List my workflows",
                    "enabled_tools": ["workflow_information"],
                },
                headers={"Authorization": "Bearer signed-token"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], "The workflow service timed out")

    def test_bearer_header_is_forwarded_to_backend_with_canonical_scheme(self) -> None:
        app.dependency_overrides.clear()
        client = AsyncMock()
        client.__aenter__.return_value = client
        client.__aexit__.return_value = False
        client.get.return_value = httpx.Response(
            200,
            json={"data": {"id": "test-user"}},
        )
        with (
            patch("app.api.dependencies.httpx.AsyncClient", return_value=client) as factory,
            patch("app.api.routes.rag.list_document_summaries", return_value=[]),
        ):
            response = TestClient(app).get(
                "/ai/rag/documents",
                params={"knowledge_base_id": "workspace"},
                headers={"Authorization": "bearer signed-token"},
            )

        self.assertEqual(response.status_code, 200)
        factory.assert_called_once_with(timeout=5.0)
        client.get.assert_awaited_once_with(
            "http://localhost:8080/api/auth/me",
            headers={"Authorization": "Bearer signed-token"},
        )

    def test_chat_reports_missing_gemini_configuration(self) -> None:
        app.dependency_overrides[require_current_user] = lambda: {"id": "test-user"}
        with patch(
            "app.api.routes.chat.create_chat_model",
            side_effect=AIConfigurationError("Gemini is not configured"),
        ):
            response = TestClient(app).post(
                "/ai/chat/completions",
                json={"agent_id": "flowmind-agent", "message": "Hello"},
            )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], "Gemini is not configured")

    def test_chat_maps_gemini_quota_exhaustion_to_429_without_retrying(self) -> None:
        app.dependency_overrides[require_current_user] = lambda: {"id": "test-user"}
        quota_errors = (
            GoogleRateLimitError("RESOURCE_EXHAUSTED"),
            ClientError(
                429,
                {
                    "error": {
                        "code": 429,
                        "status": "RESOURCE_EXHAUSTED",
                        "message": "quota exhausted",
                    }
                },
                None,
            ),
        )

        for quota_error in quota_errors:
            with self.subTest(error=type(quota_error).__name__):
                model = Mock()
                model.invoke.side_effect = quota_error
                with patch("app.api.routes.chat.create_chat_model", return_value=model):
                    response = TestClient(app).post(
                        "/ai/chat/completions",
                        json={"agent_id": "flowmind-agent", "message": "Hello"},
                    )

                self.assertEqual(response.status_code, 429)
                self.assertEqual(response.json()["detail"], GEMINI_QUOTA_ERROR_MESSAGE)
                model.invoke.assert_called_once()
                http_options = model.invoke.call_args.kwargs["http_options"]
                self.assertIsInstance(http_options, HttpOptions)
                self.assertNotIn(429, http_options.retry_options.http_status_codes)

    def test_chat_maps_gemini_provider_failures_to_502(self) -> None:
        app.dependency_overrides[require_current_user] = lambda: {"id": "test-user"}
        provider_errors = (
            GoogleGenerativeAIError("provider details"),
            ClientError(413, {}, None),
            ServerError(500, {}, None),
        )
        for provider_error in provider_errors:
            with self.subTest(error=type(provider_error).__name__):
                model = Mock()
                model.invoke.side_effect = provider_error
                with patch("app.api.routes.chat.create_chat_model", return_value=model):
                    response = TestClient(app).post(
                        "/ai/chat/completions",
                        json={"agent_id": "flowmind-agent", "message": "Hello"},
                    )
                self.assertEqual(response.status_code, 502)
                self.assertEqual(
                    response.json()["detail"],
                    "Gemini could not complete the request",
                )
