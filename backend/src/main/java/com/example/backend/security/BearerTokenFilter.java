package com.example.backend.security;

import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.example.backend.auth.AppUserRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

public class BearerTokenFilter extends OncePerRequestFilter {
    private static final Pattern BEARER = Pattern.compile("(?i:Bearer) ([A-Za-z0-9_-]{43})");
    private final TokenStore tokens;
    private final AppUserRepository users;

    public BearerTokenFilter(TokenStore tokens, AppUserRepository users) {
        this.tokens = tokens;
        this.users = users;
    }

    public static String bearerToken(HttpServletRequest request) {
        List<String> headers = Collections.list(request.getHeaders(HttpHeaders.AUTHORIZATION));
        if (headers.size() != 1) return null;
        Matcher matcher = BEARER.matcher(headers.getFirst());
        return matcher.matches() ? matcher.group(1) : null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        String token = bearerToken(request);
        tokens.find(token).ifPresent(session -> {
            var issuedUser = session.user();
            var current = users.findById(issuedUser.id()).orElse(null);
            if (current == null || !current.isActive() || !current.getSessionChangedAt().equals(session.accountVersion())
                    || !current.getUsername().equals(issuedUser.username()) || !current.getRoleCode().equals(issuedUser.role())) {
                tokens.revoke(token);
            } else {
                var authentication = UsernamePasswordAuthenticationToken.authenticated(
                        session.user(), null, List.of(new SimpleGrantedAuthority("ROLE_" + session.user().role())));
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                var context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(authentication);
                SecurityContextHolder.setContext(context);
            }
        });
        chain.doFilter(request, response);
    }
}
