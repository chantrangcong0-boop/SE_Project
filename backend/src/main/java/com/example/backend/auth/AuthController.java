package com.example.backend.auth;

import com.example.backend.security.BearerTokenFilter;
import com.example.backend.security.TokenStore;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService auth;
    private final TokenStore tokens;
    private final LoginAttemptLimiter attempts;

    public AuthController(AuthService auth, TokenStore tokens, LoginAttemptLimiter attempts) {
        this.auth = auth;
        this.tokens = tokens;
        this.attempts = attempts;
    }

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public LoginResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {
        attempts.check(http.getRemoteAddr());
        return auth.login(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        tokens.revoke(BearerTokenFilter.bearerToken(request));
    }
}
