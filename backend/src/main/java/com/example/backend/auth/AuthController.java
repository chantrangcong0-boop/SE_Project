package com.example.backend.auth;

import com.example.backend.security.BearerTokenFilter;
import com.example.backend.security.TokenStore;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
    private final UserAdminService accounts;

    public AuthController(AuthService auth, TokenStore tokens, LoginAttemptLimiter attempts,
            UserAdminService accounts) {
        this.auth = auth;
        this.tokens = tokens;
        this.attempts = attempts;
        this.accounts = accounts;
    }

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public LoginResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {
        attempts.check(http.getRemoteAddr(), request.username());
        return auth.login(request);
    }

    /** HT3.14: tự đổi mật khẩu. Thành công thì mọi phiên của tài khoản bị thu hồi, cần đăng nhập lại. */
    @PostMapping(value = "/password", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal UserDto actor, @RequestBody ChangePassword input,
            HttpServletRequest http) {
        attempts.check(http.getRemoteAddr(), actor.username());
        accounts.changeOwnPassword(actor, input.currentPassword(), input.newPassword());
    }

    public record ChangePassword(String currentPassword, String newPassword) {
        @Override public String toString() { return "ChangePassword[credentials=REDACTED]"; }
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        tokens.revoke(BearerTokenFilter.bearerToken(request));
    }
}
