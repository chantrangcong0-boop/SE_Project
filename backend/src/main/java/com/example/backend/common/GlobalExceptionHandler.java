package com.example.backend.common;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Object> api(ApiException ex) {
        return json(ex.getStatus(), new ErrorResponse(ex.getCode(), ex.getMessage(), ex.getField()),
                new HttpHeaders());
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<Object> forbidden(AccessDeniedException ex) {
        return json(HttpStatus.FORBIDDEN, ErrorResponse.forbidden(), new HttpHeaders());
    }

    @ExceptionHandler({DataAccessException.class, Exception.class})
    ResponseEntity<Object> unexpected(Exception ex) {
        // No exception message, SQL, request body, credentials or stack trace in evidence logs.
        log.error("Không thể xử lý yêu cầu ({})", ex.getClass().getSimpleName());
        return json(HttpStatus.INTERNAL_SERVER_ERROR, new ErrorResponse("INTERNAL_ERROR",
                "Không thể xử lý yêu cầu. Vui lòng thử lại.", null), new HttpHeaders());
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (ex instanceof HttpMediaTypeNotSupportedException) {
            status = HttpStatus.BAD_REQUEST;
        }
        ErrorResponse error = switch (status.value()) {
            case 400 -> new ErrorResponse("VALIDATION_ERROR",
                    ex instanceof HttpMessageNotReadableException || ex instanceof HttpMediaTypeNotSupportedException
                            ? "Yêu cầu phải có nội dung JSON hợp lệ." : "Tham số yêu cầu không hợp lệ.", null);
            case 404 -> new ErrorResponse("NOT_FOUND", "Không tìm thấy tài nguyên.", null);
            case 405 -> new ErrorResponse("METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ.", null);
            default -> new ErrorResponse("REQUEST_ERROR", "Không thể xử lý yêu cầu.", null);
        };
        return json(status, error, headers);
    }

    private ResponseEntity<Object> json(HttpStatusCode status, ErrorResponse body, HttpHeaders headers) {
        HttpHeaders responseHeaders = new HttpHeaders();
        responseHeaders.putAll(headers);
        responseHeaders.setContentType(MediaType.APPLICATION_JSON);
        responseHeaders.setCacheControl("no-store");
        return new ResponseEntity<>(body, responseHeaders, status);
    }
}
