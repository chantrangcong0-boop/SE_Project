package com.example.backend.auth;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import com.example.backend.common.ApiException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAdminService {
    private static final Set<String> ROLES = Set.of("BQL", "ACCOUNTANT");
    private final AppUserRepository users;
    private final PasswordEncoder passwords;
    private final AuthService auth;
    private final Clock clock;

    public UserAdminService(AppUserRepository users, PasswordEncoder passwords, AuthService auth, Clock clock) {
        this.users = users;
        this.passwords = passwords;
        this.auth = auth;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<AccountDto> list(UserDto actor) {
        requireManager(actor);
        return users.findAllByOrderByUsernameAscIdAsc().stream().map(AccountDto::from).toList();
    }

    @Transactional
    public AccountDto create(UserDto actor, String username, String role, String password) {
        requireManager(actor);
        String normalized = username == null ? "" : username.strip();
        if (!normalized.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,63}")) {
            throw ApiException.validation("username", "Tên đăng nhập gồm 1–64 ký tự chữ Latin, số, dấu chấm, gạch dưới hoặc gạch ngang; bắt đầu bằng chữ hoặc số.");
        }
        if (role == null || !ROLES.contains(role)) {
            throw ApiException.validation("role", "Vai trò phải là BQL hoặc ACCOUNTANT.");
        }
        validatePassword(password);
        if (users.findByUsername(normalized).isPresent()) throw duplicateUsername();
        try {
            return AccountDto.from(users.saveAndFlush(new AppUser(normalized, passwords.encode(password), role, now())));
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && (sql.getErrorCode() == 1062 || "23505".equals(sql.getSQLState()))) {
                throw duplicateUsername();
            }
            throw ex;
        }
    }

    @Transactional
    public AccountDto changeActive(UserDto actor, long id, Boolean active) {
        requireManager(actor);
        requireId(id);
        if (active == null) throw ApiException.validation("active", "Cần trạng thái active kiểu boolean.");
        if (!active && actor.id() == id) {
            throw new ApiException(HttpStatus.CONFLICT, "SELF_LOCK_FORBIDDEN", "Bạn không được tự khóa tài khoản đang sử dụng.", "active");
        }
        AppUser user = active ? requireLockedUser(id) : userForDeactivation(id);
        if (user.isActive() != active) {
            user.changeActive(active, nextVersion(user));
            users.flush();
            auth.revokeUserSessionsAfterCommit(id);
        }
        return AccountDto.from(user);
    }

    @Transactional
    public AccountDto resetPassword(UserDto actor, long id, String password) {
        requireManager(actor);
        requireId(id);
        validatePassword(password);
        AppUser user = requireLockedUser(id);
        user.resetPassword(passwords.encode(password), nextVersion(user));
        users.flush();
        auth.revokeUserSessionsAfterCommit(id);
        return AccountDto.from(user);
    }

    /** HT3.14: người dùng tự đổi mật khẩu; mọi phiên cũ, kể cả phiên hiện tại, bị thu hồi. */
    @Transactional
    public void changeOwnPassword(UserDto actor, String currentPassword, String newPassword) {
        if (actor == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Vui lòng đăng nhập.", null);
        if (currentPassword == null || currentPassword.isEmpty()) {
            throw ApiException.validation("currentPassword", "Vui lòng nhập mật khẩu hiện tại.");
        }
        validatePassword(newPassword);
        AppUser user = requireLockedUser(actor.id());
        boolean matches;
        try {
            matches = passwords.matches(currentPassword, user.getPasswordHash());
        } catch (IllegalArgumentException ex) {
            matches = false;
        }
        if (!matches) {
            throw ApiException.validation("currentPassword", "Mật khẩu hiện tại không đúng.");
        }
        if (passwords.matches(newPassword, user.getPasswordHash())) {
            throw ApiException.validation("newPassword", "Mật khẩu mới phải khác mật khẩu hiện tại.");
        }
        user.resetPassword(passwords.encode(newPassword), nextVersion(user));
        users.flush();
        auth.revokeUserSessionsAfterCommit(actor.id());
    }

    private AppUser userForDeactivation(long id) {
        if (!users.existsByIdAndRoleCode(id, "BQL")) return requireLockedUser(id);

        // Lock active managers in the same order before selecting either target of a cross-lock.
        var managers = users.findActiveManagersForUpdate();
        if (managers.size() == 1 && managers.getFirst().getId() == id) {
            throw new ApiException(HttpStatus.CONFLICT, "LAST_ACTIVE_BQL",
                    "Phải giữ lại ít nhất một tài khoản Ban quản lý đang hoạt động.", "active");
        }
        return managers.stream().filter(user -> user.getId() == id).findFirst()
                .orElseGet(() -> requireLockedUser(id));
    }

    private AppUser requireLockedUser(long id) {
        return users.findOneByIdForUpdate(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND", "Không tìm thấy tài khoản.", "userId"));
    }

    private LocalDateTime now() {
        return LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    private LocalDateTime nextVersion(AppUser user) {
        LocalDateTime next = now();
        return next.isAfter(user.getSessionChangedAt()) ? next : user.getSessionChangedAt().plusNanos(1_000);
    }

    private static void validatePassword(String password) {
        if (password == null || password.isBlank() || password.length() < 12
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.validation("password", "Mật khẩu cần ít nhất 12 ký tự và tối đa 72 byte UTF-8.");
        }
    }

    private static void requireId(long id) {
        if (id <= 0) throw ApiException.validation("userId", "ID tài khoản phải là số nguyên dương.");
    }

    private static void requireManager(UserDto actor) {
        if (actor == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Vui lòng đăng nhập.", null);
        if (!"BQL".equals(actor.role())) throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền quản lý tài khoản.", null);
    }

    private static ApiException duplicateUsername() {
        return new ApiException(HttpStatus.CONFLICT, "DUPLICATE_USERNAME", "Tên đăng nhập đã tồn tại.", "username");
    }

    public record AccountDto(long id, String username, String role, boolean active) {
        static AccountDto from(AppUser user) {
            return new AccountDto(user.getId(), user.getUsername(), user.getRoleCode(), user.isActive());
        }
    }
}
