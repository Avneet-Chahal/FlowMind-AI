import base64
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from langchain_core.documents import Document

from app.api.dependencies import require_current_user
from app.core.config import get_settings
from app.main import app
from app.services.gemini import AIProviderError
from app.services.rag.pipeline import NO_CONTEXT_ANSWER, RetrievedChunk


class RagRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        app.dependency_overrides[require_current_user] = lambda: {"id": "test-user"}
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_upload_indexes_and_returns_document_summary(self) -> None:
        with patch(
            "app.api.routes.rag.index_document",
            return_value=("document-1", 3, "guide.txt"),
        ) as index_document:
            response = self.client.post(
                "/ai/rag/documents",
                data={"knowledge_base_id": "workspace"},
                files={"file": ("guide.txt", b"Useful guide text", "text/plain")},
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["document_id"], "document-1")
        self.assertEqual(response.json()["chunks"], 3)
        index_document.assert_called_once_with(
            user_id="test-user",
            knowledge_base_id="workspace",
            filename="guide.txt",
            content=b"Useful guide text",
        )

    def test_parse_document_extracts_uploaded_text(self) -> None:
        response = self.client.post(
            "/ai/rag/documents/parse",
            json={
                "filename": "guide.txt",
                "content_base64": base64.b64encode(b"  Useful\tguide text.  ").decode(),
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "filename": "guide.txt",
            "text": "Useful guide text.",
            "pages": [{"page": None, "text": "Useful guide text."}],
            "page_count": 1,
        })

    def test_parse_document_rejects_invalid_base64(self) -> None:
        response = self.client.post(
            "/ai/rag/documents/parse",
            json={"filename": "guide.txt", "content_base64": "not-base64"},
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()["detail"], "Document content must be valid Base64")

    def test_upload_rejects_files_over_configured_limit(self) -> None:
        settings = get_settings().model_copy(update={"max_upload_bytes": 4})
        with (
            patch("app.api.routes.rag.get_settings", return_value=settings),
            patch("app.api.routes.rag.index_document") as index_document,
        ):
            response = self.client.post(
                "/ai/rag/documents",
                data={"knowledge_base_id": "workspace"},
                files={"file": ("guide.txt", b"12345", "text/plain")},
            )

        self.assertEqual(response.status_code, 413)
        index_document.assert_not_called()

    def test_upload_maps_gemini_embedding_failure_to_502(self) -> None:
        with patch(
            "app.api.routes.rag.index_document",
            side_effect=AIProviderError("Gemini could not process document embeddings"),
        ):
            response = self.client.post(
                "/ai/rag/documents",
                data={"knowledge_base_id": "workspace"},
                files={"file": ("guide.txt", b"Useful guide text", "text/plain")},
            )

        self.assertEqual(response.status_code, 502)
        self.assertEqual(
            response.json()["detail"],
            "Gemini could not process document embeddings",
        )

    def test_query_returns_grounded_answer_and_source_references(self) -> None:
        chunk = RetrievedChunk(
            document=Document(
                page_content="Solar panels convert sunlight into electricity.",
                metadata={
                    "document_id": "document-1",
                    "filename": "guide.pdf",
                    "chunk_index": 2,
                    "page": 4,
                },
            ),
            score=0.87,
        )
        with (
            patch(
                "app.api.routes.rag.retrieve_chunks",
                return_value=[chunk],
            ) as retrieve,
            patch(
                "app.api.routes.rag.answer_with_context",
                return_value="Solar panels convert sunlight into electricity [1].",
            ) as answer,
        ):
            response = self.client.post(
                "/ai/rag/query",
                json={
                    "query": "How do solar panels work?",
                    "knowledge_base_id": "workspace",
                    "top_k": 5,
                    "include_sources": True,
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertIn("electricity", response.json()["answer"])
        self.assertEqual(response.json()["sources"][0]["document_name"], "guide.pdf")
        self.assertEqual(response.json()["sources"][0]["page"], 4)
        self.assertEqual(response.json()["sources"][0]["chunk_index"], 2)
        answer.assert_called_once()
        retrieve.assert_called_once_with(
            user_id="test-user",
            knowledge_base_id="workspace",
            query="How do solar panels work?",
            top_k=5,
        )

    def test_query_abstains_without_context(self) -> None:
        with (
            patch("app.api.routes.rag.retrieve_chunks", return_value=[]),
            patch("app.api.routes.rag.answer_with_context") as answer,
        ):
            response = self.client.post(
                "/ai/rag/query",
                json={
                    "query": "Question with no matching source",
                    "knowledge_base_id": "workspace",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["answer"], NO_CONTEXT_ANSWER)
        self.assertEqual(response.json()["sources"], [])
        answer.assert_not_called()

    def test_list_documents_returns_only_summary_fields(self) -> None:
        with patch(
            "app.api.routes.rag.list_document_summaries",
            return_value=[{
                "document_id": "document-1",
                "filename": "guide.txt",
                "chunks": 2,
            }],
        ):
            response = self.client.get(
                "/ai/rag/documents",
                params={"knowledge_base_id": "workspace"},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [{
            "document_id": "document-1",
            "filename": "guide.txt",
            "chunks": 2,
        }])

    def test_delete_document_is_user_scoped_and_reports_chunks(self) -> None:
        with patch(
            "app.api.routes.rag.delete_document",
            return_value=3,
        ) as delete_document:
            response = self.client.delete(
                "/ai/rag/documents/document-1",
                params={"knowledge_base_id": "workspace"},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "deleted")
        self.assertEqual(response.json()["chunks"], 3)
        delete_document.assert_called_once_with(
            user_id="test-user",
            knowledge_base_id="workspace",
            document_id="document-1",
        )

    def test_reindex_document_is_user_scoped_and_reports_chunks(self) -> None:
        with patch(
            "app.api.routes.rag.reindex_document",
            return_value=4,
        ) as reindex_document:
            response = self.client.post(
                "/ai/rag/documents/document-1/reindex",
                params={"knowledge_base_id": "workspace"},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "indexed")
        self.assertEqual(response.json()["chunks"], 4)
        reindex_document.assert_called_once_with(
            user_id="test-user",
            knowledge_base_id="workspace",
            document_id="document-1",
        )
