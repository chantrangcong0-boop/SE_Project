package com.example.backend.auth;

import java.net.URI;
import java.util.List;
import com.example.backend.common.ApiException;
import com.example.backend.auth.UserAdminService.AccountDto;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserAdminController {
    private final UserAdminService users;

    public UserAdminController(UserAdminService users) {
        this.users = users;
    }

    @GetMapping
    public List<AccountDto> list(@AuthenticationPrincipal UserDto actor) {
        return users.list(actor);
    }

    @PostMapping
    public ResponseEntity<AccountDto> create(@AuthenticationPrincipal UserDto actor, @RequestBody CreateUser input) {
        AccountDto user = users.create(actor, input.username(), input.role(), input.password());
        return ResponseEntity.created(URI.create("/api/v1/users/" + user.id())).body(user);
    }

    @PatchMapping("/{userId}")
    public AccountDto changeActive(@AuthenticationPrincipal UserDto actor, @PathVariable String userId,
            @RequestBody ChangeActive input) {
        return users.changeActive(actor, parseId(userId), input.active());
    }

    @PostMapping("/{userId}/password")
    public AccountDto resetPassword(@AuthenticationPrincipal UserDto actor, @PathVariable String userId,
            @RequestBody ResetPassword input) {
        return users.resetPassword(actor, parseId(userId), input.password());
    }

    private static long parseId(String value) {
        try {
            long id = Long.parseLong(value);
            if (id > 0) return id;
        } catch (NumberFormatException ignored) { }
        throw ApiException.validation("userId", "ID tài khoản phải là số nguyên dương.");
    }

    public record CreateUser(String username, String role, String password) {
        @Override public String toString() { return "CreateUser[credentials=REDACTED]"; }
    }
    public record ChangeActive(Boolean active) { }
    public record ResetPassword(String password) {
        @Override public String toString() { return "ResetPassword[credentials=REDACTED]"; }
    }
}
