import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from langchain_core.embeddings import Embeddings
from langchain_google_genai._common import GoogleGenerativeAIError

from app.core.config import get_settings
from app.services.gemini import AIProviderError
from app.services.rag.pipeline import (
    DocumentValidationError,
    clean_text,
    index_document,
    list_document_summaries,
    parse_document,
    retrieve_chunks,
    source_references,
)


class KeywordEmbeddings(Embeddings):
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [self.embed_query(text) for text in texts]

    def embed_query(self, text: str) -> list[float]:
        lowered = text.lower()
        if "solar" in lowered or "sunlight" in lowered:
            return [1.0, 0.0, 0.0]
        if "ocean" in lowered or "water" in lowered:
            return [0.0, 1.0, 0.0]
        return [0.0, 0.0, 1.0]


class FailingEmbeddings(Embeddings):
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        raise GoogleGenerativeAIError("provider unavailable")

    def embed_query(self, text: str) -> list[float]:
        raise GoogleGenerativeAIError("provider unavailable")


def make_text_pdf(text: bytes) -> bytes:
    stream = b"BT /F1 12 Tf 72 720 Td (" + text + b") Tj ET"
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n"
        + stream
        + b"\nendstream",
    ]
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode())
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode())
    pdf.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\n"
        f"startxref\n{xref_offset}\n%%EOF".encode()
    )
    return bytes(pdf)


class RagPipelineTests(unittest.TestCase):
    def test_text_cleaning_normalizes_spacing_and_control_characters(self) -> None:
        self.assertEqual(clean_text("  Solar\tpower\x00\r\n\r\n\r\nis clean.  "), "Solar power\n\nis clean.")

    def test_parse_document_extracts_clean_text_without_indexing(self) -> None:
        parsed = parse_document(
            filename="folder\\guide.txt",
            content=b"  Useful\tguide text.\r\n",
        )

        self.assertEqual(parsed, {
            "filename": "guide.txt",
            "text": "Useful guide text.",
            "pages": [{"page": None, "text": "Useful guide text."}],
            "page_count": 1,
        })

    def test_text_index_is_persistent_and_scoped_by_user(self) -> None:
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
                document_id, chunk_count, filename = index_document(
                    user_id="user-a",
                    knowledge_base_id="project",
                    filename="energy.txt",
                    content=(
                        b"Solar panels convert sunlight into electrical energy. "
                        b"Solar power can reduce grid electricity use."
                    ),
                )
                self.assertEqual(filename, "energy.txt")
                self.assertGreater(chunk_count, 0)

                retrieved = retrieve_chunks(
                    user_id="user-a",
                    knowledge_base_id="project",
                    query="How do solar panels use sunlight?",
                    top_k=5,
                )
                self.assertTrue(retrieved)
                self.assertEqual(retrieved[0].document.metadata["document_id"], document_id)
                self.assertEqual(source_references(retrieved)[0].document_name, "energy.txt")

                other_knowledge_base_results = retrieve_chunks(
                    user_id="user-a",
                    knowledge_base_id="another-project",
                    query="How do solar panels use sunlight?",
                    top_k=5,
                )
                self.assertEqual(other_knowledge_base_results, [])

                summaries = list_document_summaries(
                    user_id="user-a",
                    knowledge_base_id="project",
                )
                self.assertEqual(summaries, [{
                    "document_id": document_id,
                    "filename": "energy.txt",
                    "chunks": chunk_count,
                }])

                other_user_results = retrieve_chunks(
                    user_id="user-b",
                    knowledge_base_id="project",
                    query="How do solar panels use sunlight?",
                    top_k=5,
                )
                self.assertEqual(other_user_results, [])

    def test_rejects_unsupported_and_invalid_text_documents(self) -> None:
        with self.assertRaises(DocumentValidationError):
            index_document(
                user_id="user-a",
                knowledge_base_id="project",
                filename="notes.docx",
                content=b"not supported",
            )
        with self.assertRaises(DocumentValidationError):
            index_document(
                user_id="user-a",
                knowledge_base_id="project",
                filename="notes.txt",
                content=b"\xff",
            )

    def test_rejects_pdf_without_pdf_signature(self) -> None:
        with self.assertRaisesRegex(DocumentValidationError, "valid PDF"):
            index_document(
                user_id="user-a",
                knowledge_base_id="project",
                filename="notes.pdf",
                content=b"not a pdf",
            )

    def test_rejects_malformed_pdf_with_pdf_signature(self) -> None:
        with self.assertRaisesRegex(DocumentValidationError, "could not be read"):
            index_document(
                user_id="user-a",
                knowledge_base_id="project",
                filename="broken.pdf",
                content=b"%PDF-1.4\nnot a valid PDF",
            )

    def test_embedding_provider_errors_are_reported_as_ai_provider_errors(self) -> None:
        with TemporaryDirectory() as directory:
            settings = get_settings().model_copy(
                update={"chroma_persist_dir": Path(directory)}
            )
            with (
                patch("app.services.rag.pipeline.get_settings", return_value=settings),
                patch(
                    "app.services.rag.pipeline.create_embeddings",
                    return_value=FailingEmbeddings(),
                ),
                patch(
                    "app.services.rag.pipeline._persist_directory",
                    return_value=Path(directory),
                ),
                self.assertRaisesRegex(AIProviderError, "Gemini"),
            ):
                index_document(
                    user_id="user-a",
                    knowledge_base_id="project",
                    filename="guide.txt",
                    content=b"Text that must be embedded.",
                )

    def test_pdf_text_is_extracted_and_page_is_returned_as_a_source(self) -> None:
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
                    filename="energy.pdf",
                    content=make_text_pdf(b"Solar panels convert sunlight into energy."),
                )
                retrieved = retrieve_chunks(
                    user_id="user-a",
                    knowledge_base_id="project",
                    query="How do solar panels use sunlight?",
                    top_k=5,
                )

        self.assertTrue(retrieved)
        self.assertEqual(source_references(retrieved)[0].page, 1)
