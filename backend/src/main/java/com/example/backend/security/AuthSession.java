package com.example.backend.security;

import java.time.Instant;
import com.example.backend.auth.UserDto;

public record AuthSession(UserDto user, Instant expiresAt) { }
