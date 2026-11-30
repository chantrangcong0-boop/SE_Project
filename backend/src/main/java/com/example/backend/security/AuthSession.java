package com.example.backend.security;

import java.time.Instant;
import java.time.LocalDateTime;
import com.example.backend.auth.UserDto;

public record AuthSession(UserDto user, Instant expiresAt, LocalDateTime accountVersion) { }
