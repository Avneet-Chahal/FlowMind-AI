package com.flowmind.backend.service;

import com.flowmind.backend.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;

import static org.junit.jupiter.api.Assertions.*;

class UrlSafetyValidatorTest {
    private final UrlSafetyValidator validator = new UrlSafetyValidator();

    @Test
    void blocksLocalhost() {
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("http://localhost/admin")));
    }

    @Test
    void blocksPrivateLiteralAddresses() {
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("http://10.0.0.1/admin")));
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("http://192.168.1.2/admin")));
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("http://172.16.0.1/admin")));
    }

    @Test
    void blocksCloudMetadata() {
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("http://169.254.169.254/latest/meta-data")));
    }

    @Test
    void rejectsUnsafeSchemesAndCredentials() {
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("file:///etc/passwd")));
        assertThrows(BadRequestException.class,
                () -> validator.validateExternalUrl(URI.create("https://user:pass@example.com")));
    }

    @Test
    void addressClassifierBlocksLinkLocalAndLoopback() throws UnknownHostException {
        assertTrue(validator.isForbiddenAddress(InetAddress.getByName("127.0.0.1")));
        assertTrue(validator.isForbiddenAddress(InetAddress.getByName("169.254.169.254")));
        assertTrue(validator.isForbiddenAddress(InetAddress.getByName("10.10.10.10")));
    }

    @Test
    void acceptsPublicHttpsAddress() {
        assertDoesNotThrow(
                () -> validator.validateExternalUrl(URI.create("https://example.com/api")));
    }
}
