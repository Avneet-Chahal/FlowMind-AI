package com.flowmind.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.PlaygroundDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.KnowledgeBase;
import com.flowmind.backend.model.KnowledgeDocument;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.KnowledgeBaseRepository;
import com.flowmind.backend.repository.KnowledgeDocumentRepository;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.service.PlaygroundService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FlowmindBackendApplicationTests {

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private KnowledgeBaseRepository knowledgeBaseRepository;

	@Autowired
	private KnowledgeDocumentRepository knowledgeDocumentRepository;

	@Autowired
	private PlaygroundService playgroundService;

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void contextLoads() {
	}

	@Test
	@Transactional
	void createKnowledgeBasePostWithoutExternalIdGeneratesIdAndPreservesPrimaryBase()
			throws Exception {
		String suffix = UUID.randomUUID().toString();
		User user = userRepository.saveAndFlush(User.builder()
				.name("Knowledge base create test")
				.email("knowledge-base-create-" + suffix + "@test.invalid")
				.password("test")
				.build());
		String primaryExternalId = "flowmind-user-" + user.getId();
		KnowledgeBase primaryBase = knowledgeBaseRepository.saveAndFlush(
				KnowledgeBase.builder()
						.user(user)
						.name("Primary Account Knowledge Base")
						.externalId(primaryExternalId)
						.build());

		MvcResult result = mockMvc.perform(post("/knowledge-bases")
						.with(authentication(new UsernamePasswordAuthenticationToken(
								user,
								null,
								List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
						)))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"Workspace\"}"))
				.andExpect(status().isCreated())
				.andReturn();

		JsonNode created = objectMapper.readTree(result.getResponse().getContentAsString())
				.path("data");
		String externalId = created.path("externalId").asText();
		assertEquals("Workspace", created.path("name").asText());
		assertDoesNotThrow(() -> UUID.fromString(externalId));
		assertNotEquals(primaryExternalId, externalId);
		assertEquals("Primary Account Knowledge Base",
				knowledgeBaseRepository.findById(primaryBase.getId())
						.orElseThrow()
						.getName());
		assertEquals(2, knowledgeBaseRepository
				.findByUserIdOrderByUpdatedAtDesc(user.getId())
				.size());
	}

	@Test
	@Transactional
	void documentCountDeduplicatesDocumentsAcrossDuplicateKnowledgeBaseRows() {
		String suffix = UUID.randomUUID().toString();
		User user = userRepository.saveAndFlush(User.builder()
				.name("Dashboard count test")
				.email("dashboard-count-" + suffix + "@test.invalid")
				.password("test")
				.build());
		KnowledgeBase firstBase = KnowledgeBase.builder()
				.user(user)
				.name("Duplicate base")
				.externalId("dashboard-test-" + suffix)
				.build();
		KnowledgeBase secondBase = KnowledgeBase.builder()
				.user(user)
				.name("Duplicate base")
				.externalId(firstBase.getExternalId())
				.build();
		List<KnowledgeBase> bases =
				knowledgeBaseRepository.saveAllAndFlush(List.of(firstBase, secondBase));

		KnowledgeDocument firstHrCopy = document(bases.get(0), "hr-primary");
		firstHrCopy.setFilename("HR_Leave_Policy.txt");
		KnowledgeDocument secondHrCopy = document(bases.get(1), "hr-secondary");
		secondHrCopy.setFilename("hr_leave_policy.TXT");
		KnowledgeDocument firstItCopy = document(bases.get(0), "it-primary");
		firstItCopy.setFilename("IT_Operations_Security_Policy.txt");
		KnowledgeDocument secondItCopy = document(bases.get(1), "it-secondary");
		secondItCopy.setFilename("it_operations_security_policy.TXT");
		KnowledgeDocument failedDocument = document(bases.get(0), "failed-document");
		failedDocument.setFilename("Failed_Document.txt");
		failedDocument.setStatus(KnowledgeDocument.Status.ERROR);
		KnowledgeDocument indexingDocument = document(bases.get(1), "indexing-document");
		indexingDocument.setFilename("Indexing_Document.txt");
		indexingDocument.setStatus(KnowledgeDocument.Status.INDEXING);
		KnowledgeDocument indexedWithoutChunks = document(bases.get(1), "indexed-without-chunks");
		indexedWithoutChunks.setFilename("Indexed_Without_Chunks.txt");
		indexedWithoutChunks.setChunks(0);
		knowledgeDocumentRepository.saveAllAndFlush(List.of(
				firstHrCopy,
				secondHrCopy,
				firstItCopy,
				secondItCopy,
				failedDocument,
				indexingDocument,
				indexedWithoutChunks
		));

		assertEquals(3, knowledgeDocumentRepository
				.countDistinctLogicalDocumentsByUserId(user.getId()));
	}

	@Test
	@Transactional
	void playgroundPersistsOrderedExchangesAndEnforcesSessionOwnership() {
		String suffix = UUID.randomUUID().toString();
		User owner = userRepository.saveAndFlush(User.builder()
				.name("Playground owner")
				.email("playground-owner-" + suffix + "@test.invalid")
				.password("test")
				.build());
		User otherUser = userRepository.saveAndFlush(User.builder()
				.name("Other Playground user")
				.email("playground-other-" + suffix + "@test.invalid")
				.password("test")
				.build());

		PlaygroundDtos.SessionDto created = playgroundService.createSession(
				owner.getId(),
				owner,
				new PlaygroundDtos.CreateSessionRequest(null)
		);
		assertEquals(0, created.messages().size());

		assertThrows(BadRequestException.class, () -> playgroundService.createSession(
				owner.getId(),
				owner,
				new PlaygroundDtos.CreateSessionRequest("another-users-knowledge-base")
		));

		PlaygroundDtos.ExchangeResponse exchange = playgroundService.saveExchange(
				created.id(),
				owner.getId(),
				new PlaygroundDtos.SaveExchangeRequest(
						"How does this work?",
						"It uses the saved conversation service.",
						List.of()
				)
		);
		assertEquals(2, exchange.session().messageCount());
		assertEquals("How does this work?", exchange.session().title());
		assertEquals(List.of("user", "assistant"),
				exchange.messages().stream().map(PlaygroundDtos.MessageDto::role).toList());

		PlaygroundDtos.SessionDto reopened = playgroundService.getSession(
				created.id(),
				owner.getId()
		);
		assertEquals(2, reopened.messages().size());
		assertEquals("How does this work?", reopened.messages().get(0).content());
		assertEquals("It uses the saved conversation service.", reopened.messages().get(1).content());
		assertEquals(List.of(), playgroundService.listSessions(otherUser.getId()));
		assertThrows(ResourceNotFoundException.class, () ->
				playgroundService.getSession(created.id(), otherUser.getId()));
	}

	@Test
	void playgroundExchangeAcceptsMultipleSourcesAndReloadsThem() throws Exception {
		String suffix = UUID.randomUUID().toString();
		User user = userRepository.saveAndFlush(User.builder()
				.name("Playground source test")
				.email("playground-sources-" + suffix + "@test.invalid")
				.password("test")
				.build());
		PlaygroundDtos.SessionDto created = playgroundService.createSession(
				user.getId(),
				user,
				new PlaygroundDtos.CreateSessionRequest(null)
		);
		List<Map<String, Object>> sources = List.of(
				source("doc-1", "guide.pdf", 0, 3, "First source excerpt.", 0.97),
				source("doc-2", "faq.txt", 2, null, "Second source excerpt.", 0.84)
		);

		mockMvc.perform(post("/playground/sessions/{sessionId}/exchanges", created.id())
						.with(authentication(new UsernamePasswordAuthenticationToken(
								user,
								null,
								List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
						)))
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "question": "How do I reset my account?",
								  "answer": "Use the account recovery page.",
								  "sources": [
								    {
								      "document_id": "doc-1",
								      "document_name": "guide.pdf",
								      "chunk_index": 0,
								      "page": 3,
								      "reference": "First source excerpt.",
								      "relevance_score": 0.97
								    },
								    {
								      "document_id": "doc-2",
								      "document_name": "faq.txt",
								      "chunk_index": 2,
								      "page": null,
								      "reference": "Second source excerpt.",
								      "relevance_score": 0.84
								    }
								  ]
								}
								"""))
				.andExpect(status().isOk());

		PlaygroundDtos.SessionDto reloaded = playgroundService.getSession(
				created.id(),
				user.getId()
		);
		assertEquals(2, reloaded.messages().size());
		assertEquals(sources, reloaded.messages().get(1).sources());
	}

	private KnowledgeDocument document(KnowledgeBase base, String externalId) {
		return KnowledgeDocument.builder()
				.knowledgeBase(base)
				.externalId(externalId)
				.filename(externalId + ".txt")
				.chunks(1)
				.build();
	}

	private Map<String, Object> source(
			String documentId,
			String documentName,
			int chunkIndex,
			Integer page,
			String reference,
			double relevanceScore
	) {
		Map<String, Object> source = new LinkedHashMap<>();
		source.put("document_id", documentId);
		source.put("document_name", documentName);
		source.put("chunk_index", chunkIndex);
		source.put("page", page);
		source.put("reference", reference);
		source.put("relevance_score", relevanceScore);
		return source;
	}
}
