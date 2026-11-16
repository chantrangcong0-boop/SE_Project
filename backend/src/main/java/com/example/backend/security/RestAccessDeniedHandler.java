package com.example.backend.security;

import java.io.IOException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import com.example.backend.common.ErrorResponse;

@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {
    private final ApiErrorWriter errors;

    public RestAccessDeniedHandler(ApiErrorWriter errors) { this.errors = errors; }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
            AccessDeniedException ex) throws IOException {
        errors.write(response, 403, ErrorResponse.forbidden());
    }
}
