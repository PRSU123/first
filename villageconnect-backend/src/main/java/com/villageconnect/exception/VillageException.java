package com.villageconnect.exception;

public class VillageException extends RuntimeException {
    
    private final int status;

    public VillageException(String message) {
        super(message);
        this.status = 400; // Default Bad Request
    }

    public VillageException(String message, int status) {
        super(message);
        this.status = status;
    }

    public int getStatus() {
        return status;
    }
}
