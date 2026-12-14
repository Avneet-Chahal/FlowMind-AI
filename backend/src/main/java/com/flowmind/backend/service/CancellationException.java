package com.flowmind.backend.service;

public class CancellationException extends RuntimeException {
    public CancellationException(String message) {
        super(message);
    }
}
