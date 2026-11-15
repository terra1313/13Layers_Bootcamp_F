package com.aquafacture.backend.common.exception;

/**
 * Erreur fonctionnelleli que l'application peut expliquer à l'utilisateur final.
 * Elle est traduite en réponse HTTP 400 (ou 409/404 selon le cas) par le
 * {@link com.aquafacture.backend.common.web.GlobalExceptionHandler}.
 */
public class BusinessException extends RuntimeException {

    private final int status;

    public BusinessException(String message) {
        this(message, 400);
    }

    public BusinessException(String message, int status) {
        super(message);
        this.status = status;
    }

    public int getStatus() {
        return status;
    }
}
