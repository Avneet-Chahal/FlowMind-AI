package com.flowmind.backend.service;

import com.flowmind.backend.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;

@Component
public class UrlSafetyValidator {

    public void validateExternalUrl(URI uri) {
        if (uri == null || !uri.isAbsolute()) {
            throw new BadRequestException("Action URL must be an absolute HTTP or HTTPS URL");
        }
        if (uri.getRawUserInfo() != null) {
            throw new BadRequestException("Action URL must not contain user information");
        }
        String scheme = uri.getScheme();
        if (scheme == null ||
                (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))) {
            throw new BadRequestException("Action URL must use HTTP or HTTPS");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new BadRequestException("Action URL must contain a valid host");
        }

        String normalized = host.toLowerCase(Locale.ROOT);
        while (normalized.endsWith(".")) normalized = normalized.substring(0, normalized.length() - 1);
        if (normalized.equals("localhost") || normalized.endsWith(".localhost") ||
                normalized.endsWith(".local") || normalized.endsWith(".internal")) {
            throw new BadRequestException("Action URL may not target a local or internal host");
        }

        try {
            InetAddress[] addresses = InetAddress.getAllByName(normalized);
            if (addresses.length == 0) {
                throw new BadRequestException("Action URL host could not be resolved");
            }
            for (InetAddress address : addresses) {
                if (isForbiddenAddress(address)) {
                    throw new BadRequestException("Action URL may not target a private, local, or metadata address");
                }
            }
        } catch (UnknownHostException ex) {
            throw new BadRequestException("Action URL host could not be resolved");
        }
    }

    boolean isForbiddenAddress(InetAddress address) {
        if (address.isAnyLocalAddress() || address.isLoopbackAddress() ||
                address.isLinkLocalAddress() || address.isSiteLocalAddress() ||
                address.isMulticastAddress()) {
            return true;
        }

        if (address instanceof Inet4Address ipv4) {
            byte[] bytes = ipv4.getAddress();
            int a = Byte.toUnsignedInt(bytes[0]);
            int b = Byte.toUnsignedInt(bytes[1]);

            if (a == 0 ||
                    a == 10 ||
                    a == 127 ||
                    (a == 100 && b >= 64 && b <= 127) ||
                    (a == 169 && b == 254) ||
                    (a == 172 && b >= 16 && b <= 31) ||
                    (a == 192 && (b == 0 || b == 168)) ||
                    (a == 198 && (b == 18 || b == 19)) ||
                    a >= 224 ||
                    isCloudMetadataAddress(bytes)) {
                return true;
            }
        }

        if (address instanceof Inet6Address ipv6) {
            byte[] bytes = ipv6.getAddress();
            int first = Byte.toUnsignedInt(bytes[0]);
            if (first == 0xfc || first == 0xfd || first == 0xfe ||
                    (first == 0xff) || isIpv4MappedIpv6(bytes)) {
                return true;
            }
            if (isAwsIpv6MetadataAddress(bytes)) return true;
        }
        return false;
    }

    private boolean isIpv4MappedIpv6(byte[] bytes) {
        for (int i = 0; i < 10; i++) {
            if (bytes[i] != 0) return false;
        }
        return bytes[10] == -1 && bytes[11] == -1;
    }

    private boolean isAwsIpv6MetadataAddress(byte[] bytes) {
        return Byte.toUnsignedInt(bytes[0]) == 0xfd &&
                Byte.toUnsignedInt(bytes[1]) == 0x00 &&
                Byte.toUnsignedInt(bytes[2]) == 0xec &&
                Byte.toUnsignedInt(bytes[3]) == 0x2;
    }

    private boolean isCloudMetadataAddress(byte[] bytes) {
        int a = Byte.toUnsignedInt(bytes[0]);
        int b = Byte.toUnsignedInt(bytes[1]);
        int c = Byte.toUnsignedInt(bytes[2]);
        int d = Byte.toUnsignedInt(bytes[3]);
        return
                (a == 169 && b == 254 && c == 169 && d == 254) ||
                (a == 100 && b == 100 && c == 100 && d == 200) ||
                (a == 168 && b == 63 && c == 129 && d == 16);
    }
}
